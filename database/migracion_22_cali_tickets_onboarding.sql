-- ==============================================================================
-- MIGRACIÓN 22: CALI CON TICKET + ONBOARDING DE TAXIS Y PLACA BLANCA
--
-- A. Cali
--   * Las tablas cali_* tenían políticas "FOR ALL USING (true)" (migración 15):
--     cualquiera con la llave pública podía leer teléfonos de pasajeros, borrar
--     reservas o cambiar precios. Se cierran: solo admin (y el conductor dueño
--     de la salida, en lectura).
--   * El público opera por funciones: cali_salidas_publicas, cali_reservar,
--     cali_ticket, cali_mis_tickets, cali_cancelar, cali_crear_encomienda.
--   * trasladar_pasajero_cali pasa a exigir rol admin y elige un puesto libre.
--
-- B. Onboarding de conductores (taxi, placa blanca, moto, bici)
--   * solicitudes_conductor con ticket de inscripción; la crea la Edge Function
--     'registro-conductor'. El perfil queda inactivo hasta que un admin aprueba.
-- ==============================================================================

-- ---------- A. CALI ----------------------------------------------------------
DROP POLICY IF EXISTS "Acceso salidas cali" ON public.cali_salidas;
DROP POLICY IF EXISTS "Acceso reservas cali" ON public.cali_reservas;
DROP POLICY IF EXISTS "Acceso encomiendas cali" ON public.cali_encomiendas;

DROP POLICY IF EXISTS cali_salidas_admin ON public.cali_salidas;
CREATE POLICY cali_salidas_admin ON public.cali_salidas FOR ALL
    USING (public.domix_rol() = 'admin') WITH CHECK (public.domix_rol() = 'admin');
DROP POLICY IF EXISTS cali_salidas_conductor ON public.cali_salidas;
CREATE POLICY cali_salidas_conductor ON public.cali_salidas FOR SELECT
    USING (public.domix_rol() = 'courier' AND conductor_id = public.domix_uid());

DROP POLICY IF EXISTS cali_reservas_admin ON public.cali_reservas;
CREATE POLICY cali_reservas_admin ON public.cali_reservas FOR ALL
    USING (public.domix_rol() = 'admin') WITH CHECK (public.domix_rol() = 'admin');
DROP POLICY IF EXISTS cali_reservas_conductor ON public.cali_reservas;
CREATE POLICY cali_reservas_conductor ON public.cali_reservas FOR SELECT
    USING (public.domix_rol() = 'courier' AND salida_id IN (
        SELECT id FROM public.cali_salidas WHERE conductor_id = public.domix_uid()));

DROP POLICY IF EXISTS cali_encomiendas_admin ON public.cali_encomiendas;
CREATE POLICY cali_encomiendas_admin ON public.cali_encomiendas FOR ALL
    USING (public.domix_rol() = 'admin') WITH CHECK (public.domix_rol() = 'admin');
DROP POLICY IF EXISTS cali_encomiendas_conductor ON public.cali_encomiendas;
CREATE POLICY cali_encomiendas_conductor ON public.cali_encomiendas FOR SELECT
    USING (public.domix_rol() = 'courier' AND conductor_id = public.domix_uid());

ALTER TABLE public.cali_reservas
    ADD COLUMN IF NOT EXISTS codigo text,
    ADD COLUMN IF NOT EXISTS equipaje text NOT NULL DEFAULT 'ninguno',
    ADD COLUMN IF NOT EXISTS abordado_at timestamptz;

CREATE UNIQUE INDEX IF NOT EXISTS cali_reservas_codigo_idx ON public.cali_reservas (codigo);
-- Un puesto no puede estar dos veces en la misma salida
CREATE UNIQUE INDEX IF NOT EXISTS cali_reservas_puesto_idx
    ON public.cali_reservas (salida_id, puesto_numero) WHERE estado IN ('confirmada', 'abordado');

CREATE OR REPLACE FUNCTION public.cali_nuevo_codigo()
RETURNS text LANGUAGE sql VOLATILE AS $$
    SELECT 'DX-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 5));
