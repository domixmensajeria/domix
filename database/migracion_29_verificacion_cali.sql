-- ==============================================================================
-- MIGRACIÓN 29: VERIFICACIÓN DE CELULAR TAMBIÉN EN VIAJES A CALI Y ENCOMIENDAS
--
-- Igual que Rappi/Uber: el cliente llena todo, y al final confirma su celular con un código
-- de 4 dígitos para que el servicio continúe. Antes de verificar:
--   * la reserva de puesto queda 'por_verificar' (el puesto se aparta, el conductor no la ve);
--   * la encomienda queda 'por_verificar' (nadie la ve para asignarla).
-- Si no verifica en 30 minutos, la reserva/encomienda se cancela sola y el puesto se libera.
-- Un dispositivo ya verificado para ese celular (365 días) salta el paso.
-- ==============================================================================

-- ---------- Estados nuevos ----------------------------------------------------
ALTER TABLE public.cali_reservas DROP CONSTRAINT IF EXISTS cali_reservas_estado_check;
ALTER TABLE public.cali_reservas ADD CONSTRAINT cali_reservas_estado_check
    CHECK (estado IN ('por_verificar', 'confirmada', 'trasladada', 'abordado', 'cancelada'));

ALTER TABLE public.cali_encomiendas DROP CONSTRAINT IF EXISTS cali_encomiendas_estado_check;
ALTER TABLE public.cali_encomiendas ADD CONSTRAINT cali_encomiendas_estado_check
    CHECK (estado IN ('por_verificar', 'pendiente', 'asignada', 'recolectada', 'en_transito', 'entregada', 'cancelada'));

-- El puesto apartado (por verificar) cuenta como ocupado: nadie más puede tomarlo
DROP INDEX IF EXISTS public.cali_reservas_puesto_idx;
CREATE UNIQUE INDEX cali_reservas_puesto_idx ON public.cali_reservas (salida_id, puesto_numero)
    WHERE estado IN ('por_verificar', 'confirmada', 'abordado');

-- ---------- Limpieza de pendientes vencidos --------------------------------------
CREATE OR REPLACE FUNCTION public.cali_limpiar_por_verificar()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    r record;
BEGIN
    FOR r IN SELECT id, salida_id FROM public.cali_reservas
              WHERE estado = 'por_verificar' AND created_at < now() - interval '30 minutes' LOOP
        UPDATE public.cali_reservas SET estado = 'cancelada' WHERE id = r.id;
        UPDATE public.cali_salidas
           SET puestos_ocupados = greatest(0, puestos_ocupados - 1),
               estado = CASE WHEN estado = 'lista_para_salir' AND puestos_ocupados - 1 < minimo_pasajeros
                             THEN 'esperando_cupo' ELSE estado END
         WHERE id = r.salida_id;
    END LOOP;
    UPDATE public.cali_encomiendas SET estado = 'cancelada'
     WHERE estado = 'por_verificar' AND created_at < now() - interval '30 minutes';
END;
$$;
REVOKE EXECUTE ON FUNCTION public.cali_limpiar_por_verificar() FROM PUBLIC, anon, authenticated;

