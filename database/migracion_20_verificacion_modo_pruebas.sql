-- ==============================================================================
-- MIGRACIÓN 20: MODO "PRUEBAS" PARA LA VERIFICACIÓN POR SMS
--
-- app_config.verificacion_sms ahora admite tres valores:
--   'off'     -> nadie verifica (estado seguro mientras Twilio no esté aprobado)
--   'pruebas' -> solo verifican los celulares de app_config.verificacion_pruebas
--                (lista separada por comas, últimos 10 dígitos). Los demás clientes
--                siguen pidiendo sin verificar.
--   'on'      -> todos verifican
-- ==============================================================================

INSERT INTO public.app_config (key, value) VALUES ('verificacion_pruebas', '')
ON CONFLICT (key) DO NOTHING;

-- ¿Aplica la verificación a este celular?
CREATE OR REPLACE FUNCTION public.verificacion_aplica(p_phone text)
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_modo text;
    v_lista text;
BEGIN
    SELECT value INTO v_modo FROM public.app_config WHERE key = 'verificacion_sms';
    IF v_modo = 'on' THEN RETURN true; END IF;
    IF v_modo = 'pruebas' THEN
        SELECT value INTO v_lista FROM public.app_config WHERE key = 'verificacion_pruebas';
        RETURN public.norm_tel(p_phone) = ANY (
            string_to_array(regexp_replace(coalesce(v_lista, ''), '[^0-9,]', '', 'g'), ',')
        );
    END IF;
    RETURN false;
END;
$$;

-- crear_solicitud: usa verificacion_aplica() en vez de mirar solo el interruptor global
CREATE OR REPLACE FUNCTION public.crear_solicitud(p jsonb)
RETURNS public.service_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    r public.service_requests;
    piso numeric;
    v_tel text;
    v_tok text;
    v_ok boolean := false;
    v_status text := 'requested';
BEGIN
    r := jsonb_populate_record(null::public.service_requests, p);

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

    UPDATE public.service_requests SET status = 'cancelled'
     WHERE status = 'pending_verification' AND created_at < now() - interval '30 minutes';

    IF public.verificacion_aplica(r.contact_phone) THEN
        v_tel := public.norm_tel(r.contact_phone);
        v_tok := p->>'device_token';
        IF v_tok IS NOT NULL AND v_tok <> '' THEN
            UPDATE public.telefonos_verificados
               SET last_used_at = now(),
                   expires_at = greatest(expires_at, now() + interval '365 days')
             WHERE token_hash = public.sha256_hex(v_tok)
               AND phone10 = v_tel AND revoked_at IS NULL AND expires_at > now()
            RETURNING true INTO v_ok;
        END IF;
        IF NOT coalesce(v_ok, false) THEN
            v_status := 'pending_verification';
        END IF;
    END IF;

    INSERT INTO public.service_requests (
        service_type, contact_name, contact_phone, cliente_email, description,
        instrucciones_detalladas, servicio_especial, pickup_address, dropoff_address,
        pickup_lat, pickup_lon, dropoff_lat, dropoff_lon, distance_km, price,
        price_breakdown, max_budget, payment_method, turbo, eta_minutes, source,
        branch_id, tip, status, is_demo
    ) VALUES (
        r.service_type, r.contact_name, r.contact_phone, r.cliente_email, r.description,
        COALESCE(r.instrucciones_detalladas, r.description),
        COALESCE(r.servicio_especial, 'ninguno'),
        r.pickup_address, r.dropoff_address,
        r.pickup_lat, r.pickup_lon, r.dropoff_lat, r.dropoff_lon,
        r.distance_km, r.price, r.price_breakdown, r.max_budget,
        COALESCE(r.payment_method, 'cash'), COALESCE(r.turbo, false),
        r.eta_minutes, COALESCE(r.source, 'app'), r.branch_id,
        COALESCE(r.tip, 0), v_status, false
    )
    RETURNING * INTO r;

    RETURN r;
END;
$$;
GRANT EXECUTE ON FUNCTION public.crear_solicitud(jsonb) TO anon, authenticated;

-- mis_viajes: historial abierto si la verificación no aplica a ese celular
CREATE OR REPLACE FUNCTION public.mis_viajes(p_phone text, p_token text DEFAULT NULL)
RETURNS SETOF public.service_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_tel text := public.norm_tel(p_phone);
    v_ok boolean := false;
BEGIN
    IF length(v_tel) < 7 THEN RETURN; END IF;

    IF NOT public.verificacion_aplica(p_phone) THEN
        v_ok := true;
    ELSIF p_token IS NOT NULL AND p_token <> '' THEN
        UPDATE public.telefonos_verificados
           SET last_used_at = now(),
               expires_at = greatest(expires_at, now() + interval '365 days')
         WHERE token_hash = public.sha256_hex(p_token)
           AND phone10 = v_tel AND revoked_at IS NULL AND expires_at > now()
        RETURNING true INTO v_ok;
    END IF;

    IF NOT coalesce(v_ok, false) THEN RETURN; END IF;

    RETURN QUERY
        SELECT * FROM public.service_requests
         WHERE public.norm_tel(contact_phone) = v_tel
           AND status <> 'cancelled'
         ORDER BY created_at DESC
         LIMIT 60;
END;
$$;
GRANT EXECUTE ON FUNCTION public.mis_viajes(text, text) TO anon, authenticated;

-- estado_verificacion: por celular
CREATE OR REPLACE FUNCTION public.estado_verificacion(p_phone text, p_token text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_ok boolean := false;
BEGIN
    IF NOT public.verificacion_aplica(p_phone) THEN
        RETURN jsonb_build_object('activa', false, 'verificado', true);
    END IF;
    SELECT EXISTS (
        SELECT 1 FROM public.telefonos_verificados
         WHERE token_hash = public.sha256_hex(p_token)
           AND phone10 = public.norm_tel(p_phone)
           AND revoked_at IS NULL AND expires_at > now()
    ) INTO v_ok;
    RETURN jsonb_build_object('activa', true, 'verificado', v_ok);
END;
$$;
GRANT EXECUTE ON FUNCTION public.estado_verificacion(text, text) TO anon, authenticated;