$$;

CREATE OR REPLACE FUNCTION public.cali_punto_encuentro(p_origen text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
    SELECT CASE WHEN p_origen = 'Buenaventura' THEN 'Muelle El Piñal, Buenaventura'
                ELSE 'Terminal de Transportes, Cali' END;
$$;

-- Salidas abiertas con puestos ocupados (sin datos personales de nadie)
CREATE OR REPLACE FUNCTION public.cali_salidas_publicas(p_origen text DEFAULT NULL)
RETURNS jsonb
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
    SELECT coalesce(jsonb_agg(x ORDER BY x->>'hora'), '[]'::jsonb) FROM (
        SELECT jsonb_build_object(
            'id', s.id,
            'origen', s.origen,
            'destino', s.destino,
            'hora', s.hora_programada,
            'precio', s.precio_por_puesto,
            'puestos_totales', s.puestos_totales,
            'ocupados', (SELECT coalesce(jsonb_agg(r.puesto_numero), '[]'::jsonb) FROM public.cali_reservas r
                          WHERE r.salida_id = s.id AND r.estado IN ('confirmada', 'abordado')),
            'minimo', s.minimo_pasajeros,
            'estado', s.estado,
            'placa', s.placa,
            'conductor', (SELECT p.first_name FROM public.profiles p WHERE p.id = s.conductor_id),
            'modelo', (SELECT v.model FROM public.vehicles v WHERE upper(v.plate) = upper(s.placa) LIMIT 1),
            'punto_encuentro', public.cali_punto_encuentro(s.origen)
        ) AS x
        FROM public.cali_salidas s
        WHERE s.estado IN ('programada', 'en_turno', 'esperando_cupo', 'lista_para_salir')
          AND s.hora_programada > now() - interval '30 minutes'
          AND (p_origen IS NULL OR s.origen = p_origen)
    ) t;
$$;
GRANT EXECUTE ON FUNCTION public.cali_salidas_publicas(text) TO anon, authenticated;

-- JSON de un ticket (reserva + salida)
CREATE OR REPLACE FUNCTION public.cali_ticket_json(p_reserva_id bigint)
RETURNS jsonb
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
    SELECT jsonb_build_object(
        'codigo', r.codigo,
        'estado', r.estado,
        'puesto', r.puesto_numero,
        'pasajero', r.pasajero_nombre,
        'equipaje', r.equipaje,
        'metodo_pago', r.metodo_pago,
        'precio', s.precio_por_puesto,
        'abono_sugerido', round(s.precio_por_puesto * 0.30 / 100) * 100,
        'abono_pagado', r.abono_pagado,
        'saldo', r.saldo_pendiente,
        'salida_id', s.id,
        'origen', s.origen,
        'destino', s.destino,
        'hora', s.hora_programada,
        'estado_salida', s.estado,
        'placa', s.placa,
        'modelo', (SELECT v.model FROM public.vehicles v WHERE upper(v.plate) = upper(s.placa) LIMIT 1),
        'conductor', (SELECT trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, ''))
                        FROM public.profiles p WHERE p.id = s.conductor_id),
        'conductor_tel', (SELECT p.phone_number FROM public.profiles p WHERE p.id = s.conductor_id),
        'punto_encuentro', public.cali_punto_encuentro(s.origen),
        'creado', r.created_at
    )
    FROM public.cali_reservas r JOIN public.cali_salidas s ON s.id = r.salida_id
    WHERE r.id = p_reserva_id;
$$;
REVOKE EXECUTE ON FUNCTION public.cali_ticket_json(bigint) FROM PUBLIC, anon, authenticated;

