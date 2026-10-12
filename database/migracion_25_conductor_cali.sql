-- ==============================================================================
-- MIGRACIÓN 25: VISTA DEL CONDUCTOR PARA CALI (placa blanca y camioneta de platón)
--
-- El conductor ve sus salidas con los pasajeros de cada puesto, marca quién abordó,
-- arranca y cierra el viaje, y gestiona sus encomiendas Cali -> Buenaventura
-- (la entrega se cierra con el código que tiene quien recibe).
-- Todo por funciones: el conductor no escribe directo en las tablas.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.cali_es_conductor_o_admin(p_conductor uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
    SELECT public.domix_rol() = 'admin'
        OR (public.domix_rol() = 'courier' AND p_conductor IS NOT NULL AND p_conductor = public.domix_uid());
$$;
REVOKE EXECUTE ON FUNCTION public.cali_es_conductor_o_admin(uuid) FROM PUBLIC, anon, authenticated;

-- Panel del conductor: salidas recientes/próximas con pasajeros, y encomiendas asignadas
CREATE OR REPLACE FUNCTION public.cali_mis_salidas()
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid uuid := public.domix_uid();
BEGIN
    IF public.domix_rol() IS DISTINCT FROM 'courier' THEN
        RETURN jsonb_build_object('salidas', '[]'::jsonb, 'encomiendas', '[]'::jsonb, 'solo_intermunicipal', false);
    END IF;

    RETURN jsonb_build_object(
        'solo_intermunicipal', public.courier_solo_intermunicipal(v_uid),
        'salidas', coalesce((
            SELECT jsonb_agg(jsonb_build_object(
                'id', s.id, 'origen', s.origen, 'destino', s.destino, 'hora', s.hora_programada,
                'estado', s.estado, 'placa', s.placa, 'puestos_totales', s.puestos_totales,
                'minimo', s.minimo_pasajeros, 'precio', s.precio_por_puesto,
                'comision_playero', s.comision_playero, 'ganancia_por_pasajero', s.ganancia_conductor,
                'punto_encuentro', public.cali_punto_encuentro(s.origen),
                'pasajeros', coalesce((
                    SELECT jsonb_agg(jsonb_build_object(
                        'codigo', r.codigo, 'puesto', r.puesto_numero, 'nombre', r.pasajero_nombre,
                        'telefono', r.pasajero_telefono, 'equipaje', r.equipaje, 'estado', r.estado,
                        'metodo_pago', r.metodo_pago, 'abono_pagado', r.abono_pagado, 'saldo', r.saldo_pendiente
                    ) ORDER BY r.puesto_numero)
                    FROM public.cali_reservas r WHERE r.salida_id = s.id AND r.estado IN ('confirmada', 'abordado')
                ), '[]'::jsonb)
            ) ORDER BY s.hora_programada)
            FROM public.cali_salidas s
            WHERE s.conductor_id = v_uid
              AND s.estado NOT IN ('cancelada')
              AND s.hora_programada > now() - interval '18 hours'
        ), '[]'::jsonb),
        'encomiendas', coalesce((
            SELECT jsonb_agg(jsonb_build_object(
                'id', e.id, 'estado', e.estado, 'tamano', e.tamano, 'articulo', e.descripcion_paquete,
                'recogida', e.direccion_recogida, 'ref_recogida', e.referencia_recogida,
                'entrega', e.direccion_entrega, 'ref_entrega', e.referencia_entrega,
                'remitente', e.remitente_nombre, 'remitente_tel', e.remitente_telefono,
                'destinatario', e.destinatario_nombre, 'destinatario_tel', e.destinatario_telefono,
                'tarifa', e.tarifa_envio, 'declarado', e.declarado_valor
            ) ORDER BY e.created_at)
            FROM public.cali_encomiendas e
            WHERE e.conductor_id = v_uid AND e.estado NOT IN ('entregada', 'cancelada')
        ), '[]'::jsonb)
    );
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_mis_salidas() TO anon, authenticated;

-- Arrancar / cerrar el viaje
CREATE OR REPLACE FUNCTION public.cali_cambiar_estado_salida(p_id bigint, p_estado text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    s public.cali_salidas;
    v_pasajeros int;
BEGIN
    SELECT * INTO s FROM public.cali_salidas WHERE id = p_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Salida no encontrada'; END IF;
    IF NOT public.cali_es_conductor_o_admin(s.conductor_id) THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;

    IF p_estado = 'en_ruta' THEN
        SELECT count(*) INTO v_pasajeros FROM public.cali_reservas WHERE salida_id = p_id AND estado IN ('confirmada', 'abordado');
        IF v_pasajeros < 1 THEN RAISE EXCEPTION 'No hay pasajeros reservados en esta salida'; END IF;
        IF s.estado IN ('en_ruta', 'completada', 'cancelada') THEN RAISE EXCEPTION 'Esta salida ya no se puede iniciar'; END IF;
        UPDATE public.cali_salidas SET estado = 'en_ruta', salida_real_at = now() WHERE id = p_id;
    ELSIF p_estado = 'completada' THEN
        IF s.estado <> 'en_ruta' THEN RAISE EXCEPTION 'Primero inicia el viaje'; END IF;
        UPDATE public.cali_salidas SET estado = 'completada', llegada_real_at = now() WHERE id = p_id;
    ELSE
        RAISE EXCEPTION 'Estado no permitido';
    END IF;
    RETURN jsonb_build_object('ok', true, 'estado', p_estado);
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_cambiar_estado_salida(bigint, text) TO anon, authenticated;

-- Marcar que el pasajero abordó (con su código de ticket)
CREATE OR REPLACE FUNCTION public.cali_marcar_abordado(p_codigo text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    r public.cali_reservas;
    s public.cali_salidas;
BEGIN
    SELECT * INTO r FROM public.cali_reservas WHERE codigo = upper(trim(p_codigo)) FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'No encontramos ese ticket'; END IF;
    SELECT * INTO s FROM public.cali_salidas WHERE id = r.salida_id;
    IF NOT public.cali_es_conductor_o_admin(s.conductor_id) THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;
    IF r.estado NOT IN ('confirmada', 'abordado') THEN RAISE EXCEPTION 'Este ticket no está activo'; END IF;
    UPDATE public.cali_reservas SET estado = 'abordado', abordado_at = coalesce(abordado_at, now()) WHERE id = r.id;
    RETURN jsonb_build_object('ok', true, 'pasajero', r.pasajero_nombre, 'puesto', r.puesto_numero);
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_marcar_abordado(text) TO anon, authenticated;

-- Encomienda: recogida, en tránsito y entrega (la entrega exige el código de quien recibe)
CREATE OR REPLACE FUNCTION public.cali_encomienda_avanzar(p_id bigint, p_estado text, p_codigo text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    e public.cali_encomiendas;
BEGIN
    SELECT * INTO e FROM public.cali_encomiendas WHERE id = p_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Encomienda no encontrada'; END IF;
    IF NOT public.cali_es_conductor_o_admin(e.conductor_id) THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;

    IF p_estado IN ('recolectada', 'en_transito') THEN
        UPDATE public.cali_encomiendas SET estado = p_estado WHERE id = p_id;
    ELSIF p_estado = 'entregada' THEN
        IF lower(trim(coalesce(p_codigo, ''))) <> lower(e.codigo_entrega) THEN
            RAISE EXCEPTION 'El código de entrega no coincide' USING errcode = '22023';
        END IF;
        UPDATE public.cali_encomiendas SET estado = 'entregada' WHERE id = p_id;
    ELSE
        RAISE EXCEPTION 'Estado no permitido';
    END IF;
    RETURN jsonb_build_object('ok', true, 'estado', p_estado);
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_encomienda_avanzar(bigint, text, text) TO anon, authenticated;
