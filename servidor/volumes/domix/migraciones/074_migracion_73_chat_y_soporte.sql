-- Un solo chat para todo: pedido (P:codigo), viaje a Cali (C:DX-…) y soporte (S:SOP-…).
-- Las tablas no tienen políticas: solo se entra por estas funciones, que revisan quién es cada persona.
BEGIN;

CREATE TABLE IF NOT EXISTS public.soporte_casos (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo text NOT NULL UNIQUE,
    clave_hash text NOT NULL,
    autor_rol text NOT NULL CHECK (autor_rol IN ('cliente', 'repartidor', 'conductor')),
    profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
    phone10 text, nombre text NOT NULL,
    categoria text NOT NULL CHECK (categoria IN ('pedido', 'viaje', 'pago', 'cuenta', 'app', 'otro')),
    asunto text NOT NULL,
    referencia text,
    estado text NOT NULL DEFAULT 'nuevo' CHECK (estado IN ('nuevo', 'en_proceso', 'esperando', 'resuelto')),
    prioridad text NOT NULL DEFAULT 'normal' CHECK (prioridad IN ('normal', 'alta')),
    orden double precision NOT NULL DEFAULT 0,
    responsable uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
    creado_at timestamptz NOT NULL DEFAULT now(), actualizado_at timestamptz NOT NULL DEFAULT now(), resuelto_at timestamptz
);
CREATE INDEX IF NOT EXISTS soporte_casos_tablero_idx ON public.soporte_casos (estado, orden);
CREATE INDEX IF NOT EXISTS soporte_casos_tel_idx ON public.soporte_casos (phone10);

CREATE TABLE IF NOT EXISTS public.hilo_mensajes (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    hilo text NOT NULL,
    rol text NOT NULL CHECK (rol IN ('cliente', 'conductor', 'equipo', 'nota', 'sistema')),
    nombre text, texto text,
    archivo_mime text, archivo_nombre text, archivo_seg int, archivo bytea,
    creado_at timestamptz NOT NULL DEFAULT now(), leido_at timestamptz,
    CONSTRAINT hilo_con_contenido CHECK (texto IS NOT NULL OR archivo IS NOT NULL),
    CONSTRAINT hilo_archivo_peso CHECK (archivo IS NULL OR octet_length(archivo) <= 4194304)
);
CREATE INDEX IF NOT EXISTS hilo_mensajes_hilo_idx ON public.hilo_mensajes (hilo, id);
ALTER TABLE public.soporte_casos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hilo_mensajes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.soporte_casos, public.hilo_mensajes FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.soporte_casos, public.hilo_mensajes TO service_role;

CREATE OR REPLACE FUNCTION public.es_equipo() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT coalesce(public.domix_rol() IN ('admin', 'coordinador', 'despachador'), false);
$$;

