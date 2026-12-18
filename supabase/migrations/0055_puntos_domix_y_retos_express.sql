-- ==============================================================================
-- MIGRACIÓN 0055: PUNTOS DOMIX + ALMACENAMIENTO B2B + RETOS CONDUCTORES + BANNER
-- Acuerdos de reunión operativa (18-dic-2026) con Ashly Miranda y Manuelle.
-- Idempotente y segura sobre Supabase Self-Hosted (`domix/supabase`).
-- ==============================================================================

-- 1. Libro de Puntos Domix por cliente (alcanzables, con vencimiento y canje a Wallet)
CREATE TABLE IF NOT EXISTS public.puntos_domix_movimientos (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone10     TEXT NOT NULL,
    ciudad      TEXT NOT NULL DEFAULT 'Buenaventura',
    barrio      TEXT,
    puntos      INTEGER NOT NULL CHECK (puntos <> 0),
    tipo        TEXT NOT NULL CHECK (tipo IN ('acumulacion', 'canje_wallet', 'bono', 'vencimiento')),
    motivo      TEXT NOT NULL,
    vence_en    TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '60 days'),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS puntos_domix_phone_idx
    ON public.puntos_domix_movimientos (phone10, created_at DESC);

ALTER TABLE public.puntos_domix_movimientos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS puntos_domix_admin ON public.puntos_domix_movimientos;
CREATE POLICY puntos_domix_admin ON public.puntos_domix_movimientos FOR ALL
    USING (public.domix_rol() IN ('admin', 'coordinador'))
    WITH CHECK (public.domix_rol() IN ('admin', 'coordinador'));

CREATE OR REPLACE FUNCTION public.canjear_puntos_domix(
    p_phone TEXT,
    p_puntos INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_tel TEXT := public.norm_tel(p_phone);
    v_disp INTEGER := 0;
    v_valor NUMERIC := 0;
BEGIN
    IF length(v_tel) < 10 THEN
        RETURN jsonb_build_object('ok', false, 'error', 'telefono_invalido');
    END IF;
    IF p_puntos < 50 THEN
        RETURN jsonb_build_object('ok', false, 'error', 'minimo_50_puntos');
    END IF;

    SELECT COALESCE(SUM(puntos), 0) INTO v_disp
      FROM public.puntos_domix_movimientos
     WHERE phone10 = v_tel AND (puntos < 0 OR vence_en > now());

    IF v_disp < p_puntos THEN
        RETURN jsonb_build_object('ok', false, 'error', 'puntos_insuficientes', 'disponible', v_disp);
    END IF;

    v_valor := p_puntos * 100;

    INSERT INTO public.puntos_domix_movimientos (phone10, puntos, tipo, motivo)
    VALUES (v_tel, -p_puntos, 'canje_wallet', 'Canje directo a Saldo Wallet');

    INSERT INTO public.client_wallets (phone10, saldo, total_recargado, updated_at)
    VALUES (v_tel, v_valor, 0, now())
    ON CONFLICT (phone10) DO UPDATE SET
        saldo = public.client_wallets.saldo + v_valor,
        updated_at = now();

    INSERT INTO public.wallet_cliente_movimientos (phone10, tipo, monto, motivo, leido)
    VALUES (v_tel, 'abono_promo', v_valor, 'Canje Puntos Domix (' || p_puntos || ' pts)', true);

    RETURN jsonb_build_object('ok', true, 'canjeado_cop', v_valor, 'puntos_restantes', v_disp - p_puntos);
END;
$$;
GRANT EXECUTE ON FUNCTION public.canjear_puntos_domix(TEXT, INTEGER) TO anon, authenticated;

-- 2. Bodegaje B2B: Almacenamiento y Distribución (checklist fotográfico de ingreso)
CREATE TABLE IF NOT EXISTS public.almacenamiento_lotes (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo             TEXT NOT NULL UNIQUE DEFAULT ('ALM-' || to_char(now(), 'YYYY') || '-' || upper(substr(md5(random()::text), 1, 4))),
    comercio           TEXT NOT NULL,
    ciudad_origen      TEXT NOT NULL DEFAULT 'Cali',
    ciudad_bodega      TEXT NOT NULL DEFAULT 'Buenaventura',
    telefono           TEXT NOT NULL,
    producto           TEXT NOT NULL,
    unidades_ingresadas INTEGER NOT NULL CHECK (unidades_ingresadas > 0),
    unidades_disponibles INTEGER NOT NULL CHECK (unidades_disponibles >= 0),
    tarifa_unidad_cop  NUMERIC NOT NULL DEFAULT 1000,
    novedad_recepcion  TEXT NOT NULL DEFAULT 'Sin novedad · cajas selladas',
    foto_recepcion_url TEXT,
    estado             TEXT NOT NULL DEFAULT 'activo' CHECK (estado IN ('cotizacion', 'activo', 'agotado', 'retirado')),
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.almacenamiento_lotes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS alm_lotes_staff ON public.almacenamiento_lotes;
CREATE POLICY alm_lotes_staff ON public.almacenamiento_lotes FOR ALL
    USING (public.domix_rol() IN ('admin', 'coordinador', 'despachador'))
    WITH CHECK (public.domix_rol() IN ('admin', 'coordinador', 'despachador'));

-- 3. Retos Express por viajes completados (Conductores / Repartidores)
CREATE TABLE IF NOT EXISTS public.retos_conductores (
    id            TEXT PRIMARY KEY,
    titulo        TEXT NOT NULL,
    ventana_dias  INTEGER NOT NULL DEFAULT 4,
    meta_viajes   INTEGER NOT NULL DEFAULT 65,
    bono_cop      NUMERIC NOT NULL DEFAULT 45000,
    ciudad        TEXT NOT NULL DEFAULT 'Ambas',
    activo        BOOLEAN NOT NULL DEFAULT true,
    inicia_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    termina_at    TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '4 days')
);

ALTER TABLE public.retos_conductores ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS retos_lectura ON public.retos_conductores;
CREATE POLICY retos_lectura ON public.retos_conductores FOR SELECT USING (true);
DROP POLICY IF EXISTS retos_admin ON public.retos_conductores;
CREATE POLICY retos_admin ON public.retos_conductores FOR ALL
    USING (public.domix_rol() = 'admin') WITH CHECK (public.domix_rol() = 'admin');

INSERT INTO public.retos_conductores (id, titulo, ventana_dias, meta_viajes, bono_cop, ciudad)
VALUES
    ('reto-express-4d-65', 'Reto Express 4 días', 4, 65, 45000, 'Ambas'),
    ('reto-elite-4d-73', 'Meta Élite 73 viajes', 4, 73, 70000, 'Ambas')
ON CONFLICT (id) DO NOTHING;

-- 4. Banner Carrusel de comunidad (Top repartidores, hitos y Puntos Domix)
INSERT INTO public.app_config (key, value) VALUES
    ('banner_hito_servicios', '1000'),
    ('mandado_regla_oculta_conductor', 'on'),
    ('almacenamiento_tarifa_unidad', '1000')
ON CONFLICT (key) DO NOTHING;
