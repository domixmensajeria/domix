-- ==============================================================================
-- MIGRACIÓN 18: EXPANDIR CREAR_SOLICITUD CON SERVICIO ESPECIAL,
-- INSTRUCCIONES DETALLADAS Y EMAIL DE NOTIFICACIÓN
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.crear_solicitud(p jsonb)
RETURNS public.service_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    r public.service_requests;
    piso numeric;
BEGIN
    r := jsonb_populate_record(null::public.service_requests, p);

    -- Base mínima según tipo de servicio
    IF r.service_type = 'taxi' THEN
        piso := 6900 + greatest(0, coalesce(r.distance_km, 0) - 2) * 1200;
    ELSIF r.service_type = 'placa_blanca' THEN
        piso := 40000;
    ELSIF r.service_type = 'intermunicipal_encomienda' THEN
        piso := 20000;
    ELSE
        piso := 6000 + greatest(0, coalesce(r.distance_km, 0) - 2) * 1200;
    END IF;

    IF r.price IS NULL OR r.price < floor(piso * 0.90 / 100) * 100 OR r.price > 2000000 THEN
        RAISE EXCEPTION 'Precio no válido' USING errcode = '22023';
    END IF;

    INSERT INTO public.service_requests (
        service_type,
        contact_name,
        contact_phone,
        cliente_email,
        description,
        instrucciones_detalladas,
        servicio_especial,
        pickup_address,
        dropoff_address,
        pickup_lat,
        pickup_lon,
        dropoff_lat,
        dropoff_lon,
        distance_km,
        price,
        price_breakdown,
        max_budget,
        payment_method,
        turbo,
        eta_minutes,
        source,
        branch_id,
        tip,
        status,
        is_demo
    ) VALUES (
        r.service_type,
        r.contact_name,
        r.contact_phone,
        r.cliente_email,
        r.description,
        COALESCE(r.instrucciones_detalladas, r.description),
        COALESCE(r.servicio_especial, 'ninguno'),
        r.pickup_address,
        r.dropoff_address,
        r.pickup_lat,
        r.pickup_lon,
        r.dropoff_lat,
        r.dropoff_lon,
        r.distance_km,
        r.price,
        r.price_breakdown,
        r.max_budget,
        COALESCE(r.payment_method, 'cash'),
        COALESCE(r.turbo, false),
        r.eta_minutes,
        COALESCE(r.source, 'app'),
        r.branch_id,
        COALESCE(r.tip, 0),
        'requested',
        false
    )
    RETURNING * INTO r;

    RETURN r;
END;
$$;

GRANT EXECUTE ON FUNCTION public.crear_solicitud(jsonb) TO anon, authenticated;
