-- ==============================================================================
-- MIGRACIÓN 39: WALLET PREPAGO DE CONDUCTORES (taxi / placa blanca)
--
-- Libro contable (solo se agregan filas), comisión automática al pasar a
-- "picked_up", recargas con aprobación del admin y bloqueo al aceptar cuando el
-- saldo no alcanza. Todo APAGADO por defecto: app_config.wallet_modo = 'off'.
--
-- Encender:  update app_config set value='on' where key='wallet_modo';
-- Comisión:  se calcula con pct_conductor(tipo) (migración 36). Para 12 %:
--            select set_comision('taxi', 88);  select set_comision('placa_blanca', 88);
-- ==============================================================================

INSERT INTO public.app_config (key, value) VALUES
    ('wallet_modo',   'off'),
    ('wallet_tipos',  'taxi,placa_blanca'),
    ('wallet_minimo', '960')
ON CONFLICT (key) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.wallet_movimientos (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    courier_id    uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    tipo          text NOT NULL CHECK (tipo IN ('recarga', 'comision', 'ajuste', 'reverso')),
    monto         numeric NOT NULL CHECK (monto <> 0),   -- + entra / - sale
    service_id    uuid,
    referencia    text,
    creado_por    uuid,
    created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS wallet_mov_courier_idx ON public.wallet_movimientos (courier_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS wallet_mov_comision_uni ON public.wallet_movimientos (service_id) WHERE tipo = 'comision';
CREATE UNIQUE INDEX IF NOT EXISTS wallet_mov_reverso_uni ON public.wallet_movimientos (service_id) WHERE tipo = 'reverso';
ALTER TABLE public.wallet_movimientos ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.recargas_wallet (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    courier_id  uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    monto       numeric NOT NULL CHECK (monto >= 1000),
    referencia  text NOT NULL,                       -- comprobante Nequi / Bancolombia
    estado      text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'aprobada', 'rechazada')),
    nota        text,
    resuelto_por uuid,
    resuelto_at timestamptz,
    created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS recargas_wallet_estado_idx ON public.recargas_wallet (estado, created_at DESC);
-- Un mismo comprobante no se puede usar dos veces (fraude por recarga repetida)
CREATE UNIQUE INDEX IF NOT EXISTS recargas_wallet_ref_uni ON public.recargas_wallet (lower(btrim(referencia))) WHERE estado <> 'rechazada';
ALTER TABLE public.recargas_wallet ENABLE ROW LEVEL SECURITY;

-- ---------- Configuración ----------
CREATE OR REPLACE FUNCTION public.wallet_cfg(p_key text) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT value FROM public.app_config WHERE key = p_key;
$$;

CREATE OR REPLACE FUNCTION public.wallet_aplica(p_tipo text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT coalesce(public.wallet_cfg('wallet_modo'), 'off') = 'on'
       AND p_tipo = ANY (string_to_array(replace(coalesce(public.wallet_cfg('wallet_tipos'), ''), ' ', ''), ','));
$$;

CREATE OR REPLACE FUNCTION public.wallet_saldo_impl(p_courier_id uuid) RETURNS numeric
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT coalesce(sum(monto), 0) FROM public.wallet_movimientos WHERE courier_id = p_courier_id;
$$;

-- ---------- Comisión automática al recoger al pasajero ----------
CREATE OR REPLACE FUNCTION public.wallet_cobrar_comision() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_com numeric;
BEGIN
    IF NEW.courier_id IS NULL OR NOT public.wallet_aplica(NEW.service_type) THEN RETURN NEW; END IF;

    IF NEW.status = 'picked_up' AND OLD.status IS DISTINCT FROM 'picked_up' THEN
        v_com := round(coalesce(NEW.price, 0) * (100 - public.pct_conductor(NEW.service_type)) / 100);
        IF v_com > 0 THEN
            INSERT INTO public.wallet_movimientos (courier_id, tipo, monto, service_id, referencia)
            VALUES (NEW.courier_id, 'comision', -v_com, NEW.id, 'Comisión ' || NEW.service_type)
            ON CONFLICT DO NOTHING;
        END IF;
    ELSIF NEW.status = 'cancelled' AND OLD.status IS DISTINCT FROM 'cancelled' THEN
        INSERT INTO public.wallet_movimientos (courier_id, tipo, monto, service_id, referencia)
        SELECT m.courier_id, 'reverso', -m.monto, m.service_id, 'Reverso por cancelación'
          FROM public.wallet_movimientos m
         WHERE m.service_id = NEW.id AND m.tipo = 'comision'
        ON CONFLICT DO NOTHING;
    END IF;
    RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_wallet_comision ON public.service_requests;
CREATE TRIGGER trg_wallet_comision AFTER UPDATE OF status ON public.service_requests
    FOR EACH ROW EXECUTE FUNCTION public.wallet_cobrar_comision();

-- ---------- Sin saldo no se acepta (en la base, no en la app) ----------
CREATE OR REPLACE FUNCTION public.wallet_exigir_saldo() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF NEW.courier_id IS NOT NULL AND OLD.courier_id IS NULL
       AND public.wallet_aplica(NEW.service_type)
       AND public.wallet_saldo_impl(NEW.courier_id) < coalesce(nullif(public.wallet_cfg('wallet_minimo'), '')::numeric, 0)
    THEN
        RAISE EXCEPTION 'saldo_insuficiente' USING errcode = 'P0001';
    END IF;
    RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_wallet_saldo ON public.service_requests;
CREATE TRIGGER trg_wallet_saldo BEFORE UPDATE OF courier_id ON public.service_requests
    FOR EACH ROW EXECUTE FUNCTION public.wallet_exigir_saldo();

-- ---------- El efectivo ya no genera deuda si la comisión salió de la wallet ----------
CREATE OR REPLACE FUNCTION public.saldo_repartidor_impl(p_courier_id uuid)
RETURNS TABLE (ganado numeric, retirado numeric, pendiente numeric, disponible numeric, entregas integer)
AS $fn$
DECLARE
    v_ganado_total  numeric := 0;
    v_saldo_a_favor numeric := 0;
    v_entregas      integer := 0;
    v_pagado        numeric := 0;
    v_en_curso      numeric := 0;
    v_ajustes       numeric := 0;
BEGIN
    SELECT
        COALESCE(SUM(ROUND(COALESCE(sr.price, 0) * public.pct_conductor(sr.service_type) / 100) + COALESCE(sr.tip, 0)), 0),
        COALESCE(SUM(
            CASE
                WHEN sr.payment_method IN ('transfer', 'wallet')
                    THEN ROUND(COALESCE(sr.price, 0) * public.pct_conductor(sr.service_type) / 100) + COALESCE(sr.tip, 0)
                WHEN (sr.payment_method = 'cash' OR sr.payment_method IS NULL)
                     AND NOT EXISTS (SELECT 1 FROM public.wallet_movimientos m WHERE m.service_id = sr.id AND m.tipo = 'comision')
                    THEN - ROUND(COALESCE(sr.price, 0) * (100 - public.pct_conductor(sr.service_type)) / 100)
                ELSE 0
            END
        ), 0),
        COUNT(*)::int
    INTO v_ganado_total, v_saldo_a_favor, v_entregas
    FROM public.service_requests sr
    WHERE sr.courier_id = p_courier_id AND sr.status = 'delivered';

    SELECT COALESCE(SUM(monto), 0) INTO v_ajustes FROM public.ajustes_saldo WHERE courier_id = p_courier_id;

    SELECT
        COALESCE(SUM(amount) FILTER (WHERE status = 'paid'), 0),
        COALESCE(SUM(amount) FILTER (WHERE status = 'pending'), 0)
    INTO v_pagado, v_en_curso
    FROM public.payouts
    WHERE courier_id = p_courier_id;

    RETURN QUERY SELECT
        v_ganado_total + GREATEST(v_ajustes, 0),
        v_pagado,
        v_en_curso,
        GREATEST(0, v_saldo_a_favor + v_ajustes - v_pagado - v_en_curso),
        v_entregas;
END;
$fn$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

-- ---------- Conductor ----------
CREATE OR REPLACE FUNCTION public.wallet_estado(p_courier_id uuid)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_saldo numeric; v_min numeric; v_com numeric;
BEGIN
    IF NOT (public.domix_rol() = 'admin' OR (public.domix_rol() = 'courier' AND public.domix_uid() = p_courier_id)) THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;
    v_saldo := public.wallet_saldo_impl(p_courier_id);
    v_min := coalesce(nullif(public.wallet_cfg('wallet_minimo'), '')::numeric, 0);
    v_com := greatest(v_min, 1);
    RETURN jsonb_build_object(
        'activo', coalesce(public.wallet_cfg('wallet_modo'), 'off') = 'on',
        'tipos', string_to_array(replace(coalesce(public.wallet_cfg('wallet_tipos'), ''), ' ', ''), ','),
        'saldo', v_saldo,
        'minimo', v_min,
        'carreras', floor(v_saldo / v_com),
        'puede_recibir', v_saldo >= v_min,
        'pendientes', (SELECT coalesce(sum(monto), 0) FROM public.recargas_wallet WHERE courier_id = p_courier_id AND estado = 'pendiente'),
        'movimientos', (SELECT coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) FROM (
            SELECT tipo, monto, referencia, created_at FROM public.wallet_movimientos
             WHERE courier_id = p_courier_id ORDER BY created_at DESC LIMIT 30) x)
    );
END $$;

CREATE OR REPLACE FUNCTION public.solicitar_recarga(p_courier_id uuid, p_monto numeric, p_referencia text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id uuid;
BEGIN
    IF NOT (public.domix_rol() = 'courier' AND public.domix_uid() = p_courier_id) THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;
    IF coalesce(p_monto, 0) < 1000 THEN RETURN jsonb_build_object('ok', false, 'error', 'monto_bajo'); END IF;
    IF length(btrim(coalesce(p_referencia, ''))) < 4 THEN RETURN jsonb_build_object('ok', false, 'error', 'referencia_corta'); END IF;
    IF (SELECT count(*) FROM public.recargas_wallet WHERE courier_id = p_courier_id AND estado = 'pendiente') >= 3 THEN
        RETURN jsonb_build_object('ok', false, 'error', 'demasiadas_pendientes');
    END IF;
    BEGIN
        INSERT INTO public.recargas_wallet (courier_id, monto, referencia)
        VALUES (p_courier_id, p_monto, btrim(p_referencia)) RETURNING id INTO v_id;
    EXCEPTION WHEN unique_violation THEN
        RETURN jsonb_build_object('ok', false, 'error', 'comprobante_repetido');
    END;
    RETURN jsonb_build_object('ok', true, 'id', v_id);
END $$;

-- ---------- Admin ----------
CREATE OR REPLACE FUNCTION public.listar_recargas(p_estado text DEFAULT 'pendiente')
RETURNS TABLE (id uuid, courier_id uuid, nombre text, telefono text, monto numeric, referencia text, estado text, nota text, created_at timestamptz, saldo numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF public.domix_rol() IS DISTINCT FROM 'admin' THEN RAISE EXCEPTION 'no autorizado' USING errcode = '42501'; END IF;
    RETURN QUERY
        SELECT r.id, r.courier_id, btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), p.phone_number,
               r.monto, r.referencia, r.estado, r.nota, r.created_at, public.wallet_saldo_impl(r.courier_id)
          FROM public.recargas_wallet r JOIN public.profiles p ON p.id = r.courier_id
         WHERE p_estado IS NULL OR r.estado = p_estado
         ORDER BY r.created_at DESC LIMIT 100;
END $$;

CREATE OR REPLACE FUNCTION public.resolver_recarga(p_id uuid, p_aprobar boolean, p_nota text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.recargas_wallet;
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
    END IF;
    RETURN jsonb_build_object('ok', true);
END $$;

CREATE OR REPLACE FUNCTION public.ajustar_wallet(p_courier_id uuid, p_monto numeric, p_motivo text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF public.domix_rol() IS DISTINCT FROM 'admin' THEN RAISE EXCEPTION 'no autorizado' USING errcode = '42501'; END IF;
    IF coalesce(p_monto, 0) = 0 THEN RAISE EXCEPTION 'El monto no puede ser cero'; END IF;
    IF btrim(coalesce(p_motivo, '')) = '' THEN RAISE EXCEPTION 'Escribe el motivo del ajuste'; END IF;
    INSERT INTO public.wallet_movimientos (courier_id, tipo, monto, referencia, creado_por)
    VALUES (p_courier_id, 'ajuste', p_monto, btrim(p_motivo), public.domix_uid());
    RETURN jsonb_build_object('ok', true, 'saldo', public.wallet_saldo_impl(p_courier_id));
END $$;

-- Wallets de todos los conductores + alertas de riesgo
CREATE OR REPLACE FUNCTION public.wallet_resumen()
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_min numeric := coalesce(nullif(public.wallet_cfg('wallet_minimo'), '')::numeric, 0);
BEGIN
    IF public.domix_rol() IS DISTINCT FROM 'admin' THEN RAISE EXCEPTION 'no autorizado' USING errcode = '42501'; END IF;
    RETURN jsonb_build_object(
        'modo', coalesce(public.wallet_cfg('wallet_modo'), 'off'),
        'tipos', coalesce(public.wallet_cfg('wallet_tipos'), ''),
        'minimo', v_min,
        'conductores', (SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY x.saldo), '[]'::jsonb) FROM (
            SELECT p.id, btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')) AS nombre, p.phone_number AS telefono,
                   public.wallet_saldo_impl(p.id) AS saldo,
                   coalesce(c.status, 'offline') AS estado,
                   (public.wallet_saldo_impl(p.id) < v_min AND coalesce(c.status, 'offline') IN ('online', 'busy')) AS en_riesgo
              FROM public.profiles p LEFT JOIN public.courier_profiles c ON c.id = p.id
             WHERE p.role = 'courier'
               AND (EXISTS (SELECT 1 FROM public.wallet_movimientos m WHERE m.courier_id = p.id)
                    OR EXISTS (SELECT 1 FROM public.recargas_wallet r WHERE r.courier_id = p.id))) x),
        'total_saldos', (SELECT coalesce(sum(monto), 0) FROM public.wallet_movimientos),
        'total_recargas', (SELECT coalesce(sum(monto), 0) FROM public.wallet_movimientos WHERE tipo = 'recarga'),
        'total_comisiones', (SELECT coalesce(-sum(monto), 0) FROM public.wallet_movimientos WHERE tipo IN ('comision', 'reverso'))
    );
END $$;

CREATE OR REPLACE FUNCTION public.set_wallet_config(p_modo text, p_tipos text, p_minimo numeric)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF public.domix_rol() IS DISTINCT FROM 'admin' THEN RAISE EXCEPTION 'no autorizado' USING errcode = '42501'; END IF;
    IF p_modo NOT IN ('on', 'off') THEN RAISE EXCEPTION 'modo inválido'; END IF;
    IF coalesce(p_minimo, -1) < 0 THEN RAISE EXCEPTION 'mínimo inválido'; END IF;
    UPDATE public.app_config SET value = p_modo WHERE key = 'wallet_modo';
    UPDATE public.app_config SET value = replace(coalesce(p_tipos, ''), ' ', '') WHERE key = 'wallet_tipos';
    UPDATE public.app_config SET value = p_minimo::text WHERE key = 'wallet_minimo';
    RETURN jsonb_build_object('ok', true);
END $$;

GRANT EXECUTE ON FUNCTION public.wallet_estado(uuid), public.solicitar_recarga(uuid, numeric, text),
    public.listar_recargas(text), public.resolver_recarga(uuid, boolean, text),
    public.ajustar_wallet(uuid, numeric, text), public.wallet_resumen(),
    public.set_wallet_config(text, text, numeric) TO anon, authenticated;
