-- ==============================================================================
-- MIGRACIÓN 21: MODO 'provisional' (código fijo) MIENTRAS TWILIO APRUEBA EL PERFIL
--
-- app_config.verificacion_sms = 'provisional':
--   * Los pedidos de TODOS quedan 'pending_verification' hasta que el cliente
--     escribe el código provisional (app_config.verificacion_codigo_provisional,
--     por defecto 1234). No se envía ningún SMS.
--   * El dispositivo queda recordado igual que con un SMS real.
--   * El HISTORIAL no depende de esa verificación (sigue como antes): con un
--     código conocido por todos, exigirlo daría acceso a pedidos ajenos.
--
-- Cuando Twilio apruebe el perfil: update app_config set value='on' where key='verificacion_sms';
-- ==============================================================================

INSERT INTO public.app_config (key, value) VALUES ('verificacion_codigo_provisional', '1234')
ON CONFLICT (key) DO NOTHING;

-- Verificación REAL (SMS): 'on' para todos o 'pruebas' para la lista. Gobierna el historial.
CREATE OR REPLACE FUNCTION public.verificacion_real_aplica(p_phone text)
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

-- ¿Debe este celular verificar su PEDIDO? (incluye el modo provisional)
CREATE OR REPLACE FUNCTION public.verificacion_aplica(p_phone text)
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_modo text;
BEGIN
    SELECT value INTO v_modo FROM public.app_config WHERE key = 'verificacion_sms';
    IF v_modo = 'provisional' THEN RETURN true; END IF;
    RETURN public.verificacion_real_aplica(p_phone);
END;
$$;

-- Historial y banner de "verifica tu celular": solo con verificación REAL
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

    IF NOT public.verificacion_real_aplica(p_phone) THEN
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

CREATE OR REPLACE FUNCTION public.estado_verificacion(p_phone text, p_token text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_ok boolean := false;
BEGIN
    IF NOT public.verificacion_real_aplica(p_phone) THEN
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