CREATE OR REPLACE FUNCTION public.hilo_id(p text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
    SELECT CASE WHEN p LIKE 'P:%' THEN 'P:' || lower(substr(p, 3)) ELSE upper(p) END;
$$;

-- Quién llama, con quién habla y si puede escribir. Sin fila: no tiene permiso.
CREATE OR REPLACE FUNCTION public.hilo_contexto(p_hilo text, p_phone text, p_token text)
RETURNS TABLE (rol text, yo text, abierto boolean, titulo text, con_nombre text, con_tel text, avisar text[])
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_tipo text := left(p_hilo, 2); v_ref text := substr(p_hilo, 3); v_eq boolean := public.es_equipo();
    r public.service_requests; b public.cali_reservas; s public.cali_salidas; k public.soporte_casos; c public.profiles;
    v_mio boolean;
BEGIN
    IF v_tipo = 'P:' THEN
        SELECT * INTO r FROM public.service_requests WHERE tracking_code = lower(v_ref); IF NOT FOUND THEN RETURN; END IF;
        SELECT * INTO c FROM public.profiles WHERE id = r.courier_id;
        titulo := 'Pedido ' || r.tracking_code;
        abierto := r.status NOT IN ('cancelled', 'pending_payment', 'pending_verification') AND (r.status <> 'delivered' OR coalesce(r.delivered_at, now()) > now() - interval '2 hours');
        IF v_eq THEN rol := 'equipo'; yo := 'Domix'; con_nombre := r.contact_name; con_tel := r.contact_phone;
        ELSIF public.domix_rol() = 'courier' AND r.courier_id = public.domix_uid() THEN rol := 'conductor'; yo := c.first_name; con_nombre := r.contact_name; con_tel := CASE WHEN abierto THEN r.contact_phone END;
        ELSIF length(coalesce(public.norm_tel(p_phone), '')) >= 10 AND public.norm_tel(p_phone) = public.norm_tel(r.contact_phone)
              AND (NOT public.verificacion_real_aplica(p_phone) OR public.dispositivo_verificado(p_phone, p_token)) THEN
            rol := 'cliente'; yo := r.contact_name; con_nombre := coalesce(c.first_name, 'Domix'); con_tel := CASE WHEN r.status IN ('assigned', 'picked_up', 'in_progress') THEN c.phone_number END;
        ELSE RETURN; END IF;
        avisar := CASE rol WHEN 'cliente' THEN ARRAY['conductor:' || r.courier_id] WHEN 'conductor' THEN ARRAY[r.tracking_code] ELSE ARRAY[r.tracking_code, 'conductor:' || r.courier_id] END;
    ELSIF v_tipo = 'C:' THEN
        SELECT * INTO b FROM public.cali_reservas WHERE codigo = upper(v_ref); IF NOT FOUND THEN RETURN; END IF;
        SELECT * INTO s FROM public.cali_salidas WHERE id = b.salida_id;
        SELECT * INTO c FROM public.profiles WHERE id = s.conductor_id;
        titulo := 'Viaje a ' || s.destino;
        abierto := b.estado IN ('confirmada', 'abordado') AND s.estado <> 'cancelada' AND (s.estado <> 'completada' OR coalesce(s.llegada_real_at, now()) > now() - interval '12 hours');
        IF v_eq THEN rol := 'equipo'; yo := 'Domix'; con_nombre := b.pasajero_nombre; con_tel := b.pasajero_telefono;
        ELSIF public.domix_rol() = 'courier' AND s.conductor_id = public.domix_uid() AND b.estado IN ('confirmada', 'abordado') THEN rol := 'conductor'; yo := c.first_name; con_nombre := b.pasajero_nombre; con_tel := b.pasajero_telefono;
        ELSIF length(coalesce(public.norm_tel(p_phone), '')) >= 10 AND public.norm_tel(p_phone) = public.norm_tel(b.pasajero_telefono) THEN
            rol := 'cliente'; yo := b.pasajero_nombre; con_nombre := coalesce(c.first_name, 'Domix'); con_tel := CASE WHEN abierto THEN c.phone_number END;
        ELSE RETURN; END IF;
        avisar := CASE rol WHEN 'cliente' THEN ARRAY['conductor:' || s.conductor_id] WHEN 'conductor' THEN ARRAY[b.codigo] ELSE ARRAY[b.codigo, 'conductor:' || s.conductor_id] END;
    ELSIF v_tipo = 'S:' THEN
        SELECT * INTO k FROM public.soporte_casos WHERE codigo = upper(v_ref); IF NOT FOUND THEN RETURN; END IF;
        v_mio := (k.profile_id IS NOT NULL AND k.profile_id = public.domix_uid()) OR (p_token IS NOT NULL AND length(p_token) >= 20 AND k.clave_hash = public.sha256_hex(p_token))
              OR (k.autor_rol = 'cliente' AND k.phone10 IS NOT NULL AND k.phone10 = public.norm_tel(p_phone) AND public.dispositivo_verificado(p_phone, p_token));
        titulo := k.asunto; abierto := true;
        IF v_eq THEN rol := 'equipo'; yo := 'Domix'; con_nombre := k.nombre; con_tel := k.phone10;
        ELSIF v_mio THEN rol := CASE k.autor_rol WHEN 'cliente' THEN 'cliente' ELSE 'conductor' END; yo := k.nombre; con_nombre := 'Soporte Domix'; con_tel := '3157924906';
        ELSE RETURN; END IF;
        avisar := CASE WHEN rol = 'equipo' THEN ARRAY[k.codigo, 'conductor:' || k.profile_id] ELSE ARRAY[]::text[] END;
    ELSE RETURN; END IF;
    avisar := array_remove(avisar, NULL);
    RETURN NEXT;
END $$;

CREATE OR REPLACE FUNCTION public.hilo_listar(p_hilo text, p_phone text DEFAULT NULL, p_token text DEFAULT NULL, p_desde bigint DEFAULT 0) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE x record; v_n int;
BEGIN
    p_hilo := public.hilo_id(p_hilo);
    SELECT * INTO x FROM public.hilo_contexto(p_hilo, p_phone, p_token);
    IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'sin_permiso'); END IF;
    UPDATE public.hilo_mensajes SET leido_at = now()
     WHERE hilo = p_hilo AND leido_at IS NULL AND rol NOT IN ('nota', 'sistema') AND rol <> x.rol AND (x.rol <> 'equipo' OR p_hilo LIKE 'S:%');
    GET DIAGNOSTICS v_n = ROW_COUNT;
    IF v_n > 0 THEN PERFORM public.avisar_domix('en-vivo', jsonb_build_object('refs', jsonb_build_array('hilo:' || substr(p_hilo, 3)))); END IF;
    RETURN jsonb_build_object('ok', true, 'rol', x.rol, 'abierto', x.abierto, 'titulo', x.titulo, 'con', jsonb_build_object('nombre', x.con_nombre, 'telefono', x.con_tel),
        'leido_hasta', (SELECT max(id) FROM public.hilo_mensajes WHERE hilo = p_hilo AND rol = x.rol AND leido_at IS NOT NULL),
        'mensajes', coalesce((SELECT jsonb_agg(m ORDER BY (m->>'id')::bigint) FROM (
            SELECT jsonb_build_object('id', id, 'rol', rol, 'nombre', nombre, 'texto', texto, 'mime', archivo_mime, 'archivo', archivo_nombre, 'seg', archivo_seg,
                                      'peso', octet_length(archivo), 'creado_at', creado_at) AS m
              FROM public.hilo_mensajes WHERE hilo = p_hilo AND id > coalesce(p_desde, 0) AND (rol <> 'nota' OR x.rol = 'equipo') ORDER BY id DESC LIMIT 200) t), '[]'::jsonb));
