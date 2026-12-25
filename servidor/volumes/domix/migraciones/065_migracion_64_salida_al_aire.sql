-- Salida al aire: cierra huecos de seguridad y deja en la base los acuerdos del 20-dic-2026.

-- 1. Verificación real por WhatsApp/SMS. Nunca el código fijo de pruebas.
INSERT INTO public.app_config (key, value) VALUES ('verificacion_sms', 'on')
ON CONFLICT (key) DO UPDATE SET value = 'on';
DELETE FROM public.app_config WHERE key = 'verificacion_codigo_provisional';

-- 2. Reparto acordado: 60% repartidor en la ciudad, 90% placa blanca.
INSERT INTO public.comisiones_servicio (service_type, courier_pct, updated_at)
VALUES ('*', 60, now()), ('placa_blanca', 90, now())
ON CONFLICT (service_type) DO UPDATE SET courier_pct = excluded.courier_pct, updated_at = now();
DELETE FROM public.comisiones_servicio WHERE service_type = 'taxi';

-- 3. Entrar con Google: solo cuenta una sesión abierta de verdad con Google.
--    Antes bastaba registrarse con el correo de otra persona para recibir su sesión.
CREATE OR REPLACE FUNCTION public.vincular_google_sesion(p_phone text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  c jsonb := coalesce(auth.jwt(), '{}'::jsonb);
  v_email text := lower(trim(coalesce(c->>'email', '')));
  v_sub text := coalesce(c->>'sub', '');
  m jsonb := coalesce(c->'user_metadata', '{}'::jsonb);
  v_tel text := public.norm_tel(coalesce(p_phone, ''));
BEGIN
  IF v_email = '' OR v_sub = ''
     OR NOT coalesce(c->'app_metadata'->'providers' ? 'google', false)
     OR NOT EXISTS (SELECT 1 FROM jsonb_array_elements(
          CASE WHEN jsonb_typeof(c->'amr') = 'array' THEN c->'amr' ELSE '[]'::jsonb END) a
          WHERE a->>'method' = 'oauth') THEN
    RAISE EXCEPTION 'Sesión OAuth de Google inválida' USING errcode = '42501';
  END IF;
  -- Un celular que ya es de otra cuenta no se cambia de dueño desde aquí.
  IF EXISTS (SELECT 1 FROM public.clientes k WHERE k.phone10 = v_tel
              AND k.google_sub IS DISTINCT FROM v_sub
              AND (k.google_sub IS NOT NULL OR k.verificado_at IS NOT NULL)) THEN
    v_tel := NULL;
  END IF;
  RETURN public.vincular_google_auth(v_email,
    coalesce(m->>'full_name', m->>'name', split_part(v_email, '@', 1)), v_sub, m->>'avatar_url', v_tel);
END $$;
REVOKE ALL ON FUNCTION public.vincular_google_sesion(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.vincular_google_sesion(text) TO authenticated;
REVOKE ALL ON FUNCTION public.vincular_google_auth(text, text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.vincular_google_auth(text, text, text, text, text) TO service_role;

-- 4. Seguimiento: nunca la cédula; teléfono y ubicación solo durante el servicio; PIN solo si ya está confirmado.
DO $mig$
DECLARE d text; n text;
BEGIN
  d := pg_get_functiondef('public.track_service_request(text)'::regprocedure);
  n := replace(d, 'COALESCE(cp.document_id, ''Verificado'') AS courier_cedula', 'NULL::text AS courier_cedula');
  n := replace(n, 'p.phone_number AS courier_phone', 'CASE WHEN sr.status IN (''assigned'', ''picked_up'', ''in_progress'') THEN p.phone_number END AS courier_phone');
  n := replace(n, 'cp.last_lat AS courier_lat', 'CASE WHEN sr.status IN (''assigned'', ''picked_up'', ''in_progress'') THEN cp.last_lat END AS courier_lat');
  n := replace(n, 'cp.last_lon AS courier_lon', 'CASE WHEN sr.status IN (''assigned'', ''picked_up'', ''in_progress'') THEN cp.last_lon END AS courier_lon');
  n := replace(n, 'dp.pin AS delivery_pin', 'CASE WHEN sr.status IN (''requested'', ''assigned'', ''picked_up'', ''in_progress'') THEN dp.pin END AS delivery_pin');
  IF (length(n) - length(replace(n, 'CASE WHEN sr.status IN', ''))) / length('CASE WHEN sr.status IN') <> 4 OR n LIKE '%document_id%' THEN
    RAISE EXCEPTION 'track_service_request cambió: revisar la migración 64';
  END IF;
  EXECUTE n;
END $mig$;

-- 5. Puntos Domix: 1 punto por cada $2.000 en servicios entregados; cada punto vale $20 y vence a los 60 días.
ALTER TABLE public.puntos_domix_movimientos ADD COLUMN IF NOT EXISTS request_id uuid;
CREATE UNIQUE INDEX IF NOT EXISTS puntos_domix_pedido_uq ON public.puntos_domix_movimientos (request_id) WHERE request_id IS NOT NULL;
CREATE OR REPLACE FUNCTION public.sumar_puntos_domix() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_pts integer := floor(coalesce(NEW.price, 0) / 2000); v_tel text := public.norm_tel(NEW.contact_phone);
BEGIN
  IF v_pts > 0 AND length(v_tel) >= 10 AND NOT coalesce(NEW.is_demo, false) THEN
    INSERT INTO public.puntos_domix_movimientos (phone10, puntos, tipo, motivo, vence_en, request_id)
    VALUES (v_tel, v_pts, 'acumulacion', 'Servicio ' || NEW.tracking_code, now() + interval '60 days', NEW.id)
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_sumar_puntos ON public.service_requests;
CREATE TRIGGER trg_sumar_puntos AFTER UPDATE OF status ON public.service_requests
  FOR EACH ROW WHEN (NEW.status = 'delivered' AND OLD.status IS DISTINCT FROM 'delivered')
  EXECUTE FUNCTION public.sumar_puntos_domix();

CREATE OR REPLACE FUNCTION public.puntos_disponibles(p_tel text) RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT greatest(0, coalesce(sum(puntos), 0))::integer FROM public.puntos_domix_movimientos
   WHERE phone10 = p_tel AND (puntos < 0 OR vence_en > now());
$$;
REVOKE ALL ON FUNCTION public.puntos_disponibles(text) FROM PUBLIC, anon, authenticated;

-- El canje exige el celular verificado en ese equipo.
DROP FUNCTION IF EXISTS public.canjear_puntos_domix(text, integer);
CREATE OR REPLACE FUNCTION public.canjear_puntos_domix(p_phone text, p_puntos integer, p_device_token text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_tel text := public.norm_tel(p_phone); v_disp integer; v_valor numeric;
BEGIN
  IF NOT public.dispositivo_verificado(v_tel, p_device_token) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'verifica_tu_celular');
  END IF;
  IF coalesce(p_puntos, 0) < 50 THEN RETURN jsonb_build_object('ok', false, 'error', 'minimo_50_puntos'); END IF;
  PERFORM pg_advisory_xact_lock(hashtext('puntos:' || v_tel));
  v_disp := public.puntos_disponibles(v_tel);
  IF v_disp < p_puntos THEN
    RETURN jsonb_build_object('ok', false, 'error', 'puntos_insuficientes', 'disponible', v_disp);
  END IF;
  v_valor := p_puntos * 20;
  INSERT INTO public.puntos_domix_movimientos (phone10, puntos, tipo, motivo)
  VALUES (v_tel, -p_puntos, 'canje_wallet', 'Canje a Saldo Domix');
  INSERT INTO public.client_wallets (phone10, saldo, total_recargado, updated_at) VALUES (v_tel, v_valor, 0, now())
  ON CONFLICT (phone10) DO UPDATE SET saldo = public.client_wallets.saldo + v_valor, updated_at = now();
  INSERT INTO public.wallet_cliente_movimientos (phone10, tipo, monto, motivo, leido)
  VALUES (v_tel, 'abono_promo', v_valor, 'Canje Puntos Domix (' || p_puntos || ' pts)', true);
  RETURN jsonb_build_object('ok', true, 'canjeado_cop', v_valor, 'puntos_restantes', v_disp - p_puntos);
END $$;
GRANT EXECUTE ON FUNCTION public.canjear_puntos_domix(text, integer, text) TO anon, authenticated;

-- 6. Cédula y cumpleaños del cliente (opcionales, solo desde su celular verificado).
ALTER TABLE public.clientes ADD COLUMN IF NOT EXISTS documento text, ADD COLUMN IF NOT EXISTS fecha_nacimiento date;
CREATE OR REPLACE FUNCTION public.cliente_beneficios(p_phone text, p_device_token text, p_documento text DEFAULT NULL, p_nacimiento date DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_tel text := public.norm_tel(p_phone); k public.clientes; v_doc text := nullif(regexp_replace(coalesce(p_documento, ''), '[^0-9A-Za-z-]', '', 'g'), '');
BEGIN
  IF NOT public.dispositivo_verificado(v_tel, p_device_token) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'verifica_tu_celular');
  END IF;
  IF length(v_doc) > 20 OR p_nacimiento > current_date - interval '10 years' OR p_nacimiento < date '1910-01-01' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'datos_invalidos');
  END IF;
  INSERT INTO public.clientes (phone10, documento, fecha_nacimiento) VALUES (v_tel, v_doc, p_nacimiento)
  ON CONFLICT (phone10) DO UPDATE SET documento = coalesce(excluded.documento, clientes.documento),
                                      fecha_nacimiento = coalesce(excluded.fecha_nacimiento, clientes.fecha_nacimiento)
  RETURNING * INTO k;
  RETURN jsonb_build_object('ok', true, 'puntos', public.puntos_disponibles(v_tel),
                            'completo', k.documento IS NOT NULL AND k.fecha_nacimiento IS NOT NULL);
END $$;
GRANT EXECUTE ON FUNCTION public.cliente_beneficios(text, text, text, date) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
