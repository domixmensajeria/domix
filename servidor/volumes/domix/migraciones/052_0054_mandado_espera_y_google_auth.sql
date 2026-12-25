-- ==============================================================================
-- MIGRACIÓN 0054: FÓRMULA OFICIAL DE MANDADO (15 MIN BASE + ESPERA) + GOOGLE AUTH
--
-- 1. Integra la fórmula oficial de Mandado / Gestión:
--      Valor Mandado = Base ('15 min') + (Distancia Km × Tarifa Km)
--                    + (Min Extra de Espera × Tarifa por Espera)
--    donde Min Extra de Espera = GREATEST(0, wait_minutes - included_wait_minutes).
--    Valores por defecto: base $5.000 (incluye 15 min), km $1.200, espera $250/min.
-- 2. Actualiza branches.pricing_rules.perService.mandado, crear_solicitud y añade
--    calcular_tarifa_mandado + actualizar_espera_mandado.
-- 3. Añade soporte Google Auth (`google_sub`, `vincular_google_auth` y
--    `vincular_google_sesion`) compatible tanto con Supabase Cloud como con
--    Supabase self-hosted en Easypanel.
-- ==============================================================================

-- ---------- 1. Columnas de espera en service_requests ----------
ALTER TABLE public.service_requests
  ADD COLUMN IF NOT EXISTS wait_minutes integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS included_wait_minutes integer NOT NULL DEFAULT 15,
  ADD COLUMN IF NOT EXISTS extra_wait_minutes integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS wait_fee numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS wait_per_minute numeric NOT NULL DEFAULT 250;

-- ---------- 2. Semilla de regla `mandado` en branches.pricing_rules ----------
UPDATE public.branches
SET pricing_rules = jsonb_set(
  jsonb_set(
    coalesce(pricing_rules, '{}'::jsonb),
    '{perService}',
    coalesce(pricing_rules->'perService', '{}'::jsonb),
    true
  ),
  '{perService,mandado}',
  '{
    "baseFare": 5000,
    "baseKm": 0,
    "perKm": 1200,
    "minFare": 5000,
    "courierSharePct": 70,
    "includedWaitMinutes": 15,
    "waitPerMinute": 250
  }'::jsonb,
  true
)
WHERE coalesce(pricing_rules->'perService'->'mandado'->>'waitPerMinute', '') = '';

-- ---------- 3. RPC pública de cotización oficial de Mandado ----------
CREATE OR REPLACE FUNCTION public.calcular_tarifa_mandado(
  p_distance_km numeric,
  p_wait_minutes integer DEFAULT 0,
  p_base_fare numeric DEFAULT 5000,
  p_included_wait_minutes integer DEFAULT 15,
  p_per_km numeric DEFAULT 1200,
  p_wait_per_minute numeric DEFAULT 250
)
RETURNS jsonb
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
DECLARE
  v_dist numeric := greatest(0, coalesce(p_distance_km, 0));
  v_wait integer := greatest(0, coalesce(p_wait_minutes, 0));
  v_inc integer := greatest(0, coalesce(p_included_wait_minutes, 15));
  v_base numeric := greatest(0, coalesce(p_base_fare, 5000));
  v_km_rate numeric := greatest(0, coalesce(p_per_km, 1200));
  v_wait_rate numeric := greatest(0, coalesce(p_wait_per_minute, 250));
  v_extra integer := greatest(0, v_wait - v_inc);
  v_dist_fee numeric := round(v_dist * v_km_rate);
  v_wait_fee numeric := round(v_extra * v_wait_rate);
  v_total numeric := greatest(v_base, round((v_base + v_dist_fee + v_wait_fee) / 100.0) * 100);