END $$;

CREATE OR REPLACE FUNCTION public.hilo_enviar(p_hilo text, p_phone text DEFAULT NULL, p_token text DEFAULT NULL, p_texto text DEFAULT NULL, p_archivo jsonb DEFAULT NULL, p_nota boolean DEFAULT false) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    x record; v_id bigint; v_txt text := nullif(left(trim(coalesce(p_texto, '')), 2000), ''); v_mime text := lower(split_part(coalesce(p_archivo->>'mime', ''), ';', 1));
    v_bytes bytea; v_ref text; v_nota boolean;
BEGIN
    p_hilo := public.hilo_id(p_hilo);
    SELECT * INTO x FROM public.hilo_contexto(p_hilo, p_phone, p_token);
    IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'No tienes permiso para escribir aquí.'); END IF;
    IF NOT x.abierto THEN RETURN jsonb_build_object('ok', false, 'error', 'Este chat ya se cerró. Escríbenos por Soporte.'); END IF;
    v_nota := coalesce(p_nota, false) AND x.rol = 'equipo' AND p_hilo LIKE 'S:%';
    IF p_archivo IS NOT NULL THEN
        IF v_mime NOT IN ('image/jpeg', 'image/png', 'image/webp', 'audio/webm', 'audio/mp4', 'audio/ogg', 'audio/mpeg', 'audio/aac', 'application/pdf',
                          'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                          'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/plain', 'text/csv') THEN
            RETURN jsonb_build_object('ok', false, 'error', 'Ese tipo de archivo no se puede enviar.');
        END IF;
        IF length(coalesce(p_archivo->>'b64', '')) > 5600000 THEN RETURN jsonb_build_object('ok', false, 'error', 'El archivo pesa más de 4 MB.'); END IF;
        BEGIN v_bytes := decode(p_archivo->>'b64', 'base64'); EXCEPTION WHEN OTHERS THEN RETURN jsonb_build_object('ok', false, 'error', 'El archivo llegó dañado.'); END;
        IF octet_length(v_bytes) = 0 THEN v_bytes := NULL; END IF;
    END IF;
    IF v_txt IS NULL AND v_bytes IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'Escribe un mensaje.'); END IF;
    IF (SELECT count(*) FROM public.hilo_mensajes WHERE hilo = p_hilo AND rol = x.rol AND creado_at > now() - interval '1 minute') >= 25 THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Vas muy rápido. Espera un momento.');
    END IF;
    INSERT INTO public.hilo_mensajes (hilo, rol, nombre, texto, archivo_mime, archivo_nombre, archivo_seg, archivo)
    VALUES (p_hilo, CASE WHEN v_nota THEN 'nota' ELSE x.rol END, left(CASE WHEN v_nota THEN coalesce((SELECT first_name FROM public.profiles WHERE id = public.domix_uid()), 'Equipo') ELSE split_part(coalesce(x.yo, ''), ' ', 1) END, 60), v_txt,
            CASE WHEN v_bytes IS NOT NULL THEN v_mime END, CASE WHEN v_bytes IS NOT NULL THEN left(regexp_replace(coalesce(p_archivo->>'nombre', 'archivo'), '[\\/<>"\r\n]', '', 'g'), 90) END,
            CASE WHEN p_archivo->>'seg' ~ '^\d{1,4}$' THEN (p_archivo->>'seg')::int END, v_bytes)
    RETURNING id INTO v_id;
    IF p_hilo LIKE 'S:%' THEN
        UPDATE public.soporte_casos SET actualizado_at = now(),
               estado = CASE WHEN v_nota THEN estado WHEN x.rol = 'equipo' AND estado = 'nuevo' THEN 'en_proceso' WHEN x.rol <> 'equipo' AND estado IN ('esperando', 'resuelto') THEN 'en_proceso' ELSE estado END,
               resuelto_at = CASE WHEN x.rol <> 'equipo' THEN NULL ELSE resuelto_at END
         WHERE codigo = upper(substr(p_hilo, 3));
    END IF;
    PERFORM public.avisar_domix('en-vivo', jsonb_build_object('refs', to_jsonb(ARRAY['hilo:' || substr(p_hilo, 3), 'panel'] || x.avisar)));
    IF NOT v_nota THEN
        FOREACH v_ref IN ARRAY x.avisar LOOP
            PERFORM public.avisar_domix('push-aviso', jsonb_build_object('referencia', v_ref, 'titulo', coalesce(split_part(x.yo, ' ', 1), 'Domix') || ' te escribió',
                'cuerpo', coalesce(left(v_txt, 120), CASE WHEN v_mime LIKE 'audio/%' THEN 'Nota de voz' WHEN v_mime LIKE 'image/%' THEN 'Foto' ELSE 'Documento' END), 'url', '/chat/' || p_hilo));
        END LOOP;
    END IF;
    RETURN jsonb_build_object('ok', true, 'id', v_id);
