-- ==============================================================================
-- MIGRACIÓN 53: CONEXIÓN COMPLETA DEL PLAN PILOTO TAXIS (BOLSA DE VIAJES)
--
-- Cuando `taxi_piloto_activo = 'on'` y un conductor de taxi recarga al menos
-- `taxi_piloto_monto` (ej: $20.000), recibe automáticamente `taxi_piloto_viajes`
-- viajes disponibles (`courier_profiles.viajes_piloto_restantes`), y cada viaje
-- recogido descuenta 1 viaje de su bolsa en vez de cobrar comisión sobre el saldo.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.wompi_acreditar(
    p_reference text,
    p_tx text,
    p_centavos bigint,
    p_aprobada boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    r public.recargas_wompi;
    v_es_taxi boolean := false;
    v_piloto_on boolean := false;
    v_piloto_monto numeric := 20000;
    v_piloto_viajes integer := 150;
BEGIN
    SELECT * INTO r FROM public.recargas_wompi WHERE reference = p_reference FOR UPDATE;
    IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'referencia_desconocida'); END IF;
    IF r.estado <> 'pendiente' THEN RETURN jsonb_build_object('ok', true, 'omitido', 'ya_resuelta'); END IF;
    IF NOT p_aprobada THEN
        UPDATE public.recargas_wompi SET estado = 'rechazada', wompi_tx = p_tx, resuelta_at = now() WHERE id = r.id;
        RETURN jsonb_build_object('ok', true, 'estado', 'rechazada');
    END IF;
    IF p_centavos <> (r.monto * 100)::bigint THEN
        RETURN jsonb_build_object('ok', false, 'error', 'monto_no_coincide');
    END IF;

    UPDATE public.recargas_wompi SET estado = 'aprobada', wompi_tx = p_tx, resuelta_at = now() WHERE id = r.id;
    INSERT INTO public.wallet_movimientos (courier_id, tipo, monto, referencia)
    VALUES (r.courier_id, 'recarga', r.monto, 'Recarga Wompi ' || p_tx);

    -- Verificar si aplica el Plan Piloto Taxis (bolsa de 100-200 viajes)
    v_piloto_on := coalesce((SELECT value FROM public.app_config WHERE key = 'taxi_piloto_activo'), 'off') = 'on';
    v_piloto_monto := coalesce((SELECT nullif(value, '')::numeric FROM public.app_config WHERE key = 'taxi_piloto_monto'), 20000);
    v_piloto_viajes := coalesce((SELECT nullif(value, '')::integer FROM public.app_config WHERE key = 'taxi_piloto_viajes'), 150);

    SELECT EXISTS (
        SELECT 1 FROM public.vehicles v
        WHERE v.courier_id = r.courier_id AND v.is_active = true AND v.vehicle_type = 'taxi'
    ) INTO v_es_taxi;

    IF v_piloto_on AND v_es_taxi AND r.monto >= v_piloto_monto THEN
        UPDATE public.courier_profiles
           SET viajes_piloto_restantes = coalesce(viajes_piloto_restantes, 0) + v_piloto_viajes
         WHERE id = r.courier_id;
    END IF;

    RETURN jsonb_build_object('ok', true, 'estado', 'aprobada');