BEGIN
  RETURN jsonb_build_object(
    'base_fare', v_base,
    'included_wait_minutes', v_inc,
    'distance_km', v_dist,
    'per_km', v_km_rate,
    'distance_fee', v_dist_fee,
    'wait_minutes', v_wait,
    'extra_wait_minutes', v_extra,
    'wait_per_minute', v_wait_rate,
    'wait_fee', v_wait_fee,
    'total', v_total
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.calcular_tarifa_mandado(numeric, integer, numeric, integer, numeric, numeric)
  TO anon, authenticated, service_role;

-- ---------- 4. Actualizar crear_solicitud para soportar mandado con espera ----------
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
  v_pay text := coalesce(nullif(p->>'payment_method', ''), 'cash');
  v_saldo numeric := 0;
  v_wait integer;
  v_inc_wait integer;
  v_wait_rate numeric;
  v_extra_wait integer;
  v_wait_fee numeric;
BEGIN
  r := jsonb_populate_record(null::public.service_requests, p);

  v_wait := greatest(0, coalesce(r.wait_minutes, 0));
  v_inc_wait := greatest(0, coalesce(r.included_wait_minutes, 15));
  v_wait_rate := greatest(0, coalesce(r.wait_per_minute, 250));
  v_extra_wait := CASE
    WHEN r.service_type IN ('mandado', 'tramite', 'tramites')
      THEN greatest(0, v_wait - v_inc_wait)
    ELSE 0
  END;
  v_wait_fee := round(v_extra_wait * v_wait_rate);

  IF r.service_type = 'taxi' THEN
    piso := 6900 + greatest(0, coalesce(r.distance_km, 0) - 2) * 1200;
  ELSIF r.service_type = 'placa_blanca' THEN
    piso := 40000;
  ELSIF r.service_type = 'intermunicipal_encomienda' THEN
    piso := 20000;
  ELSIF r.service_type IN ('mandado', 'tramite', 'tramites') THEN
    piso := 5000 + greatest(0, coalesce(r.distance_km, 0)) * 1200 + v_wait_fee;
  ELSE
    piso := 6000 + greatest(0, coalesce(r.distance_km, 0) - 2) * 1200;
  END IF;

  IF r.price IS NULL OR r.price < floor(piso * 0.90 / 100) * 100 OR r.price > 2000000 THEN
    RAISE EXCEPTION 'Precio no válido' USING errcode = '22023';
  END IF;

  v_tel := public.norm_tel(r.contact_phone);

  IF v_pay = 'wallet' THEN
    SELECT saldo INTO v_saldo FROM public.client_wallets WHERE phone10 = v_tel FOR UPDATE;
    IF coalesce(v_saldo, 0) < r.price THEN
      RAISE EXCEPTION 'Saldo insuficiente en tu billetera Domix ($%)', coalesce(v_saldo, 0) USING errcode = '22023';
    END IF;
    UPDATE public.client_wallets SET saldo = saldo - r.price, updated_at = now() WHERE phone10 = v_tel;
  END IF;

  UPDATE public.service_requests SET status = 'cancelled'
   WHERE status = 'pending_verification' AND created_at < now() - interval '30 minutes';

  IF public.verificacion_aplica(r.contact_phone) THEN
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
    branch_id, tip, status, is_demo,
    wait_minutes, included_wait_minutes, extra_wait_minutes, wait_fee, wait_per_minute
  ) VALUES (
    r.service_type, r.contact_name, r.contact_phone, r.cliente_email, r.description,
    coalesce(r.instrucciones_detalladas, r.description),
    coalesce(r.servicio_especial, 'ninguno'),
    r.pickup_address, r.dropoff_address,
    r.pickup_lat, r.pickup_lon, r.dropoff_lat, r.dropoff_lon,
    r.distance_km, r.price, r.price_breakdown, r.max_budget,
    CASE WHEN v_pay IN ('cash', 'transfer', 'wallet') THEN v_pay ELSE 'cash' END,
    coalesce(r.turbo, false), r.eta_minutes, coalesce(r.source, 'app'),
    r.branch_id, coalesce(r.tip, 0), v_status, coalesce(r.is_demo, false),
    v_wait, v_inc_wait, v_extra_wait, v_wait_fee, v_wait_rate
  ) RETURNING * INTO r;

  IF v_pay = 'wallet' THEN
    INSERT INTO public.wallet_cliente_movimientos (phone10, tipo, monto, motivo, referencia, service_id, leido)
    VALUES (v_tel, 'pago_servicio', -r.price, 'Pago servicio ' || r.service_type, r.tracking_code, r.id, true);
  END IF;

  RETURN r;
END;
$$;

-- ---------- 5. Cierre de minutos de espera reales al completar gestión ----------
CREATE OR REPLACE FUNCTION public.actualizar_espera_mandado(
  p_request_id uuid,
  p_wait_minutes integer
)
RETURNS public.service_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r public.service_requests;
  v_rol text := public.domix_rol();
  v_uid uuid := public.domix_uid();
  v_wait integer := greatest(0, coalesce(p_wait_minutes, 0));
  v_extra integer;
  v_old_wait_fee numeric;
  v_new_wait_fee numeric;
  v_new_price numeric;
BEGIN
  SELECT * INTO r FROM public.service_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pedido no encontrado' USING errcode = 'P0002';
  END IF;

  IF NOT (v_rol IN ('admin', 'coordinador', 'despachador') OR (v_rol = 'courier' AND r.courier_id = v_uid)) THEN
    RAISE EXCEPTION 'No autorizado' USING errcode = '42501';
  END IF;

  IF r.status IN ('delivered', 'cancelled') THEN
    RAISE EXCEPTION 'El pedido ya finalizó' USING errcode = '22023';
  END IF;

  v_extra := greatest(0, v_wait - coalesce(r.included_wait_minutes, 15));
  v_old_wait_fee := coalesce(r.wait_fee, 0);
  v_new_wait_fee := round(v_extra * coalesce(r.wait_per_minute, 250));
  v_new_price := greatest(5000, round((coalesce(r.price, 5000) - v_old_wait_fee + v_new_wait_fee) / 100.0) * 100);

  UPDATE public.service_requests
     SET wait_minutes = v_wait,
         extra_wait_minutes = v_extra,
         wait_fee = v_new_wait_fee,
         price = v_new_price,
         price_breakdown = coalesce(price_breakdown, '{}'::jsonb) || jsonb_build_object(
           'waitMinutes', v_wait,
           'includedWaitMinutes', coalesce(r.included_wait_minutes, 15),
           'extraWaitMinutes', v_extra,
           'waitFee', v_new_wait_fee
         )
   WHERE id = p_request_id
  RETURNING * INTO r;

  RETURN r;