END $$;

CREATE OR REPLACE FUNCTION public.hilo_archivo(p_hilo text, p_id bigint, p_phone text DEFAULT NULL, p_token text DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE x record; m public.hilo_mensajes;
BEGIN
    p_hilo := public.hilo_id(p_hilo);
    SELECT * INTO x FROM public.hilo_contexto(p_hilo, p_phone, p_token); IF NOT FOUND THEN RETURN NULL; END IF;
    SELECT * INTO m FROM public.hilo_mensajes WHERE id = p_id AND hilo = p_hilo AND archivo IS NOT NULL AND (rol <> 'nota' OR x.rol = 'equipo'); IF NOT FOUND THEN RETURN NULL; END IF;
    RETURN jsonb_build_object('mime', m.archivo_mime, 'nombre', m.archivo_nombre, 'b64', replace(encode(m.archivo, 'base64'), E'\n', ''));
END $$;

CREATE OR REPLACE FUNCTION public.soporte_crear(p jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_uid uuid := CASE WHEN public.domix_rol() = 'courier' THEN public.domix_uid() END; v_tel text := public.norm_tel(p->>'telefono'); v_nombre text := left(trim(coalesce(p->>'nombre', '')), 80);
    v_cat text := coalesce(p->>'categoria', 'otro'); v_txt text := left(trim(coalesce(p->>'texto', '')), 2000); v_rol text := 'cliente'; v_cod text; v_clave text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''); v_env jsonb;
BEGIN
    IF v_uid IS NOT NULL THEN
        SELECT first_name, public.norm_tel(phone_number) INTO v_nombre, v_tel FROM public.profiles WHERE id = v_uid;
        v_rol := CASE WHEN EXISTS (SELECT 1 FROM public.vehicles WHERE courier_id = v_uid AND vehicle_type = 'placa_blanca') THEN 'conductor' ELSE 'repartidor' END;
    ELSIF length(coalesce(v_tel, '')) < 10 OR length(v_nombre) < 2 THEN RETURN jsonb_build_object('ok', false, 'error', 'Escribe tu nombre y tu celular.'); END IF;
    IF length(v_txt) < 5 THEN RETURN jsonb_build_object('ok', false, 'error', 'Cuéntanos qué pasó.'); END IF;
    IF v_cat NOT IN ('pedido', 'viaje', 'pago', 'cuenta', 'app', 'otro') THEN v_cat := 'otro'; END IF;
    IF (SELECT count(*) FROM public.soporte_casos WHERE phone10 = v_tel AND creado_at > now() - interval '1 hour') >= 5 OR (SELECT count(*) FROM public.soporte_casos WHERE creado_at > now() - interval '1 hour') >= 200 THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Ya tenemos tus casos. Escríbenos dentro de uno de ellos.');
    END IF;
    LOOP v_cod := 'SOP-' || upper(substr(md5(gen_random_uuid()::text), 1, 6)); EXIT WHEN NOT EXISTS (SELECT 1 FROM public.soporte_casos WHERE codigo = v_cod); END LOOP;
    INSERT INTO public.soporte_casos (codigo, clave_hash, autor_rol, profile_id, phone10, nombre, categoria, asunto, referencia, orden)
    VALUES (v_cod, public.sha256_hex(v_clave), v_rol, v_uid, v_tel, v_nombre, v_cat, left(split_part(v_txt, E'\n', 1), 90), left(nullif(trim(coalesce(p->>'referencia', '')), ''), 40), -extract(epoch FROM now()));
    v_env := public.hilo_enviar('S:' || v_cod, v_tel, v_clave, v_txt, p->'archivo');
    IF NOT coalesce((v_env->>'ok')::boolean, false) THEN DELETE FROM public.soporte_casos WHERE codigo = v_cod; RETURN v_env; END IF;
    RETURN jsonb_build_object('ok', true, 'codigo', v_cod, 'clave', v_clave);
END $$;

CREATE OR REPLACE FUNCTION public.soporte_mios(p_phone text DEFAULT NULL, p_token text DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := CASE WHEN public.domix_rol() = 'courier' THEN public.domix_uid() END; v_ok boolean := public.dispositivo_verificado(p_phone, p_token);
BEGIN
    RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('codigo', k.codigo, 'asunto', k.asunto, 'categoria', k.categoria, 'estado', k.estado, 'actualizado_at', k.actualizado_at,
            'nuevos', (SELECT count(*) FROM public.hilo_mensajes m WHERE m.hilo = 'S:' || k.codigo AND m.rol = 'equipo' AND m.leido_at IS NULL)) ORDER BY k.actualizado_at DESC)
        FROM public.soporte_casos k WHERE (v_uid IS NOT NULL AND k.profile_id = v_uid) OR (v_uid IS NULL AND v_ok AND k.autor_rol = 'cliente' AND k.phone10 = public.norm_tel(p_phone))), '[]'::jsonb);