END;
$$;
REVOKE EXECUTE ON FUNCTION public.wompi_acreditar(text, text, bigint, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.wompi_acreditar(text, text, bigint, boolean) TO service_role;

-- También acreditar bolsa piloto en recargas manuales aprobadas desde admin
CREATE OR REPLACE FUNCTION public.resolver_recarga(p_id uuid, p_aprobar boolean, p_nota text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    r public.recargas_wallet;
    v_es_taxi boolean := false;
    v_piloto_on boolean := false;
    v_piloto_monto numeric := 20000;
    v_piloto_viajes integer := 150;
BEGIN
    IF public.domix_rol() IS DISTINCT FROM 'admin' THEN RAISE EXCEPTION 'no autorizado' USING errcode = '42501'; END IF;
    SELECT * INTO r FROM public.recargas_wallet WHERE id = p_id FOR UPDATE;
    IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'no_existe'); END IF;
    IF r.estado <> 'pendiente' THEN RETURN jsonb_build_object('ok', false, 'error', 'ya_resuelta'); END IF;
    UPDATE public.recargas_wallet
       SET estado = CASE WHEN p_aprobar THEN 'aprobada' ELSE 'rechazada' END,
           nota = nullif(btrim(coalesce(p_nota, '')), ''), resuelto_por = public.domix_uid(), resuelto_at = now()
     WHERE id = p_id;
    IF p_aprobar THEN
        INSERT INTO public.wallet_movimientos (courier_id, tipo, monto, referencia, creado_por)
        VALUES (r.courier_id, 'recarga', r.monto, 'Recarga ' || r.referencia, public.domix_uid());

        v_piloto_on := coalesce((SELECT value FROM public.app_config WHERE key = 'taxi_piloto_activo'), 'off') = 'on';
        v_piloto_monto := coalesce((SELECT nullif(value, '')::numeric FROM public.app_config WHERE key = 'taxi_piloto_monto'), 20000);
        v_piloto_viajes := coalesce((SELECT nullif(value, '')::integer FROM public.app_config WHERE key = 'taxi_piloto_viajes'), 150);
        SELECT EXISTS (
            SELECT 1 FROM public.vehicles v
            WHERE v.courier_id = r.courier_id AND v.is_active = true AND v.vehicle_type = 'taxi'
        ) INTO v_es_taxi;
        IF v_piloto_on AND v_es_taxi AND r.monto >= v_piloto_monto THEN
            UPDATE public.courier_profiles
               SET viajes_piloto_restantes = coalesce(viajes_piloto_restantes, 0) + v_piloto_viajes
             WHERE id = r.courier_id;
        END IF;
    END IF;
    RETURN jsonb_build_object('ok', true);
END;
$$;
GRANT EXECUTE ON FUNCTION public.resolver_recarga(uuid, boolean, text) TO anon, authenticated;

-- Si tiene bolsa piloto de taxi, descontar 1 viaje de la bolsa en vez de descontar efectivo del saldo
CREATE OR REPLACE FUNCTION public.wallet_cobrar_comision()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_com numeric;
    v_bolsa integer := 0;
BEGIN
    IF NEW.courier_id IS NULL THEN RETURN NEW; END IF;

    IF NEW.status = 'picked_up' AND OLD.status IS DISTINCT FROM 'picked_up' THEN
        IF NEW.service_type = 'taxi' THEN
            SELECT coalesce(viajes_piloto_restantes, 0) INTO v_bolsa
              FROM public.courier_profiles WHERE id = NEW.courier_id FOR UPDATE;
            IF coalesce(v_bolsa, 0) > 0 THEN
                UPDATE public.courier_profiles
                   SET viajes_piloto_restantes = viajes_piloto_restantes - 1
                 WHERE id = NEW.courier_id;
                RETURN NEW;
            END IF;
        END IF;

        IF public.wallet_aplica(NEW.service_type) THEN
            v_com := round(coalesce(NEW.price, 0) * (100 - public.pct_conductor(NEW.service_type)) / 100);
            IF v_com > 0 THEN
                INSERT INTO public.wallet_movimientos (courier_id, tipo, monto, service_id, referencia)
                VALUES (NEW.courier_id, 'comision', -v_com, NEW.id, 'Comisión ' || NEW.service_type)
                ON CONFLICT DO NOTHING;
            END IF;
        END IF;
    ELSIF NEW.status = 'cancelled' AND OLD.status IS DISTINCT FROM 'cancelled' THEN
        INSERT INTO public.wallet_movimientos (courier_id, tipo, monto, service_id, referencia)
        SELECT m.courier_id, 'reverso', -m.monto, m.service_id, 'Reverso por cancelación'
          FROM public.wallet_movimientos m
         WHERE m.service_id = NEW.id AND m.tipo = 'comision'
        ON CONFLICT DO NOTHING;
    END IF;
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.wallet_exigir_saldo()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_bolsa integer := 0;
BEGIN
    IF NEW.courier_id IS NOT NULL AND OLD.courier_id IS NULL AND public.wallet_aplica(NEW.service_type) THEN
        IF NEW.service_type = 'taxi' THEN
            SELECT coalesce(viajes_piloto_restantes, 0) INTO v_bolsa
              FROM public.courier_profiles WHERE id = NEW.courier_id;
            IF coalesce(v_bolsa, 0) > 0 THEN
                RETURN NEW;
            END IF;
        END IF;
        IF public.wallet_saldo_impl(NEW.courier_id) < coalesce(nullif(public.wallet_cfg('wallet_minimo'), '')::numeric, 0) THEN
            RAISE EXCEPTION 'saldo_insuficiente' USING errcode = 'P0001';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.wallet_estado(p_courier_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_saldo numeric;
    v_min numeric;
    v_com numeric;
    v_bolsa integer := 0;
    v_piloto_on boolean := false;
    v_piloto_monto numeric := 20000;
    v_piloto_viajes integer := 150;
BEGIN
    IF NOT (public.domix_rol() = 'admin' OR (public.domix_rol() = 'courier' AND public.domix_uid() = p_courier_id)) THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;
    v_saldo := public.wallet_saldo_impl(p_courier_id);
    v_min := coalesce(nullif(public.wallet_cfg('wallet_minimo'), '')::numeric, 0);
    v_com := greatest(v_min, 1);
    SELECT coalesce(viajes_piloto_restantes, 0) INTO v_bolsa FROM public.courier_profiles WHERE id = p_courier_id;
    v_piloto_on := coalesce((SELECT value FROM public.app_config WHERE key = 'taxi_piloto_activo'), 'off') = 'on';
    v_piloto_monto := coalesce((SELECT nullif(value, '')::numeric FROM public.app_config WHERE key = 'taxi_piloto_monto'), 20000);
    v_piloto_viajes := coalesce((SELECT nullif(value, '')::integer FROM public.app_config WHERE key = 'taxi_piloto_viajes'), 150);

    RETURN jsonb_build_object(
        'activo', coalesce(public.wallet_cfg('wallet_modo'), 'off') = 'on',
        'tipos', string_to_array(replace(coalesce(public.wallet_cfg('wallet_tipos'), ''), ' ', ''), ','),
        'saldo', v_saldo,
        'minimo', v_min,
        'carreras', floor(v_saldo / v_com),
        'puede_recibir', (v_saldo >= v_min) OR (coalesce(v_bolsa, 0) > 0),
        'viajes_piloto_restantes', coalesce(v_bolsa, 0),
        'piloto_activo', v_piloto_on,
        'piloto_monto', v_piloto_monto,
        'piloto_viajes', v_piloto_viajes,
        'pendientes', (SELECT coalesce(sum(monto), 0) FROM public.recargas_wallet WHERE courier_id = p_courier_id AND estado = 'pendiente'),
        'movimientos', (SELECT coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) FROM (
            SELECT tipo, monto, referencia, created_at FROM public.wallet_movimientos
             WHERE courier_id = p_courier_id ORDER BY created_at DESC LIMIT 30) x)
    );
END;
$$;
GRANT EXECUTE ON FUNCTION public.wallet_estado(uuid) TO anon, authenticated;