END;
$$;

GRANT EXECUTE ON FUNCTION public.actualizar_espera_mandado(uuid, integer) TO anon, authenticated;

-- ---------- 6. Google Auth + Supabase Self-Hosted (Easypanel) ----------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS google_sub text;

CREATE UNIQUE INDEX IF NOT EXISTS profiles_google_sub_uidx
  ON public.profiles(google_sub) WHERE google_sub IS NOT NULL;

ALTER TABLE public.clientes
  ADD COLUMN IF NOT EXISTS google_sub text,
  ADD COLUMN IF NOT EXISTS avatar_url text;

CREATE UNIQUE INDEX IF NOT EXISTS clientes_google_sub_uidx
  ON public.clientes(google_sub) WHERE google_sub IS NOT NULL;

-- Puente para el Worker `api.domixmensajeria.com` (service_role tras validar Google ID token)
CREATE OR REPLACE FUNCTION public.vincular_google_auth(
  p_email text,
  p_nombre text,
  p_google_sub text,
  p_avatar_url text DEFAULT NULL,
  p_phone text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_email text := lower(trim(coalesce(p_email, '')));
  v_sub text := trim(coalesce(p_google_sub, ''));
  v_tel text := public.norm_tel(coalesce(p_phone, ''));
  v_prof public.profiles%rowtype;
  v_token text;
BEGIN
  IF v_email = '' OR v_sub = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'datos_google_incompletos');
  END IF;

  IF length(v_tel) = 10 THEN
    INSERT INTO public.clientes (phone10, nombre, email, google_sub, avatar_url)
    VALUES (v_tel, nullif(trim(p_nombre), ''), v_email, v_sub, nullif(trim(p_avatar_url), ''))
    ON CONFLICT (phone10) DO UPDATE
      SET nombre = coalesce(nullif(clientes.nombre, ''), excluded.nombre),
          email = excluded.email,
          google_sub = excluded.google_sub,
          avatar_url = coalesce(excluded.avatar_url, clientes.avatar_url);
  END IF;

  SELECT * INTO v_prof
  FROM public.profiles
  WHERE google_sub = v_sub
     OR (email IS NOT NULL AND lower(trim(email)) = v_email)
  ORDER BY (google_sub = v_sub) DESC, created_at ASC
  LIMIT 1;

  IF v_prof.id IS NOT NULL AND v_prof.is_active THEN
    UPDATE public.profiles
       SET google_sub = coalesce(google_sub, v_sub),
           email = coalesce(nullif(email, ''), v_email),
           email_confirmado = true,
           avatar_url = coalesce(nullif(p_avatar_url, ''), avatar_url),
           last_login_at = now()
     WHERE id = v_prof.id;

    v_token := encode(gen_random_bytes(32), 'hex');
    INSERT INTO public.sessions (token, profile_id, expires_at)
    VALUES (v_token, v_prof.id, now() + interval '30 days');

    RETURN jsonb_build_object(
      'ok', true,
      'linked', true,
      'token', v_token,
      'profile_id', v_prof.id,
      'role', v_prof.role,
      'nombre', trim(coalesce(v_prof.first_name, '') || ' ' || coalesce(v_prof.last_name, '')),
      'email', v_email,
      'google_sub', v_sub
    );
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'linked', false,
    'email', v_email,
    'nombre', trim(coalesce(p_nombre, '')),
    'google_sub', v_sub,
    'phone10', nullif(v_tel, '')
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.vincular_google_auth(text, text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.vincular_google_auth(text, text, text, text, text) TO service_role;

-- Puente directo para GoTrue / Supabase Auth (`supabase.auth.signInWithOAuth({ provider: 'google' })`)
CREATE OR REPLACE FUNCTION public.vincular_google_sesion(p_phone text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_claims jsonb := coalesce(auth.jwt(), '{}'::jsonb);
  v_email text := v_claims->>'email';
  v_sub text := coalesce(v_claims->>'sub', '');
  v_meta jsonb := coalesce(v_claims->'user_metadata', '{}'::jsonb);
  v_nombre text := coalesce(v_meta->>'full_name', v_meta->>'name', split_part(coalesce(v_email, ''), '@', 1));
  v_avatar text := v_meta->>'avatar_url';
BEGIN
  IF coalesce(v_email, '') = '' OR v_sub = '' THEN
    RAISE EXCEPTION 'Sesión OAuth de Google inválida' USING errcode = '42501';
  END IF;
  RETURN public.vincular_google_auth(v_email, v_nombre, v_sub, v_avatar, p_phone);
END;
$$;

GRANT EXECUTE ON FUNCTION public.vincular_google_sesion(text) TO authenticated;