END $$;

CREATE OR REPLACE FUNCTION public.soporte_tablero() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF NOT public.es_equipo() THEN RAISE EXCEPTION 'no autorizado' USING errcode = '42501'; END IF;
    RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('codigo', k.codigo, 'asunto', k.asunto, 'categoria', k.categoria, 'estado', k.estado, 'prioridad', k.prioridad, 'orden', k.orden, 'nombre', k.nombre,
            'telefono', k.phone10, 'autor', k.autor_rol, 'referencia', k.referencia, 'responsable', (SELECT first_name FROM public.profiles WHERE id = k.responsable), 'creado_at', k.creado_at, 'actualizado_at', k.actualizado_at,
            'nuevos', (SELECT count(*) FROM public.hilo_mensajes m WHERE m.hilo = 'S:' || k.codigo AND m.rol IN ('cliente', 'conductor') AND m.leido_at IS NULL),
            'ultimo', (SELECT coalesce(left(m.texto, 90), 'Archivo') FROM public.hilo_mensajes m WHERE m.hilo = 'S:' || k.codigo AND m.rol <> 'nota' ORDER BY m.id DESC LIMIT 1)) ORDER BY k.orden)
        FROM public.soporte_casos k WHERE k.estado <> 'resuelto' OR k.resuelto_at > now() - interval '30 days'), '[]'::jsonb);
