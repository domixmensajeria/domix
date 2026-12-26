-- Auditoría del 25 de diciembre: cierra consultas que respondían de más con solo saber un celular o un código.
BEGIN;

-- El PIN de entrega solo lo ve quien pidió, en su dispositivo confirmado. Antes bastaba el código del pedido,
-- que el repartidor también conoce.
DO $m$
DECLARE d text; n text;
BEGIN
    d := pg_get_functiondef('public.track_service_request(text)'::regprocedure);
    n := replace(d, 'track_service_request(p_tracking_code text)', 'track_service_request(p_tracking_code text, p_token text DEFAULT NULL::text)');
    n := replace(n, 'WHEN sr.status IN (''requested'', ''assigned'', ''picked_up'', ''in_progress'') THEN dp.pin END',
                    'WHEN sr.status IN (''requested'', ''assigned'', ''picked_up'', ''in_progress'') AND (NOT public.verificacion_real_aplica(sr.contact_phone) OR public.dispositivo_verificado(sr.contact_phone, p_token)) THEN dp.pin END');
    n := replace(n, 'sr.instrucciones_detalladas,', 'CASE WHEN NOT public.verificacion_real_aplica(sr.contact_phone) OR public.dispositivo_verificado(sr.contact_phone, p_token) THEN sr.instrucciones_detalladas END AS instrucciones_detalladas,');
    n := regexp_replace(n, 'STABLE SECURITY DEFINER', 'SECURITY DEFINER SET search_path TO ''public''');
    IF n NOT LIKE '%p_token text%' OR n NOT LIKE '%dispositivo_verificado(sr.contact_phone, p_token)) THEN dp.pin%' OR n NOT LIKE '%search_path%' THEN RAISE EXCEPTION 'track_service_request sin cambio'; END IF;
    DROP FUNCTION public.track_service_request(text);
    EXECUTE n;
END $m$;
GRANT EXECUTE ON FUNCTION public.track_service_request(text, text) TO anon, authenticated, service_role;

-- El saldo y sus movimientos exigen el dispositivo confirmado, no solo el número.
DO $m$
DECLARE d text; n text;
BEGIN
    d := pg_get_functiondef('public.cliente_wallet_estado(text)'::regprocedure);
    n := replace(d, 'cliente_wallet_estado(p_phone text)', 'cliente_wallet_estado(p_phone text, p_token text DEFAULT NULL::text)');
    n := replace(n, 'IF length(v_tel) < 10 THEN', 'IF length(v_tel) < 10 OR (public.verificacion_real_aplica(p_phone) AND NOT public.dispositivo_verificado(p_phone, p_token)) THEN');
    n := replace(n, 'STABLE SECURITY DEFINER', 'SECURITY DEFINER');
    IF n NOT LIKE '%p_token text%' OR n NOT LIKE '%dispositivo_verificado(p_phone, p_token)) THEN%' THEN RAISE EXCEPTION 'cliente_wallet_estado sin cambio'; END IF;
    DROP FUNCTION public.cliente_wallet_estado(text);
    EXECUTE n;
END $m$;
GRANT EXECUTE ON FUNCTION public.cliente_wallet_estado(text, text) TO anon, authenticated, service_role;

-- Los bonos de un conductor los ve y los marca solo él (o el administrador).
CREATE OR REPLACE FUNCTION public.courier_bonos_no_leidos(p_courier_id uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'monto', a.monto, 'motivo', a.motivo, 'created_at', a.created_at) ORDER BY a.created_at DESC), '[]'::jsonb)
      FROM public.ajustes_saldo a
     WHERE a.courier_id = p_courier_id AND a.monto > 0 AND a.leido = false AND (p_courier_id = public.domix_uid() OR public.domix_rol() = 'admin');
$$;
CREATE OR REPLACE FUNCTION public.courier_marcar_bonos_leidos(p_courier_id uuid) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
    UPDATE public.ajustes_saldo SET leido = true WHERE courier_id = p_courier_id AND leido = false AND p_courier_id = public.domix_uid();
$$;

-- No la usa ninguna app y entregaba las recogidas de un negocio con solo su teléfono.
REVOKE ALL ON FUNCTION public.mis_entregas_masivas(text) FROM PUBLIC, anon, authenticated;

ALTER FUNCTION public.norm_tel(text) SET search_path = public;
ALTER FUNCTION public.cali_punto_encuentro(text) SET search_path = public;
ALTER FUNCTION public.cali_nuevo_codigo() SET search_path = public, extensions;
COMMIT;
NOTIFY pgrst, 'reload schema';
