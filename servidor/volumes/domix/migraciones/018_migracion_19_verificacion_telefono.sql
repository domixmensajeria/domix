-- ==============================================================================
-- MIGRACIÓN 19: VERIFICACIÓN POR SMS, DISPOSITIVOS RECORDADOS, HISTORIAL POR
--               CELULAR Y RECIBO DE VIAJE AUTOMÁTICO (correo / SMS)
--
-- Flujo:
--  1. El cliente llega siempre al final del pedido. Si la verificación está
--     activa y su dispositivo no está reconocido, el pedido se guarda como
--     'pending_verification' (los repartidores NO lo ven: las políticas solo
--     exponen status = 'requested').
--  2. Con el código SMS (Twilio Verify, vía Edge Function) el pedido pasa a
--     'requested' y el dispositivo queda recordado 365 días (se renueva con el uso).
--  3. Desde otro dispositivo, al verificar el mismo celular, se recupera todo
--     el historial: el historial pertenece al celular, no al aparato.
--  4. Al marcarse 'delivered' un disparador avisa a la Edge Function
--     'notificar-viaje', que envía el recibo por correo (o SMS si no hay correo).
--
-- La verificación arranca APAGADA (app_config.verificacion_sms = 'off') para no
-- frenar pedidos hasta que Twilio esté configurado. Para activarla:
--   update public.app_config set value = 'on' where key = 'verificacion_sms';
-- ==============================================================================

-- ---------- Configuración interna (sin políticas: solo funciones definer) ----
CREATE TABLE IF NOT EXISTS public.app_config (
    key   text PRIMARY KEY,
    value text NOT NULL
);
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;

INSERT INTO public.app_config (key, value) VALUES
    ('verificacion_sms', 'off'),
    ('webhook_secret', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
ON CONFLICT (key) DO NOTHING;

-- ---------- Dispositivos verificados ----------------------------------------
CREATE TABLE IF NOT EXISTS public.telefonos_verificados (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    phone10      text NOT NULL,
    token_hash   text NOT NULL UNIQUE,
    dispositivo  text,
    created_at   timestamptz NOT NULL DEFAULT now(),
    last_used_at timestamptz NOT NULL DEFAULT now(),
    expires_at   timestamptz NOT NULL DEFAULT now() + interval '365 days',
    revoked_at   timestamptz
);
CREATE INDEX IF NOT EXISTS telefonos_verificados_phone_idx ON public.telefonos_verificados (phone10);
ALTER TABLE public.telefonos_verificados ENABLE ROW LEVEL SECURITY;

-- Registro de envíos de código (límite anti-abuso por celular)
CREATE TABLE IF NOT EXISTS public.verificacion_envios (
    id         bigserial PRIMARY KEY,
    phone10    text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS verificacion_envios_idx ON public.verificacion_envios (phone10, created_at DESC);
ALTER TABLE public.verificacion_envios ENABLE ROW LEVEL SECURITY;

-- ---------- Estado nuevo y marca de recibo enviado --------------------------
ALTER TABLE public.service_requests DROP CONSTRAINT IF EXISTS service_requests_status_check;
ALTER TABLE public.service_requests ADD CONSTRAINT service_requests_status_check
    CHECK (status = ANY (ARRAY['pending_verification','requested','assigned','picked_up','in_progress','delivered','cancelled']));

ALTER TABLE public.service_requests ADD COLUMN IF NOT EXISTS trip_notificado_at timestamptz;

-- ---------- Utilidades -------------------------------------------------------
-- Últimos 10 dígitos: "+57 315 792 4906" y "3157924906" son el mismo celular.
CREATE OR REPLACE FUNCTION public.norm_tel(t text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
    SELECT right(regexp_replace(coalesce(t, ''), '\D', '', 'g'), 10);
$$;

CREATE OR REPLACE FUNCTION public.sha256_hex(t text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
    SELECT encode(sha256(convert_to(coalesce(t, ''), 'utf8')), 'hex');
$$;

-- ---------- crear_solicitud: guarda como pendiente si hace falta verificar ---
CREATE OR REPLACE FUNCTION public.crear_solicitud(p jsonb)
RETURNS public.service_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    r public.service_requests;
    piso numeric;
    v_modo text;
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

    -- Pedidos sin verificar que llevan más de 30 min caducan solos
    UPDATE public.service_requests SET status = 'cancelled'
     WHERE status = 'pending_verification' AND created_at < now() - interval '30 minutes';

    SELECT value INTO v_modo FROM public.app_config WHERE key = 'verificacion_sms';
    IF coalesce(v_modo, 'off') = 'on' THEN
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

-- ---------- Historial: por celular verificado (o abierto si está apagada) ----
CREATE OR REPLACE FUNCTION public.mis_viajes(p_phone text, p_token text DEFAULT NULL)
RETURNS SETOF public.service_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_modo text;
    v_tel text := public.norm_tel(p_phone);
    v_ok boolean := false;
BEGIN
    IF length(v_tel) < 7 THEN RETURN; END IF;

    SELECT value INTO v_modo FROM public.app_config WHERE key = 'verificacion_sms';
    IF coalesce(v_modo, 'off') <> 'on' THEN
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

-- OJO: cuando la app de cliente nueva ya esté desplegada, correr aparte
--   database/migracion_19b_cerrar_mis_pedidos.sql
-- (la versión anterior dejaba ver el historial con solo conocer el celular).

-- ¿Está activa la verificación y este dispositivo ya es de confianza?
CREATE OR REPLACE FUNCTION public.estado_verificacion(p_phone text, p_token text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_modo text;
    v_ok boolean := false;
BEGIN
    SELECT value INTO v_modo FROM public.app_config WHERE key = 'verificacion_sms';
    IF coalesce(v_modo, 'off') <> 'on' THEN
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

-- Cerrar la sesión de ESTE dispositivo (el historial sigue ligado al celular)
CREATE OR REPLACE FUNCTION public.revocar_dispositivo(p_token text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
    UPDATE public.telefonos_verificados SET revoked_at = now()
     WHERE token_hash = public.sha256_hex(p_token) AND revoked_at IS NULL;
$$;
GRANT EXECUTE ON FUNCTION public.revocar_dispositivo(text) TO anon, authenticated;

-- ---------- Recibo automático al entregar -----------------------------------
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

CREATE OR REPLACE FUNCTION public.notificar_viaje_entregado()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_secret text;
BEGIN
    SELECT value INTO v_secret FROM public.app_config WHERE key = 'webhook_secret';
    IF v_secret IS NOT NULL THEN
        PERFORM net.http_post(
            url := 'https://pwgofasontumxgzahuph.supabase.co/functions/v1/notificar-viaje',
            headers := jsonb_build_object('Content-Type', 'application/json', 'x-domix-secret', v_secret),
            body := jsonb_build_object('request_id', NEW.id),
            timeout_milliseconds := 5000
        );
    END IF;
    RETURN NEW;
EXCEPTION WHEN OTHERS THEN
    -- Un fallo de notificación jamás debe impedir cerrar la entrega
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notificar_viaje_entregado ON public.service_requests;
CREATE TRIGGER trg_notificar_viaje_entregado
    AFTER UPDATE OF status ON public.service_requests
    FOR EACH ROW
    WHEN (NEW.status = 'delivered' AND OLD.status IS DISTINCT FROM 'delivered')
    EXECUTE FUNCTION public.notificar_viaje_entregado();
