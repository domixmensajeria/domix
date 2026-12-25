-- ==============================================================================
-- MIGRACIÓN 51: BILLETERA CLIENTES + WOMPI DIRECTO/SALDO + DISPERSIÓN 48H +
--               PILOTO TAXIS (BOLSA DE VIAJES) + BONOS EN PANTALLA (PASO 5)
-- ==============================================================================

-- ---------- 1. Billetera de Clientes ----------
CREATE TABLE IF NOT EXISTS public.client_wallets (
    phone10         text PRIMARY KEY,
    nombre          text,
    saldo           numeric NOT NULL DEFAULT 0 CHECK (saldo >= 0),
    total_recargado numeric NOT NULL DEFAULT 0,
    updated_at      timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.client_wallets ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.wallet_cliente_movimientos (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    phone10     text NOT NULL,
    tipo        text NOT NULL CHECK (tipo IN ('recarga', 'pago_servicio', 'abono_promo', 'reembolso', 'descuento')),
    monto       numeric NOT NULL CHECK (monto <> 0),
    motivo      text,
    referencia  text,
    service_id  uuid,
    leido       boolean NOT NULL DEFAULT false,
    created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS wallet_cli_mov_phone_idx ON public.wallet_cliente_movimientos (phone10, created_at DESC);
ALTER TABLE public.wallet_cliente_movimientos ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.recargas_wompi_cliente (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    reference   text NOT NULL UNIQUE DEFAULT ('DXC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 16))),
    phone10     text NOT NULL,
    nombre      text,
    monto       numeric NOT NULL CHECK (monto >= 10000 AND monto <= 2000000),
    estado      text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'aprobada', 'rechazada')),
    wompi_tx    text UNIQUE,
    created_at  timestamptz NOT NULL DEFAULT now(),
    resuelta_at timestamptz
);
CREATE INDEX IF NOT EXISTS recargas_wompi_cli_idx ON public.recargas_wompi_cliente (phone10, created_at DESC);
ALTER TABLE public.recargas_wompi_cliente ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.pagos_servicio_wompi (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    reference   text NOT NULL UNIQUE DEFAULT ('DXS-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 16))),
    request_id  uuid NOT NULL REFERENCES public.service_requests(id) ON DELETE CASCADE,
    phone10     text NOT NULL,
    monto       numeric NOT NULL CHECK (monto >= 1000),
    estado      text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'aprobada', 'rechazada')),
    wompi_tx    text UNIQUE,
    created_at  timestamptz NOT NULL DEFAULT now(),
    resuelta_at timestamptz
);
CREATE INDEX IF NOT EXISTS pagos_srv_wompi_req_idx ON public.pagos_servicio_wompi (request_id);
ALTER TABLE public.pagos_servicio_wompi ENABLE ROW LEVEL SECURITY;

