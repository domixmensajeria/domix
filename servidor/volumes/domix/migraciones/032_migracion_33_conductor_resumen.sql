-- 33. Resumen de ganancias y actividad del conductor (taxi, moto y placa blanca)
--
-- Una sola llamada alimenta la pantalla de Ganancias y el historial de Viajes a Cali:
--   · serie diaria del rango pedido (7 o 30 días)
--   · totales: ganado, viajes, promedio por viaje y propinas
--   · lo que viene de Viajes a Cali (viajes, pasajeros, ganado)
--   · últimos movimientos (pedidos entregados y viajes a Cali terminados)

CREATE OR REPLACE FUNCTION public.conductor_resumen(p_dias integer DEFAULT 7)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid uuid := public.domix_uid();
    v_dias integer := least(greatest(coalesce(p_dias, 7), 1), 90);
    v_desde timestamptz := date_trunc('day', now() AT TIME ZONE 'America/Bogota') AT TIME ZONE 'America/Bogota' - ((v_dias - 1) || ' days')::interval;
BEGIN
    IF public.domix_rol() IS DISTINCT FROM 'courier' THEN
        RETURN jsonb_build_object('ok', false);
    END IF;

    RETURN (
        WITH pedidos AS (
            SELECT sr.id::text AS ref, sr.delivered_at AS cuando, (coalesce(sr.price, 0) + coalesce(sr.tip, 0))::numeric AS monto,
                   coalesce(sr.tip, 0)::numeric AS propina, 'pedido'::text AS tipo, sr.service_type AS detalle,
                   sr.dropoff_address AS destino
              FROM public.service_requests sr
             WHERE sr.courier_id = v_uid AND sr.status = 'delivered' AND sr.delivered_at >= v_desde
        ), viajes AS (
            SELECT s.id::text AS ref, coalesce(s.llegada_real_at, s.hora_programada) AS cuando,
                   (s.ganancia_conductor * (SELECT count(*) FROM public.cali_reservas r WHERE r.salida_id = s.id AND r.estado = 'abordado'))::numeric AS monto,
                   0::numeric AS propina, 'cali'::text AS tipo, (s.origen || ' → ' || s.destino) AS detalle,
                   (SELECT count(*) FROM public.cali_reservas r WHERE r.salida_id = s.id AND r.estado = 'abordado')::text AS destino
              FROM public.cali_salidas s
             WHERE s.conductor_id = v_uid AND s.estado = 'completada' AND coalesce(s.llegada_real_at, s.hora_programada) >= v_desde
        ), todo AS (
            SELECT * FROM pedidos UNION ALL SELECT * FROM viajes
        ), dias AS (
            SELECT d::date AS fecha
              FROM generate_series((v_desde AT TIME ZONE 'America/Bogota')::date, (now() AT TIME ZONE 'America/Bogota')::date, interval '1 day') d
        )
        SELECT jsonb_build_object(
            'ok', true,
            'dias', coalesce((
                SELECT jsonb_agg(jsonb_build_object(
                    'fecha', d.fecha,
                    'ganado', coalesce((SELECT sum(t.monto) FROM todo t WHERE (t.cuando AT TIME ZONE 'America/Bogota')::date = d.fecha), 0),
                    'viajes', coalesce((SELECT count(*) FROM todo t WHERE (t.cuando AT TIME ZONE 'America/Bogota')::date = d.fecha), 0)
                ) ORDER BY d.fecha) FROM dias d
            ), '[]'::jsonb),
            'total', jsonb_build_object(
                'ganado', coalesce((SELECT sum(monto) FROM todo), 0),
                'viajes', (SELECT count(*) FROM todo),
                'propinas', coalesce((SELECT sum(propina) FROM todo), 0)
            ),
            'cali', jsonb_build_object(
                'viajes', (SELECT count(*) FROM viajes),
                'pasajeros', coalesce((SELECT sum(destino::int) FROM viajes), 0),
                'ganado', coalesce((SELECT sum(monto) FROM viajes), 0)
            ),
            'ciudad', jsonb_build_object(
                'pedidos', (SELECT count(*) FROM pedidos),
                'ganado', coalesce((SELECT sum(monto) FROM pedidos), 0)
            ),
            'recientes', coalesce((
                SELECT jsonb_agg(jsonb_build_object('tipo', x.tipo, 'detalle', x.detalle, 'destino', x.destino, 'monto', x.monto, 'cuando', x.cuando) ORDER BY x.cuando DESC)
                FROM (SELECT * FROM todo ORDER BY cuando DESC LIMIT 20) x
            ), '[]'::jsonb)
        )
    );
END;
$$;
GRANT EXECUTE ON FUNCTION public.conductor_resumen(integer) TO anon, authenticated;