END $$;

CREATE OR REPLACE FUNCTION public.soporte_mover(p_codigo text, p_estado text DEFAULT NULL, p_orden double precision DEFAULT NULL, p_prioridad text DEFAULT NULL, p_tomar boolean DEFAULT false) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE k public.soporte_casos;
BEGIN
    IF NOT public.es_equipo() THEN RAISE EXCEPTION 'no autorizado' USING errcode = '42501'; END IF;
    SELECT * INTO k FROM public.soporte_casos WHERE codigo = p_codigo FOR UPDATE; IF NOT FOUND THEN RETURN jsonb_build_object('ok', false); END IF;
    UPDATE public.soporte_casos SET estado = coalesce(p_estado, estado), orden = coalesce(p_orden, orden), prioridad = coalesce(p_prioridad, prioridad),
           responsable = CASE WHEN p_tomar THEN public.domix_uid() ELSE responsable END, resuelto_at = CASE WHEN p_estado = 'resuelto' THEN now() WHEN p_estado IS NOT NULL THEN NULL ELSE resuelto_at END WHERE id = k.id;
    IF p_estado IS NOT NULL AND p_estado <> k.estado THEN
        INSERT INTO public.hilo_mensajes (hilo, rol, texto) VALUES ('S:' || k.codigo, 'sistema', CASE p_estado WHEN 'resuelto' THEN 'Caso resuelto. Si algo falta, responde aquí y lo abrimos otra vez.' WHEN 'esperando' THEN 'Esperamos tu respuesta.' WHEN 'en_proceso' THEN 'Estamos trabajando en tu caso.' ELSE 'Recibimos tu caso.' END);
        IF p_estado = 'resuelto' THEN
            PERFORM public.avisar_domix('push-aviso', jsonb_build_object('referencia', coalesce('conductor:' || k.profile_id, k.codigo), 'titulo', 'Resolvimos tu caso', 'cuerpo', k.asunto, 'url', '/chat/S:' || k.codigo));
        END IF;
    END IF;
    PERFORM public.avisar_domix('en-vivo', jsonb_build_object('refs', jsonb_build_array('panel', 'hilo:' || k.codigo)));
    RETURN jsonb_build_object('ok', true);
END $$;

REVOKE ALL ON FUNCTION public.es_equipo(), public.hilo_id(text), public.hilo_contexto(text, text, text), public.hilo_listar(text, text, text, bigint), public.hilo_enviar(text, text, text, text, jsonb, boolean),
    public.hilo_archivo(text, bigint, text, text), public.soporte_crear(jsonb), public.soporte_mios(text, text), public.soporte_tablero(), public.soporte_mover(text, text, double precision, text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.hilo_listar(text, text, text, bigint), public.hilo_enviar(text, text, text, text, jsonb, boolean), public.hilo_archivo(text, bigint, text, text), public.soporte_crear(jsonb),
    public.soporte_mios(text, text), public.soporte_tablero(), public.soporte_mover(text, text, double precision, text, boolean) TO anon, authenticated;
COMMIT;
NOTIFY pgrst, 'reload schema';