-- Reservar un puesto (atómico: bloquea la salida y valida el puesto)
CREATE OR REPLACE FUNCTION public.cali_reservar(p jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_salida public.cali_salidas;
    v_nombre text := trim(coalesce(p->>'nombre', ''));
    v_tel text := coalesce(p->>'telefono', '');
    v_puesto int := nullif(p->>'puesto', '')::int;
    v_equipaje text := coalesce(nullif(p->>'equipaje', ''), 'ninguno');
    v_metodo text := coalesce(nullif(p->>'metodo_pago', ''), 'efectivo');
    v_precio numeric;
    v_abono numeric;
    v_id bigint;
    v_codigo text;
BEGIN
    IF length(v_nombre) < 2 THEN RAISE EXCEPTION 'Escribe tu nombre' USING errcode = '22023'; END IF;
    IF length(public.norm_tel(v_tel)) < 10 THEN RAISE EXCEPTION 'Revisa tu número de celular' USING errcode = '22023'; END IF;
    IF v_equipaje NOT IN ('ninguno', 'pequeno', 'grande') THEN v_equipaje := 'ninguno'; END IF;
    IF v_metodo NOT IN ('efectivo', 'nequi', 'daviplata', 'transferencia') THEN v_metodo := 'efectivo'; END IF;

    SELECT * INTO v_salida FROM public.cali_salidas WHERE id = (p->>'salida_id')::bigint FOR UPDATE;
    IF NOT FOUND OR v_salida.estado NOT IN ('programada', 'en_turno', 'esperando_cupo', 'lista_para_salir') THEN
        RAISE EXCEPTION 'Esta salida ya no está disponible' USING errcode = '22023';
    END IF;
    IF v_puesto IS NULL OR v_puesto < 1 OR v_puesto > v_salida.puestos_totales THEN
        RAISE EXCEPTION 'Elige un puesto válido' USING errcode = '22023';
    END IF;
    IF EXISTS (SELECT 1 FROM public.cali_reservas
                WHERE salida_id = v_salida.id AND puesto_numero = v_puesto AND estado IN ('confirmada', 'abordado')) THEN
        RAISE EXCEPTION 'Ese puesto acaba de ser reservado. Elige otro' USING errcode = '23505';
    END IF;

    v_precio := v_salida.precio_por_puesto;
    v_abono := round(v_precio * 0.30 / 100) * 100;
    v_codigo := public.cali_nuevo_codigo();
    WHILE EXISTS (SELECT 1 FROM public.cali_reservas WHERE codigo = v_codigo) LOOP
        v_codigo := public.cali_nuevo_codigo();
    END LOOP;

    -- El pago en línea aún no existe: el abono queda por cobrar y lo confirma Domix
    INSERT INTO public.cali_reservas (salida_id, pasajero_nombre, pasajero_telefono, pasajero_email,
                                      puesto_numero, abono_pagado, saldo_pendiente, metodo_pago,
                                      estado, codigo, equipaje)
    VALUES (v_salida.id, v_nombre, v_tel, nullif(trim(coalesce(p->>'email', '')), ''),
            v_puesto, 0, v_precio, v_metodo, 'confirmada', v_codigo, v_equipaje)
    RETURNING id INTO v_id;

    UPDATE public.cali_salidas
       SET puestos_ocupados = puestos_ocupados + 1,
           estado = CASE WHEN puestos_ocupados + 1 >= minimo_pasajeros
                              AND estado IN ('programada', 'en_turno', 'esperando_cupo')
                         THEN 'lista_para_salir'
                         WHEN estado = 'programada' THEN 'esperando_cupo'
                         ELSE estado END
     WHERE id = v_salida.id;

    RETURN public.cali_ticket_json(v_id) || jsonb_build_object('abono_sugerido', v_abono);
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_reservar(jsonb) TO anon, authenticated;

-- Consultar un ticket con su código y el celular con el que se reservó
CREATE OR REPLACE FUNCTION public.cali_ticket(p_codigo text, p_telefono text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_id bigint;
BEGIN
    SELECT id INTO v_id FROM public.cali_reservas
     WHERE codigo = upper(trim(p_codigo))
       AND public.norm_tel(pasajero_telefono) = public.norm_tel(p_telefono)
       AND length(public.norm_tel(p_telefono)) >= 10;
    IF v_id IS NULL THEN RETURN NULL; END IF;
    RETURN public.cali_ticket_json(v_id);
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_ticket(text, text) TO anon, authenticated;

-- Mis tickets: por celular verificado (o abierto si la verificación real no aplica)
CREATE OR REPLACE FUNCTION public.cali_mis_tickets(p_phone text, p_token text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_tel text := public.norm_tel(p_phone);
    v_ok boolean := false;
BEGIN
    IF length(v_tel) < 10 THEN RETURN '[]'::jsonb; END IF;

    IF NOT public.verificacion_real_aplica(p_phone) THEN
        v_ok := true;
    ELSIF p_token IS NOT NULL AND p_token <> '' THEN
        UPDATE public.telefonos_verificados
           SET last_used_at = now(), expires_at = greatest(expires_at, now() + interval '365 days')
         WHERE token_hash = public.sha256_hex(p_token)
           AND phone10 = v_tel AND revoked_at IS NULL AND expires_at > now()
        RETURNING true INTO v_ok;
    END IF;
    IF NOT coalesce(v_ok, false) THEN RETURN '[]'::jsonb; END IF;

    RETURN coalesce((
        SELECT jsonb_agg(public.cali_ticket_json(r.id) ORDER BY r.created_at DESC)
          FROM (SELECT id, created_at FROM public.cali_reservas
                 WHERE public.norm_tel(pasajero_telefono) = v_tel AND estado <> 'cancelada'
                 ORDER BY created_at DESC LIMIT 20) r
    ), '[]'::jsonb);
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_mis_tickets(text, text) TO anon, authenticated;

-- Cancelar un ticket (libera el puesto) mientras la salida no haya partido
CREATE OR REPLACE FUNCTION public.cali_cancelar(p_codigo text, p_telefono text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    r public.cali_reservas;
    s public.cali_salidas;
BEGIN
    SELECT * INTO r FROM public.cali_reservas
     WHERE codigo = upper(trim(p_codigo))
       AND public.norm_tel(pasajero_telefono) = public.norm_tel(p_telefono)
       AND length(public.norm_tel(p_telefono)) >= 10
     FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'No encontramos ese ticket' USING errcode = '22023'; END IF;
    IF r.estado <> 'confirmada' THEN RAISE EXCEPTION 'Este ticket ya no se puede cancelar' USING errcode = '22023'; END IF;

    SELECT * INTO s FROM public.cali_salidas WHERE id = r.salida_id FOR UPDATE;
    IF s.estado IN ('en_ruta', 'completada') THEN
        RAISE EXCEPTION 'El vehículo ya salió' USING errcode = '22023';
    END IF;

    UPDATE public.cali_reservas SET estado = 'cancelada' WHERE id = r.id;
    UPDATE public.cali_salidas
       SET puestos_ocupados = greatest(0, puestos_ocupados - 1),
           estado = CASE WHEN estado = 'lista_para_salir' AND puestos_ocupados - 1 < minimo_pasajeros
                         THEN 'esperando_cupo' ELSE estado END
     WHERE id = s.id;

    RETURN jsonb_build_object('ok', true, 'codigo', r.codigo);
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_cancelar(text, text) TO anon, authenticated;

-- Encomienda intermunicipal: la tarifa la fija la base, no el celular del cliente
CREATE OR REPLACE FUNCTION public.cali_crear_encomienda(p jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_id bigint;
    v_codigo text;
    v_tarifa numeric := 25000;
BEGIN
    IF coalesce(p->>'tipo_ruta', '') NOT IN ('enviar_a_cali', 'traer_de_cali') THEN
        RAISE EXCEPTION 'Elige si envías a Cali o traes de Cali' USING errcode = '22023';
    END IF;
    IF length(trim(coalesce(p->>'remitente_nombre', ''))) < 2
       OR length(trim(coalesce(p->>'destinatario_nombre', ''))) < 2
       OR length(trim(coalesce(p->>'direccion_recogida', ''))) < 4
       OR length(trim(coalesce(p->>'direccion_entrega', ''))) < 4
       OR length(trim(coalesce(p->>'descripcion_paquete', ''))) < 3 THEN
        RAISE EXCEPTION 'Completa los datos de la encomienda' USING errcode = '22023';
    END IF;
    IF length(public.norm_tel(p->>'remitente_telefono')) < 10 OR length(public.norm_tel(p->>'destinatario_telefono')) < 10 THEN
        RAISE EXCEPTION 'Revisa los celulares' USING errcode = '22023';
    END IF;

    INSERT INTO public.cali_encomiendas (tipo_ruta, remitente_nombre, remitente_telefono, remitente_email,
        destinatario_nombre, destinatario_telefono, direccion_recogida, direccion_entrega,
        descripcion_paquete, declarado_valor, tarifa_envio)
    VALUES (p->>'tipo_ruta', trim(p->>'remitente_nombre'), p->>'remitente_telefono',
        nullif(trim(coalesce(p->>'remitente_email', '')), ''),
        trim(p->>'destinatario_nombre'), p->>'destinatario_telefono',
        trim(p->>'direccion_recogida'), trim(p->>'direccion_entrega'),
        trim(p->>'descripcion_paquete'), least(coalesce(nullif(p->>'declarado_valor', '')::numeric, 0), 5000000), v_tarifa)
    RETURNING id, codigo_entrega INTO v_id, v_codigo;

    RETURN jsonb_build_object('id', v_id, 'codigo_entrega', v_codigo, 'tarifa', v_tarifa);
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_crear_encomienda(jsonb) TO anon, authenticated;

-- Traslado de pasajero entre vehículos: solo admin, y a un puesto realmente libre
CREATE OR REPLACE FUNCTION public.trasladar_pasajero_cali(p_reserva_id bigint, p_nueva_salida_id bigint)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_reserva RECORD;
    v_salida_origen RECORD;
    v_salida_destino RECORD;
    v_nuevo_puesto INTEGER;
BEGIN
    IF coalesce(public.domix_rol(), '') <> 'admin' THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;

    SELECT * INTO v_reserva FROM public.cali_reservas WHERE id = p_reserva_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Reserva no encontrada'; END IF;

    SELECT * INTO v_salida_origen FROM public.cali_salidas WHERE id = v_reserva.salida_id FOR UPDATE;
    SELECT * INTO v_salida_destino FROM public.cali_salidas WHERE id = p_nueva_salida_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Salida de destino no encontrada'; END IF;

    SELECT n INTO v_nuevo_puesto FROM generate_series(1, v_salida_destino.puestos_totales) n
     WHERE NOT EXISTS (SELECT 1 FROM public.cali_reservas r
                        WHERE r.salida_id = p_nueva_salida_id AND r.puesto_numero = n
                          AND r.estado IN ('confirmada', 'abordado'))
     ORDER BY n LIMIT 1;
    IF v_nuevo_puesto IS NULL THEN
        RAISE EXCEPTION 'El vehículo de destino (placa %) no tiene cupos disponibles', v_salida_destino.placa;
    END IF;

    UPDATE public.cali_reservas
       SET salida_id = p_nueva_salida_id, salida_anterior_id = v_salida_origen.id,
           puesto_numero = v_nuevo_puesto, estado = 'confirmada'
     WHERE id = p_reserva_id;

    UPDATE public.cali_salidas SET puestos_ocupados = GREATEST(0, puestos_ocupados - 1) WHERE id = v_salida_origen.id;
    UPDATE public.cali_salidas
       SET puestos_ocupados = puestos_ocupados + 1,
           estado = CASE WHEN (puestos_ocupados + 1) >= minimo_pasajeros THEN 'lista_para_salir' ELSE estado END
     WHERE id = v_salida_destino.id;

    RETURN jsonb_build_object('success', true, 'reserva_id', p_reserva_id,
        'nueva_salida_id', p_nueva_salida_id, 'nueva_placa', v_salida_destino.placa,
        'nuevo_puesto', v_nuevo_puesto,
        'mensaje', 'Pasajero trasladado exitosamente al vehículo ' || v_salida_destino.placa);
END;
$$;
GRANT EXECUTE ON FUNCTION public.trasladar_pasajero_cali(bigint, bigint) TO anon, authenticated;

-- ---------- B. ONBOARDING DE CONDUCTORES -------------------------------------
ALTER TABLE public.courier_documents DROP CONSTRAINT IF EXISTS courier_documents_doc_type_check;
ALTER TABLE public.courier_documents ADD CONSTRAINT courier_documents_doc_type_check
    CHECK (doc_type = ANY (ARRAY['cedula','licencia','soat','tarjeta_propiedad','tecnomecanica','tarjeta_operacion','selfie']));

ALTER TABLE public.vehicles
    ADD COLUMN IF NOT EXISTS make text,
    ADD COLUMN IF NOT EXISTS seats integer;

CREATE TABLE IF NOT EXISTS public.solicitudes_conductor (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket       text NOT NULL UNIQUE,
    estado       text NOT NULL DEFAULT 'borrador'
                 CHECK (estado IN ('borrador', 'pendiente', 'aprobada', 'rechazada', 'cancelada')),
    tipo         text NOT NULL CHECK (tipo IN ('taxi', 'placa_blanca', 'moto', 'bicicleta')),
    nombre       text NOT NULL,
    apellido     text NOT NULL,
    telefono     text NOT NULL,
    email        text,
    cedula       text NOT NULL,
    vehiculo     jsonb NOT NULL DEFAULT '{}'::jsonb,
    documentos   jsonb NOT NULL DEFAULT '{}'::jsonb,
    profile_id   uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
    notas        text,
    created_at   timestamptz NOT NULL DEFAULT now(),
    enviada_at   timestamptz,
    revisada_at  timestamptz
);
CREATE INDEX IF NOT EXISTS solicitudes_conductor_estado_idx ON public.solicitudes_conductor (estado, created_at DESC);
ALTER TABLE public.solicitudes_conductor ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS solicitudes_admin ON public.solicitudes_conductor;
CREATE POLICY solicitudes_admin ON public.solicitudes_conductor FOR ALL
    USING (public.domix_rol() = 'admin') WITH CHECK (public.domix_rol() = 'admin');

-- Aprobar: activa perfil, vehículo, documentos y la cuenta de conductor
CREATE OR REPLACE FUNCTION public.aprobar_solicitud_conductor(p_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    s public.solicitudes_conductor;
BEGIN
    IF coalesce(public.domix_rol(), '') <> 'admin' THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;
    SELECT * INTO s FROM public.solicitudes_conductor WHERE id = p_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Solicitud no encontrada'; END IF;
    IF s.estado <> 'pendiente' OR s.profile_id IS NULL THEN
        RAISE EXCEPTION 'La solicitud no está pendiente de revisión';
    END IF;

    UPDATE public.profiles SET is_active = true WHERE id = s.profile_id;
    UPDATE public.courier_profiles SET is_active = true WHERE id = s.profile_id;
    UPDATE public.vehicles SET is_active = true WHERE courier_id = s.profile_id;
    UPDATE public.courier_documents SET status = 'approved', reviewed_at = now() WHERE courier_id = s.profile_id;
    UPDATE public.solicitudes_conductor SET estado = 'aprobada', revisada_at = now(), notas = NULL WHERE id = p_id;

    RETURN jsonb_build_object('ok', true, 'profile_id', s.profile_id, 'ticket', s.ticket);
END;
$$;
GRANT EXECUTE ON FUNCTION public.aprobar_solicitud_conductor(uuid) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.rechazar_solicitud_conductor(p_id uuid, p_nota text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF coalesce(public.domix_rol(), '') <> 'admin' THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;
    UPDATE public.solicitudes_conductor
       SET estado = 'rechazada', notas = nullif(trim(coalesce(p_nota, '')), ''), revisada_at = now()
     WHERE id = p_id AND estado = 'pendiente';
    IF NOT FOUND THEN RAISE EXCEPTION 'La solicitud no está pendiente de revisión'; END IF;
    RETURN jsonb_build_object('ok', true);
END;
$$;
GRANT EXECUTE ON FUNCTION public.rechazar_solicitud_conductor(uuid, text) TO anon, authenticated;
