-- Datos personales (Ley 1581 de 2012): prueba de cada autorización, solicitudes de los titulares
-- y eliminación real de la cuenta. Publicidad solo con permiso y con baja inmediata.
BEGIN;

CREATE TABLE IF NOT EXISTS public.datos_autorizaciones (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    phone10 text,
    correo text,
    tipo text NOT NULL CHECK (tipo IN ('datos', 'promociones')),
    version text NOT NULL,
    origen text NOT NULL,
    acepta boolean NOT NULL,
    creado_at timestamptz NOT NULL DEFAULT now(),
    CHECK (phone10 IS NOT NULL OR correo IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS datos_autorizaciones_tel_idx ON public.datos_autorizaciones (phone10, tipo, id DESC);

CREATE TABLE IF NOT EXISTS public.datos_solicitudes (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo text NOT NULL UNIQUE,
    tipo text NOT NULL CHECK (tipo IN ('copia', 'corregir', 'eliminar')),
    nombre text NOT NULL,
    phone10 text NOT NULL,
    correo text,
    detalle text,
    verificado boolean NOT NULL DEFAULT false,
    estado text NOT NULL DEFAULT 'abierta' CHECK (estado IN ('abierta', 'resuelta')),
    creado_at timestamptz NOT NULL DEFAULT now(),
    resuelta_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS datos_solicitudes_una_abierta_idx ON public.datos_solicitudes (phone10, tipo) WHERE estado = 'abierta';
ALTER TABLE public.datos_autorizaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.datos_solicitudes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.datos_autorizaciones, public.datos_solicitudes FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.datos_autorizaciones, public.datos_solicitudes TO service_role;

CREATE OR REPLACE FUNCTION public.datos_autorizar(p jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_tel text := nullif(public.norm_tel(p->>'telefono'), '');
    v_correo text := lower(nullif(trim(coalesce(p->>'correo', '')), ''));
    v_tipo text := p->>'tipo';
    v_acepta boolean := coalesce((p->>'acepta')::boolean, false);
BEGIN
    IF v_tel IS NOT NULL AND length(v_tel) < 10 THEN v_tel := NULL; END IF;
    IF v_correo IS NOT NULL AND (length(v_correo) > 120 OR v_correo !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') THEN v_correo := NULL; END IF;
    IF (v_tel IS NULL AND v_correo IS NULL) OR v_tipo IS NULL OR v_tipo NOT IN ('datos', 'promociones') THEN
        RETURN jsonb_build_object('ok', false, 'error', 'datos_invalidos');
    END IF;
    IF (SELECT count(*) FROM public.datos_autorizaciones WHERE creado_at > now() - interval '1 hour') >= 2000 THEN
        RETURN jsonb_build_object('ok', false, 'error', 'intenta_mas_tarde');
    END IF;
    -- Se guarda solo cuando cambia algo: la última fila es la decisión vigente.
    INSERT INTO public.datos_autorizaciones (phone10, correo, tipo, version, origen, acepta)
    SELECT v_tel, v_correo, v_tipo, left(coalesce(p->>'version', ''), 20), left(coalesce(p->>'origen', 'app'), 40), v_acepta
     WHERE NOT EXISTS (
        SELECT 1 FROM (SELECT version, acepta, correo FROM public.datos_autorizaciones
                        WHERE tipo = v_tipo AND phone10 IS NOT DISTINCT FROM v_tel AND (v_tel IS NOT NULL OR correo = v_correo)
                        ORDER BY id DESC LIMIT 1) u
         WHERE u.version = left(coalesce(p->>'version', ''), 20) AND u.acepta = v_acepta AND (v_correo IS NULL OR u.correo IS NOT DISTINCT FROM v_correo));
    IF v_tipo = 'promociones' AND v_correo IS NOT NULL AND NOT v_acepta THEN
        INSERT INTO public.correos_baja (email) VALUES (v_correo) ON CONFLICT DO NOTHING;
    END IF;
    RETURN jsonb_build_object('ok', true);
END $$;

-- ¿Aceptó promociones y sigue de acuerdo?
CREATE OR REPLACE FUNCTION public.acepta_promociones(p_tel text, p_correo text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT coalesce((SELECT acepta FROM public.datos_autorizaciones
                      WHERE tipo = 'promociones' AND (phone10 = nullif(public.norm_tel(p_tel), '') OR correo = lower(p_correo))
                      ORDER BY id DESC LIMIT 1), false)
       AND NOT EXISTS (SELECT 1 FROM public.correos_baja WHERE email = lower(p_correo));
$$;

CREATE OR REPLACE FUNCTION public.datos_solicitar(p jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_tel text := public.norm_tel(p->>'telefono');
    v_nombre text := left(trim(coalesce(p->>'nombre', '')), 80);
    v_correo text := lower(nullif(trim(coalesce(p->>'correo', '')), ''));
    v_tipo text := p->>'tipo';
    v_codigo text; v_id bigint;
BEGIN
    IF length(v_nombre) < 2 OR v_tel IS NULL OR length(v_tel) < 10 OR v_tipo IS NULL OR v_tipo NOT IN ('copia', 'corregir', 'eliminar') THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Revisa tu nombre y tu celular.');
    END IF;
    IF (SELECT count(*) FROM public.datos_solicitudes WHERE creado_at > now() - interval '1 hour') >= 60 THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Intenta de nuevo en unos minutos.');
    END IF;
    INSERT INTO public.datos_solicitudes (codigo, tipo, nombre, phone10, correo, detalle, verificado)
    VALUES ('PD-' || upper(substr(md5(gen_random_uuid()::text), 1, 6)), v_tipo, v_nombre, v_tel, v_correo,
            left(nullif(trim(coalesce(p->>'detalle', '')), ''), 500), public.dispositivo_verificado(v_tel, p->>'device_token'))
    ON CONFLICT (phone10, tipo) WHERE estado = 'abierta'
    DO UPDATE SET detalle = coalesce(excluded.detalle, datos_solicitudes.detalle), verificado = datos_solicitudes.verificado OR excluded.verificado
    RETURNING id, codigo INTO v_id, v_codigo;
    PERFORM public.avisar_domix('notificar-datos', jsonb_build_object('id', v_id));
    RETURN jsonb_build_object('ok', true, 'codigo', v_codigo);
END $$;

CREATE OR REPLACE FUNCTION public.datos_solicitudes_lista() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF public.domix_rol() IS DISTINCT FROM 'admin' THEN RAISE EXCEPTION 'no autorizado' USING errcode = '42501'; END IF;
    RETURN coalesce((SELECT jsonb_agg(to_jsonb(x)) FROM (
        SELECT codigo, tipo, nombre, phone10 AS telefono, correo, detalle, verificado, estado, creado_at,
               coalesce((SELECT saldo FROM public.client_wallets w WHERE w.phone10 = s.phone10), 0) AS saldo
          FROM public.datos_solicitudes s WHERE estado = 'abierta' OR resuelta_at > now() - interval '30 days'
         ORDER BY (estado = 'abierta') DESC, creado_at LIMIT 100) x), '[]'::jsonb);
END $$;

-- Cierra la solicitud. Si pidió eliminar, borra la cuenta y deja solo lo contable, sin nombre ni correo.
CREATE OR REPLACE FUNCTION public.datos_resolver(p_codigo text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s public.datos_solicitudes; v_tel text; v_correo text;
BEGIN
    IF public.domix_rol() IS DISTINCT FROM 'admin' THEN RAISE EXCEPTION 'no autorizado' USING errcode = '42501'; END IF;
    SELECT * INTO s FROM public.datos_solicitudes WHERE codigo = p_codigo AND estado = 'abierta' FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Esa solicitud ya está cerrada' USING errcode = '22023'; END IF;
    v_tel := s.phone10;
    IF s.tipo = 'eliminar' THEN
        IF NOT s.verificado THEN
            RAISE EXCEPTION 'Falta confirmar que es la persona dueña del celular. Pídele que repita la solicitud con su sesión iniciada' USING errcode = '22023';
        END IF;
        IF coalesce((SELECT saldo FROM public.client_wallets WHERE phone10 = v_tel), 0) > 0 THEN
            RAISE EXCEPTION 'Tiene Saldo Domix. Devuélvelo antes de eliminar' USING errcode = '22023';
        END IF;
        IF EXISTS (SELECT 1 FROM public.service_requests WHERE public.norm_tel(contact_phone) = v_tel AND status NOT IN ('delivered', 'cancelled'))
           OR EXISTS (SELECT 1 FROM public.cali_reservas r JOIN public.cali_salidas c ON c.id = r.salida_id
                       WHERE public.norm_tel(r.pasajero_telefono) = v_tel AND r.estado IN ('por_verificar', 'confirmada', 'abordado')
                         AND c.estado NOT IN ('completada', 'cancelada')) THEN
            RAISE EXCEPTION 'Tiene un servicio en curso. Espera a que termine' USING errcode = '22023';
        END IF;
        SELECT lower(email) INTO v_correo FROM public.clientes WHERE phone10 = v_tel;
        UPDATE public.service_requests SET contact_name = 'Titular eliminado' WHERE public.norm_tel(contact_phone) = v_tel;
        UPDATE public.cali_reservas SET pasajero_nombre = 'Titular eliminado', pasajero_email = NULL, nota = NULL, equipaje_detalle = NULL
         WHERE public.norm_tel(pasajero_telefono) = v_tel;
        UPDATE public.cali_encomiendas SET remitente_nombre = 'Titular eliminado', remitente_email = NULL WHERE public.norm_tel(remitente_telefono) = v_tel;
        UPDATE public.recargas_wompi_cliente SET nombre = 'Titular eliminado' WHERE phone10 = v_tel;
        DELETE FROM public.cali_intereses WHERE telefono = v_tel;
        DELETE FROM public.puntos_domix_movimientos WHERE phone10 = v_tel;
        DELETE FROM public.codigos_sms WHERE phone10 = v_tel;
        DELETE FROM public.verificacion_envios WHERE phone10 = v_tel;
        DELETE FROM public.telefonos_verificados WHERE phone10 = v_tel;
        IF v_correo IS NOT NULL THEN
            DELETE FROM public.secuencia_correos WHERE lower(email) = v_correo;
            DELETE FROM public.auth_verificaciones_email WHERE lower(email) = v_correo;
        END IF;
        UPDATE public.client_wallets SET nombre = NULL WHERE phone10 = v_tel;
        DELETE FROM public.clientes WHERE phone10 = v_tel;
        UPDATE public.datos_autorizaciones SET correo = NULL WHERE phone10 = v_tel;
        s.nombre := 'Titular eliminado';
    END IF;
    UPDATE public.datos_solicitudes SET estado = 'resuelta', resuelta_at = now(), nombre = s.nombre,
           correo = CASE WHEN tipo = 'eliminar' THEN NULL ELSE correo END, detalle = CASE WHEN tipo = 'eliminar' THEN NULL ELSE detalle END
     WHERE id = s.id;
    RETURN jsonb_build_object('ok', true);
END $$;

REVOKE ALL ON FUNCTION public.datos_autorizar(jsonb), public.datos_solicitar(jsonb), public.datos_solicitudes_lista(),
    public.datos_resolver(text), public.acepta_promociones(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.datos_autorizar(jsonb), public.datos_solicitar(jsonb), public.datos_solicitudes_lista(),
    public.datos_resolver(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.acepta_promociones(text, text), public.datos_autorizar(jsonb) TO service_role;
COMMIT;
NOTIFY pgrst, 'reload schema';