-- ¿Este dispositivo ya está verificado para ese celular? (renueva el plazo si lo está)
CREATE OR REPLACE FUNCTION public.dispositivo_verificado(p_phone text, p_token text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_ok boolean := false;
BEGIN
    IF p_token IS NULL OR p_token = '' THEN RETURN false; END IF;
    UPDATE public.telefonos_verificados
       SET last_used_at = now(), expires_at = greatest(expires_at, now() + interval '365 days')
     WHERE token_hash = public.sha256_hex(p_token)
       AND phone10 = public.norm_tel(p_phone) AND revoked_at IS NULL AND expires_at > now()
    RETURNING true INTO v_ok;
    RETURN coalesce(v_ok, false);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.dispositivo_verificado(text, text) FROM PUBLIC, anon, authenticated;

-- ---------- Salidas públicas: el puesto apartado se ve ocupado ---------------------
CREATE OR REPLACE FUNCTION public.cali_salidas_publicas(p_origen text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    PERFORM public.cali_limpiar_por_verificar();
    RETURN (
        SELECT coalesce(jsonb_agg(x ORDER BY x->>'hora'), '[]'::jsonb) FROM (
            SELECT jsonb_build_object(
                'id', s.id, 'origen', s.origen, 'destino', s.destino, 'hora', s.hora_programada,
                'precio', s.precio_por_puesto, 'puestos_totales', s.puestos_totales,
                'ocupados', (SELECT coalesce(jsonb_agg(r.puesto_numero), '[]'::jsonb) FROM public.cali_reservas r
                              WHERE r.salida_id = s.id AND r.estado IN ('por_verificar', 'confirmada', 'abordado')),
                'minimo', s.minimo_pasajeros, 'estado', s.estado, 'placa', s.placa,
                'conductor', (SELECT p.first_name FROM public.profiles p WHERE p.id = s.conductor_id),
                'modelo', (SELECT v.model FROM public.vehicles v WHERE upper(v.plate) = upper(s.placa) LIMIT 1),
                'punto_encuentro', public.cali_punto_encuentro(s.origen)
            ) AS x
            FROM public.cali_salidas s
            WHERE s.estado IN ('programada', 'en_turno', 'esperando_cupo', 'lista_para_salir')
              AND s.hora_programada > now() - interval '30 minutes'
              AND (p_origen IS NULL OR s.origen = p_origen)
        ) t
    );
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_salidas_publicas(text) TO anon, authenticated;

-- ---------- Reservar: pendiente de verificación si hace falta ------------------------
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
    v_id bigint;
    v_codigo text;
    v_estado text := 'confirmada';
BEGIN
    PERFORM public.cali_limpiar_por_verificar();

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
                WHERE salida_id = v_salida.id AND puesto_numero = v_puesto AND estado IN ('por_verificar', 'confirmada', 'abordado')) THEN
        RAISE EXCEPTION 'Ese puesto acaba de ser reservado. Elige otro' USING errcode = '23505';
    END IF;

    -- ¿Hay que verificar el celular antes de confirmar?
    IF public.verificacion_aplica(v_tel) AND NOT public.dispositivo_verificado(v_tel, p->>'device_token') THEN
        v_estado := 'por_verificar';
    END IF;

    v_precio := v_salida.precio_por_puesto;
    v_codigo := public.cali_nuevo_codigo();
    WHILE EXISTS (SELECT 1 FROM public.cali_reservas WHERE codigo = v_codigo) LOOP
        v_codigo := public.cali_nuevo_codigo();
    END LOOP;

    INSERT INTO public.cali_reservas (salida_id, pasajero_nombre, pasajero_telefono, pasajero_email,
                                      puesto_numero, abono_pagado, saldo_pendiente, metodo_pago,
                                      estado, codigo, equipaje)
    VALUES (v_salida.id, v_nombre, v_tel, nullif(trim(coalesce(p->>'email', '')), ''),
            v_puesto, 0, v_precio, v_metodo, v_estado, v_codigo, v_equipaje)
    RETURNING id INTO v_id;

    UPDATE public.cali_salidas
       SET puestos_ocupados = puestos_ocupados + 1,
           estado = CASE WHEN puestos_ocupados + 1 >= minimo_pasajeros
                              AND estado IN ('programada', 'en_turno', 'esperando_cupo')
                         THEN 'lista_para_salir'
                         WHEN estado = 'programada' THEN 'esperando_cupo'
                         ELSE estado END
     WHERE id = v_salida.id;

    RETURN public.cali_ticket_json(v_id);
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_reservar(jsonb) TO anon, authenticated;

-- Cancelar también sirve para una reserva por verificar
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
    IF r.estado NOT IN ('confirmada', 'por_verificar') THEN RAISE EXCEPTION 'Este ticket ya no se puede cancelar' USING errcode = '22023'; END IF;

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

-- ---------- Encomienda: por verificar si hace falta ---------------------------------
CREATE OR REPLACE FUNCTION public.cali_crear_encomienda(p jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_id bigint;
    v_codigo text;
    v_tamano text := coalesce(nullif(p->>'tamano', ''), 'mediano');
    v_tarifa numeric;
    v_estado text := 'pendiente';
BEGIN
    PERFORM public.cali_limpiar_por_verificar();
    IF v_tamano NOT IN ('pequeno', 'mediano', 'grande', 'platon') THEN v_tamano := 'mediano'; END IF;
    v_tarifa := (public.cali_tarifas_encomienda()->>v_tamano)::numeric;

    IF length(trim(coalesce(p->>'remitente_nombre', ''))) < 2
       OR length(trim(coalesce(p->>'destinatario_nombre', ''))) < 2 THEN
        RAISE EXCEPTION 'Escribe quién envía y quién recibe' USING errcode = '22023';
    END IF;
    IF length(trim(coalesce(p->>'direccion_recogida', ''))) < 8 THEN
        RAISE EXCEPTION 'Indica el lugar exacto donde recogemos en Cali (dirección completa)' USING errcode = '22023';
    END IF;
    IF length(trim(coalesce(p->>'direccion_entrega', ''))) < 8 THEN
        RAISE EXCEPTION 'Indica la dirección exacta de entrega en Buenaventura (barrio, calle y número)' USING errcode = '22023';
    END IF;
    IF length(trim(coalesce(p->>'descripcion_paquete', ''))) < 8 THEN
        RAISE EXCEPTION 'Describe exactamente qué artículo vas a enviar' USING errcode = '22023';
    END IF;
    IF length(public.norm_tel(p->>'remitente_telefono')) < 10 OR length(public.norm_tel(p->>'destinatario_telefono')) < 10 THEN
        RAISE EXCEPTION 'Revisa los celulares' USING errcode = '22023';
    END IF;

    IF public.verificacion_aplica(p->>'remitente_telefono')
       AND NOT public.dispositivo_verificado(p->>'remitente_telefono', p->>'device_token') THEN
        v_estado := 'por_verificar';
    END IF;

    INSERT INTO public.cali_encomiendas (tipo_ruta, remitente_nombre, remitente_telefono, remitente_email,
        destinatario_nombre, destinatario_telefono, direccion_recogida, direccion_entrega,
        descripcion_paquete, declarado_valor, tarifa_envio, tamano, vehiculo, referencia_recogida, referencia_entrega, estado)
    VALUES ('traer_de_cali', trim(p->>'remitente_nombre'), p->>'remitente_telefono',
        nullif(trim(coalesce(p->>'remitente_email', '')), ''),
        trim(p->>'destinatario_nombre'), p->>'destinatario_telefono',
        trim(p->>'direccion_recogida'), trim(p->>'direccion_entrega'),
        trim(p->>'descripcion_paquete'),
        least(coalesce(nullif(p->>'declarado_valor', '')::numeric, 0), 5000000), v_tarifa, v_tamano, 'camioneta_platon',
        nullif(trim(coalesce(p->>'referencia_recogida', '')), ''), nullif(trim(coalesce(p->>'referencia_entrega', '')), ''), v_estado)
    RETURNING id, codigo_entrega INTO v_id, v_codigo;

    RETURN jsonb_build_object('id', v_id, 'codigo_entrega', v_codigo, 'tarifa', v_tarifa, 'tamano', v_tamano, 'estado', v_estado);
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_crear_encomienda(jsonb) TO anon, authenticated;