-- Consultar billetera y bonos no leídos del cliente
CREATE OR REPLACE FUNCTION public.cliente_wallet_estado(p_phone text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_tel text := public.norm_tel(p_phone);
    v_w public.client_wallets;
BEGIN
    IF length(v_tel) < 10 THEN
        RETURN jsonb_build_object('ok', false, 'saldo', 0, 'movimientos', '[]'::jsonb, 'bonos_no_leidos', '[]'::jsonb);
    END IF;

    SELECT * INTO v_w FROM public.client_wallets WHERE phone10 = v_tel;

    RETURN jsonb_build_object(
        'ok', true,
        'phone10', v_tel,
        'saldo', coalesce(v_w.saldo, 0),
        'total_recargado', coalesce(v_w.total_recargado, 0),
        'movimientos', coalesce((
            SELECT jsonb_agg(jsonb_build_object(
                'id', m.id, 'tipo', m.tipo, 'monto', m.monto,
                'motivo', m.motivo, 'referencia', m.referencia,
                'leido', m.leido, 'created_at', m.created_at
            ) ORDER BY m.created_at DESC)
            FROM (
                SELECT * FROM public.wallet_cliente_movimientos
                WHERE phone10 = v_tel ORDER BY created_at DESC LIMIT 15
            ) m
        ), '[]'::jsonb),
        'bonos_no_leidos', coalesce((
            SELECT jsonb_agg(jsonb_build_object(
                'id', m.id, 'monto', m.monto, 'motivo', m.motivo, 'created_at', m.created_at
            ) ORDER BY m.created_at DESC)
            FROM public.wallet_cliente_movimientos m
            WHERE m.phone10 = v_tel AND m.tipo = 'abono_promo' AND m.leido = false AND m.monto > 0
        ), '[]'::jsonb)
    );
END;
$$;
GRANT EXECUTE ON FUNCTION public.cliente_wallet_estado(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.cliente_marcar_bonos_leidos(p_phone text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
    UPDATE public.wallet_cliente_movimientos
       SET leido = true
     WHERE phone10 = public.norm_tel(p_phone) AND tipo = 'abono_promo' AND leido = false;
$$;
GRANT EXECUTE ON FUNCTION public.cliente_marcar_bonos_leidos(text) TO anon, authenticated;

-- Iniciar recarga Wompi cliente
CREATE OR REPLACE FUNCTION public.cliente_wompi_crear_recarga(p_phone text, p_nombre text, p_monto numeric)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_tel text := public.norm_tel(p_phone);
    v_ref text;
BEGIN
    IF length(v_tel) < 10 THEN RAISE EXCEPTION 'celular_invalido'; END IF;
    IF p_monto < 10000 OR p_monto > 2000000 THEN RAISE EXCEPTION 'monto_invalido'; END IF;
    IF (SELECT count(*) FROM public.recargas_wompi_cliente WHERE phone10 = v_tel AND estado = 'pendiente' AND created_at > now() - interval '1 hour') >= 12 THEN
        RAISE EXCEPTION 'demasiados_intentos';
    END IF;

    INSERT INTO public.recargas_wompi_cliente (phone10, nombre, monto)
    VALUES (v_tel, nullif(trim(coalesce(p_nombre, '')), ''), round(p_monto))
    RETURNING reference INTO v_ref;

    RETURN v_ref;
END;
$$;
GRANT EXECUTE ON FUNCTION public.cliente_wompi_crear_recarga(text, text, numeric) TO anon, authenticated;

-- Iniciar pago directo por servicio con Wompi
CREATE OR REPLACE FUNCTION public.cliente_wompi_crear_pago_servicio(p_phone text, p_request_id uuid, p_monto numeric)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_tel text := public.norm_tel(p_phone);
    v_req public.service_requests;
    v_ref text;
BEGIN
    SELECT * INTO v_req FROM public.service_requests WHERE id = p_request_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'pedido_no_encontrado'; END IF;
    IF public.norm_tel(v_req.contact_phone) <> v_tel THEN RAISE EXCEPTION 'no autorizado'; END IF;

    INSERT INTO public.pagos_servicio_wompi (request_id, phone10, monto)
    VALUES (p_request_id, v_tel, greatest(1000, round(coalesce(p_monto, v_req.price))))
    RETURNING reference INTO v_ref;

    RETURN v_ref;
END;
$$;
GRANT EXECUTE ON FUNCTION public.cliente_wompi_crear_pago_servicio(text, uuid, numeric) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.wompi_cliente_estado(p_reference text)
RETURNS jsonb
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
    SELECT coalesce(
        (SELECT jsonb_build_object('ok', true, 'estado', estado, 'monto', monto)
           FROM public.recargas_wompi_cliente WHERE reference = p_reference),
        (SELECT jsonb_build_object('ok', true, 'estado', estado, 'monto', monto, 'request_id', request_id)
           FROM public.pagos_servicio_wompi WHERE reference = p_reference),
        jsonb_build_object('ok', false)
    );
$$;
GRANT EXECUTE ON FUNCTION public.wompi_cliente_estado(text) TO anon, authenticated;

-- Acreditar recarga de cliente desde Wompi webhook (solo service_role)
CREATE OR REPLACE FUNCTION public.wompi_acreditar_cliente(p_reference text, p_tx text, p_centavos bigint, p_aprobada boolean)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE r public.recargas_wompi_cliente;
BEGIN
    SELECT * INTO r FROM public.recargas_wompi_cliente WHERE reference = p_reference FOR UPDATE;
    IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'referencia_desconocida'); END IF;
    IF r.estado <> 'pendiente' THEN RETURN jsonb_build_object('ok', true, 'omitido', 'ya_resuelta'); END IF;
    IF NOT p_aprobada THEN
        UPDATE public.recargas_wompi_cliente SET estado = 'rechazada', wompi_tx = p_tx, resuelta_at = now() WHERE id = r.id;
        RETURN jsonb_build_object('ok', true, 'estado', 'rechazada');
    END IF;
    IF p_centavos <> (r.monto * 100)::bigint THEN
        RETURN jsonb_build_object('ok', false, 'error', 'monto_no_coincide');
    END IF;

    UPDATE public.recargas_wompi_cliente SET estado = 'aprobada', wompi_tx = p_tx, resuelta_at = now() WHERE id = r.id;

    INSERT INTO public.client_wallets (phone10, nombre, saldo, total_recargado, updated_at)
    VALUES (r.phone10, r.nombre, r.monto, r.monto, now())
    ON CONFLICT (phone10) DO UPDATE SET
        nombre = coalesce(public.client_wallets.nombre, excluded.nombre),
        saldo = public.client_wallets.saldo + excluded.saldo,
        total_recargado = public.client_wallets.total_recargado + excluded.total_recargado,
        updated_at = now();

    INSERT INTO public.wallet_cliente_movimientos (phone10, tipo, monto, motivo, referencia, leido)
    VALUES (r.phone10, 'recarga', r.monto, 'Recarga con Wompi', 'Wompi ' || p_tx, true);

    RETURN jsonb_build_object('ok', true, 'estado', 'aprobada');
END;
$$;
REVOKE EXECUTE ON FUNCTION public.wompi_acreditar_cliente(text, text, bigint, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.wompi_acreditar_cliente(text, text, bigint, boolean) TO service_role;

CREATE OR REPLACE FUNCTION public.wompi_acreditar_servicio(p_reference text, p_tx text, p_centavos bigint, p_aprobada boolean)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE p public.pagos_servicio_wompi;
BEGIN
    SELECT * INTO p FROM public.pagos_servicio_wompi WHERE reference = p_reference FOR UPDATE;
    IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'referencia_desconocida'); END IF;
    IF p.estado <> 'pendiente' THEN RETURN jsonb_build_object('ok', true, 'omitido', 'ya_resuelta'); END IF;
    IF NOT p_aprobada THEN
        UPDATE public.pagos_servicio_wompi SET estado = 'rechazada', wompi_tx = p_tx, resuelta_at = now() WHERE id = p.id;
        RETURN jsonb_build_object('ok', true, 'estado', 'rechazada');
    END IF;
    IF p_centavos <> (p.monto * 100)::bigint THEN
        RETURN jsonb_build_object('ok', false, 'error', 'monto_no_coincide');
    END IF;

    UPDATE public.pagos_servicio_wompi SET estado = 'aprobada', wompi_tx = p_tx, resuelta_at = now() WHERE id = p.id;
    UPDATE public.service_requests SET payment_method = 'transfer' WHERE id = p.request_id;
    RETURN jsonb_build_object('ok', true, 'estado', 'aprobada', 'request_id', p.request_id);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.wompi_acreditar_servicio(text, text, bigint, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.wompi_acreditar_servicio(text, text, bigint, boolean) TO service_role;

-- ---------- 2. Actualizar crear_solicitud para soportar débito directo de billetera cliente ----------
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

    v_tel := public.norm_tel(r.contact_phone);

    -- Si paga desde su billetera recargada, validar y descontar atómicamente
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
        branch_id, tip, status, is_demo
    ) VALUES (
        r.service_type, r.contact_name, r.contact_phone, r.cliente_email, r.description,
        COALESCE(r.instrucciones_detalladas, r.description),
        COALESCE(r.servicio_especial, 'ninguno'),
        r.pickup_address, r.dropoff_address,
        r.pickup_lat, r.pickup_lon, r.dropoff_lat, r.dropoff_lon,
        r.distance_km, r.price, r.price_breakdown, r.max_budget,
        CASE WHEN v_pay IN ('cash', 'transfer', 'wallet') THEN v_pay ELSE 'cash' END,
        COALESCE(r.turbo, false), r.eta_minutes, COALESCE(r.source, 'app'),
        r.branch_id, COALESCE(r.tip, 0), v_status, COALESCE(r.is_demo, false)
    ) RETURNING * INTO r;

    IF v_pay = 'wallet' THEN
        INSERT INTO public.wallet_cliente_movimientos (phone10, tipo, monto, motivo, referencia, service_id, leido)
        VALUES (v_tel, 'pago_servicio', -r.price, 'Pago servicio ' || r.service_type, r.tracking_code, r.id, true);
    END IF;

    RETURN r;
END;
$$;

-- ---------- 3. Dispersión automática cada 48h en Retiros + Plan Piloto Taxis ----------
ALTER TABLE public.courier_profiles
    ADD COLUMN IF NOT EXISTS viajes_piloto_restantes integer NOT NULL DEFAULT 0;

INSERT INTO public.app_config (key, value) VALUES
    ('taxi_piloto_activo', 'off'),
    ('taxi_piloto_monto', '20000'),
    ('taxi_piloto_viajes', '150')
ON CONFLICT (key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.taxi_piloto_config()
RETURNS jsonb
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
    SELECT jsonb_build_object(
        'activo', coalesce((SELECT value FROM public.app_config WHERE key = 'taxi_piloto_activo'), 'off') = 'on',
        'monto', coalesce((SELECT nullif(value, '')::numeric FROM public.app_config WHERE key = 'taxi_piloto_monto'), 20000),
        'viajes', coalesce((SELECT nullif(value, '')::integer FROM public.app_config WHERE key = 'taxi_piloto_viajes'), 150)
    );
$$;
GRANT EXECUTE ON FUNCTION public.taxi_piloto_config() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.set_taxi_piloto_config(p_activo text, p_monto numeric, p_viajes integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF coalesce(public.domix_rol(), '') <> 'admin' THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;
    INSERT INTO public.app_config (key, value) VALUES
        ('taxi_piloto_activo', CASE WHEN lower(coalesce(p_activo, '')) IN ('on', 'true', '1') THEN 'on' ELSE 'off' END),
        ('taxi_piloto_monto', greatest(5000, round(coalesce(p_monto, 20000)))::text),
        ('taxi_piloto_viajes', least(500, greatest(20, coalesce(p_viajes, 150)))::text)
    ON CONFLICT (key) DO UPDATE SET value = excluded.value;

    RETURN public.taxi_piloto_config();
END;
$$;
GRANT EXECUTE ON FUNCTION public.set_taxi_piloto_config(text, numeric, integer) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.retiros_48h_panel()
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF coalesce(public.domix_rol(), '') <> 'admin' THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;

    RETURN coalesce((
        SELECT jsonb_agg(row_to_json(t) ORDER BY t.disponible DESC, t.nombre)
        FROM (
            SELECT
                c.id,
                trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')) AS nombre,
                p.phone_number,
                c.work_zone,
                c.payout_method,
                c.payout_account,
                c.viajes_piloto_restantes,
                s.ganado,
                s.retirado,
                s.pendiente,
                s.disponible,
                (SELECT max(coalesce(py.resolved_at, py.requested_at))
                   FROM public.payouts py WHERE py.courier_id = c.id AND py.status = 'paid') AS ultimo_pago_at,
                coalesce((
                    SELECT round(greatest(0, extract(epoch FROM ((min(sr.delivered_at) + interval '48 hours') - now())) / 3600))::int
                      FROM public.service_requests sr
                     WHERE sr.courier_id = c.id AND sr.status = 'delivered' AND sr.payment_method IN ('transfer', 'wallet')
                       AND sr.delivered_at > coalesce((SELECT max(coalesce(py2.resolved_at, py2.requested_at)) FROM public.payouts py2 WHERE py2.courier_id = c.id AND py2.status = 'paid'), '1970-01-01'::timestamptz)
                ), 0) AS horas_restantes
            FROM public.courier_profiles c
            JOIN public.profiles p ON p.id = c.id
            CROSS JOIN LATERAL public.saldo_repartidor_impl(c.id) s
            WHERE p.role = 'courier'
        ) t
    ), '[]'::jsonb);
END;
$$;
GRANT EXECUTE ON FUNCTION public.retiros_48h_panel() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.registrar_dispersion_48h(
    p_courier_id uuid,
    p_monto numeric,
    p_referencia text,
    p_nota text DEFAULT NULL
)
RETURNS public.payouts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_c public.courier_profiles;
    v_s record;
    v_pay public.payouts;
BEGIN
    IF coalesce(public.domix_rol(), '') <> 'admin' THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;
    SELECT * INTO v_c FROM public.courier_profiles WHERE id = p_courier_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Conductor no encontrado'; END IF;
    SELECT * INTO v_s FROM public.saldo_repartidor_impl(p_courier_id);
    IF coalesce(p_monto, 0) <= 0 OR p_monto > coalesce(v_s.disponible, 0) THEN
        RAISE EXCEPTION 'Monto fuera del saldo disponible (%)', coalesce(v_s.disponible, 0);
    END IF;
    IF length(trim(coalesce(p_referencia, ''))) < 3 THEN
        RAISE EXCEPTION 'Escribe la referencia de Wompi / consignación';
    END IF;

    INSERT INTO public.payouts (courier_id, amount, method, account, status, reference, notes, requested_at, resolved_at)
    VALUES (
        p_courier_id,
        round(p_monto),
        coalesce(v_c.payout_method, 'nequi'),
        coalesce(v_c.payout_account, 'Cuenta registrada'),
        'paid',
        trim(p_referencia),
        coalesce(nullif(trim(coalesce(p_nota, '')), ''), 'Dispersión automática 48h Wompi'),
        now(),
        now()
    )
    RETURNING * INTO v_pay;

    RETURN v_pay;
END;
$$;
GRANT EXECUTE ON FUNCTION public.registrar_dispersion_48h(uuid, numeric, text, text) TO anon, authenticated;

-- ---------- 4. Abonos y bonos con notificación visible en pantalla ----------
ALTER TABLE public.ajustes_saldo
    ADD COLUMN IF NOT EXISTS leido boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.buscar_destinatarios_saldo(p_query text DEFAULT '')
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_q text := '%' || lower(trim(coalesce(p_query, ''))) || '%';
BEGIN
    IF coalesce(public.domix_rol(), '') <> 'admin' THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;

    RETURN jsonb_build_object(
        'conductores', coalesce((
            SELECT jsonb_agg(jsonb_build_object(
                'tipo', 'courier',
                'id', p.id,
                'nombre', trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')),
                'telefono', p.phone_number
            ) ORDER BY p.first_name)
            FROM public.profiles p
            WHERE p.role = 'courier'
              AND (v_q = '%%' OR lower(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '') || ' ' || coalesce(p.phone_number, '')) LIKE v_q)
            LIMIT 40
        ), '[]'::jsonb),
        'clientes', coalesce((
            SELECT jsonb_agg(jsonb_build_object(
                'tipo', 'client',
                'phone10', c.phone10,
                'nombre', coalesce(nullif(c.nombre, ''), 'Cliente ' || c.phone10),
                'telefono', c.phone10,
                'saldo', coalesce(w.saldo, 0)
            ) ORDER BY c.ultimo_pedido_at DESC NULLS LAST)
            FROM public.clientes c
            LEFT JOIN public.client_wallets w ON w.phone10 = c.phone10
            WHERE v_q = '%%' OR lower(coalesce(c.nombre, '') || ' ' || c.phone10 || ' ' || coalesce(c.email, '')) LIKE v_q
            LIMIT 40
        ), '[]'::jsonb)
    );
END;
$$;
GRANT EXECUTE ON FUNCTION public.buscar_destinatarios_saldo(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.ajustar_saldo_cliente(
    p_phone text,
    p_nombre text,
    p_monto numeric,
    p_motivo text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_tel text := public.norm_tel(p_phone);
    v_actual numeric := 0;
    v_nuevo numeric := 0;
BEGIN
    IF coalesce(public.domix_rol(), '') <> 'admin' THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;
    IF length(v_tel) < 10 THEN RAISE EXCEPTION 'Celular de cliente inválido'; END IF;
    IF coalesce(p_monto, 0) = 0 THEN RAISE EXCEPTION 'El monto no puede ser cero'; END IF;
    IF btrim(coalesce(p_motivo, '')) = '' THEN RAISE EXCEPTION 'Escribe el motivo del ajuste o premio'; END IF;

    SELECT saldo INTO v_actual FROM public.client_wallets WHERE phone10 = v_tel FOR UPDATE;
    v_nuevo := greatest(0, coalesce(v_actual, 0) + round(p_monto));

    INSERT INTO public.client_wallets (phone10, nombre, saldo, total_recargado, updated_at)
    VALUES (v_tel, nullif(trim(coalesce(p_nombre, '')), ''), v_nuevo, CASE WHEN p_monto > 0 THEN round(p_monto) ELSE 0 END, now())
    ON CONFLICT (phone10) DO UPDATE SET
        nombre = coalesce(excluded.nombre, public.client_wallets.nombre),
        saldo = v_nuevo,
        total_recargado = public.client_wallets.total_recargado + CASE WHEN p_monto > 0 THEN round(p_monto) ELSE 0 END,
        updated_at = now();

    INSERT INTO public.wallet_cliente_movimientos (phone10, tipo, monto, motivo, referencia, leido)
    VALUES (
        v_tel,
        CASE WHEN p_monto > 0 THEN 'abono_promo' ELSE 'descuento' END,
        round(p_monto),
        btrim(p_motivo),
        'Ajuste Domix',
        false
    );

    RETURN jsonb_build_object('ok', true, 'phone10', v_tel, 'saldo', v_nuevo);
END;
$$;
GRANT EXECUTE ON FUNCTION public.ajustar_saldo_cliente(text, text, numeric, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.listar_ajustes_clientes()
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF coalesce(public.domix_rol(), '') <> 'admin' THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;
    RETURN coalesce((
        SELECT jsonb_agg(jsonb_build_object(
            'id', m.id,
            'phone10', m.phone10,
            'nombre', coalesce(w.nombre, c.nombre, 'Cliente ' || m.phone10),
            'monto', m.monto,
            'motivo', m.motivo,
            'created_at', m.created_at
        ) ORDER BY m.created_at DESC)
        FROM public.wallet_cliente_movimientos m
        LEFT JOIN public.client_wallets w ON w.phone10 = m.phone10
        LEFT JOIN public.clientes c ON c.phone10 = m.phone10
        WHERE m.tipo IN ('abono_promo', 'descuento')
        LIMIT 30
    ), '[]'::jsonb);
END;
$$;
GRANT EXECUTE ON FUNCTION public.listar_ajustes_clientes() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.courier_bonos_no_leidos(p_courier_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
    SELECT coalesce(jsonb_agg(jsonb_build_object(
        'id', a.id, 'monto', a.monto, 'motivo', a.motivo, 'created_at', a.created_at
    ) ORDER BY a.created_at DESC), '[]'::jsonb)
    FROM public.ajustes_saldo a
    WHERE a.courier_id = p_courier_id AND a.monto > 0 AND a.leido = false;
$$;
GRANT EXECUTE ON FUNCTION public.courier_bonos_no_leidos(uuid) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.courier_marcar_bonos_leidos(p_courier_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
    UPDATE public.ajustes_saldo SET leido = true WHERE courier_id = p_courier_id AND leido = false;
$$;
GRANT EXECUTE ON FUNCTION public.courier_marcar_bonos_leidos(uuid) TO anon, authenticated;
