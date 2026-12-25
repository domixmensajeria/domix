-- Equipaje por artículo y nota del pasajero para Viajes a Cali. Aditiva: no cambia cali_reservar.
BEGIN;
ALTER TABLE public.cali_reservas
    ADD COLUMN IF NOT EXISTS equipaje_detalle jsonb NOT NULL DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS nota text;

CREATE OR REPLACE FUNCTION public.cali_guardar_equipaje(p_codigo text, p_telefono text, p_detalle jsonb, p_nota text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_det jsonb;
BEGIN
    -- Solo artículos conocidos y cantidades de 1 a 5.
    SELECT coalesce(jsonb_object_agg(key, least(value::text::int, 5)), '{}'::jsonb) INTO v_det
      FROM jsonb_each(coalesce(p_detalle, '{}'::jsonb))
     WHERE key IN ('mochila', 'mano', 'maleta', 'caja', 'mascota')
       AND jsonb_typeof(value) = 'number' AND value::text ~ '^[1-9][0-9]?$';
    UPDATE public.cali_reservas
       SET equipaje_detalle = v_det, nota = nullif(left(trim(coalesce(p_nota, '')), 140), '')
     WHERE codigo = upper(trim(p_codigo))
       AND public.norm_tel(pasajero_telefono) = public.norm_tel(p_telefono)
       AND estado IN ('por_verificar', 'confirmada');
    RETURN jsonb_build_object('ok', FOUND);
END $$;

-- El conductor de la salida (o un administrador) ve el equipaje de cada pasajero.
CREATE OR REPLACE FUNCTION public.cali_equipajes_salida(p_salida bigint)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT coalesce(jsonb_object_agg(r.codigo, jsonb_build_object('detalle', r.equipaje_detalle, 'nota', r.nota)), '{}'::jsonb)
      FROM public.cali_reservas r JOIN public.cali_salidas s ON s.id = r.salida_id
     WHERE s.id = p_salida AND public.cali_es_conductor_o_admin(s.conductor_id)
       AND r.estado IN ('confirmada', 'abordado');
$$;

REVOKE ALL ON FUNCTION public.cali_guardar_equipaje(text, text, jsonb, text), public.cali_equipajes_salida(bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cali_guardar_equipaje(text, text, jsonb, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cali_equipajes_salida(bigint) TO anon, authenticated;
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
        'equipaje_detalle', r.equipaje_detalle,
        'nota', r.nota,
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
COMMIT;
