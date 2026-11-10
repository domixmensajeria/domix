-- ==============================================================================
-- MIGRACIÓN 36: PORCENTAJE DEL CONDUCTOR POR TIPO DE SERVICIO + AJUSTES DE SALDO
--
-- 1) `comisiones_servicio`: qué % de cada servicio se queda el conductor/repartidor.
--    La fila '*' es el valor por defecto (70). Una fila por tipo lo sobreescribe
--    (p. ej. taxi = 80, encomienda = 70). El admin lo cambia con set_comision().
--    Los viajes ya entregados se recalculan con el porcentaje vigente: si se quiere
--    congelar el histórico, se guarda `courier_pct` en cada servicio (ver nota al final).
--
-- 2) `ajustes_saldo`: abonos (+) o descuentos (-) manuales del admin a un conductor
--    (bonos, correcciones, saldo inicial). Entran al saldo disponible.
--
-- 3) saldo_repartidor_impl usa ambos. El resto del ciclo de retiro no cambia:
--    el conductor pide el retiro -> el admin lo consigna -> pasa a "Retirado".
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.comisiones_servicio (
    service_type text PRIMARY KEY,
    courier_pct  numeric NOT NULL CHECK (courier_pct >= 0 AND courier_pct <= 100),
    updated_at   timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.comisiones_servicio ENABLE ROW LEVEL SECURITY;

INSERT INTO public.comisiones_servicio (service_type, courier_pct) VALUES ('*', 70)
ON CONFLICT (service_type) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.ajustes_saldo (
    id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    courier_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    monto      numeric NOT NULL CHECK (monto <> 0),
    motivo     text NOT NULL,
    creado_por uuid,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ajustes_saldo_courier_idx ON public.ajustes_saldo (courier_id, created_at DESC);
ALTER TABLE public.ajustes_saldo ENABLE ROW LEVEL SECURITY;

-- % vigente para un tipo de servicio
CREATE OR REPLACE FUNCTION public.pct_conductor(p_tipo text)
RETURNS numeric
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT coalesce(
        (SELECT courier_pct FROM public.comisiones_servicio WHERE service_type = p_tipo),
        (SELECT courier_pct FROM public.comisiones_servicio WHERE service_type = '*'),
        70
    );
$$;
GRANT EXECUTE ON FUNCTION public.pct_conductor(text) TO anon, authenticated;

-- Saldo con % por servicio y ajustes manuales (misma firma que la migración 17)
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
        COALESCE(SUM(ROUND(COALESCE(price, 0) * public.pct_conductor(service_type) / 100) + COALESCE(tip, 0)), 0),
        COALESCE(SUM(
            CASE
                WHEN payment_method IN ('transfer', 'wallet')
                    THEN ROUND(COALESCE(price, 0) * public.pct_conductor(service_type) / 100) + COALESCE(tip, 0)
                WHEN payment_method = 'cash' OR payment_method IS NULL
                    THEN - ROUND(COALESCE(price, 0) * (100 - public.pct_conductor(service_type)) / 100)
                ELSE 0
            END
        ), 0),
        COUNT(*)::int
    INTO v_ganado_total, v_saldo_a_favor, v_entregas
    FROM public.service_requests
    WHERE courier_id = p_courier_id AND status = 'delivered';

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

-- ---------- Operaciones del admin ----------
CREATE OR REPLACE FUNCTION public.set_comision(p_tipo text, p_pct numeric)
RETURNS public.comisiones_servicio
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.comisiones_servicio;
BEGIN
    IF public.domix_rol() IS DISTINCT FROM 'admin' THEN RAISE EXCEPTION 'no autorizado' USING errcode = '42501'; END IF;
    IF p_pct < 0 OR p_pct > 100 THEN RAISE EXCEPTION 'El porcentaje debe estar entre 0 y 100'; END IF;
    INSERT INTO public.comisiones_servicio (service_type, courier_pct, updated_at)
    VALUES (btrim(p_tipo), p_pct, now())
    ON CONFLICT (service_type) DO UPDATE SET courier_pct = excluded.courier_pct, updated_at = now()
    RETURNING * INTO r;
    RETURN r;
END $$;

CREATE OR REPLACE FUNCTION public.quitar_comision(p_tipo text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF public.domix_rol() IS DISTINCT FROM 'admin' THEN RAISE EXCEPTION 'no autorizado' USING errcode = '42501'; END IF;
    IF p_tipo = '*' THEN RAISE EXCEPTION 'El porcentaje por defecto no se puede quitar'; END IF;
    DELETE FROM public.comisiones_servicio WHERE service_type = p_tipo;
END $$;

CREATE OR REPLACE FUNCTION public.listar_comisiones()
RETURNS SETOF public.comisiones_servicio
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF public.domix_rol() IS DISTINCT FROM 'admin' THEN RAISE EXCEPTION 'no autorizado' USING errcode = '42501'; END IF;
    RETURN QUERY SELECT * FROM public.comisiones_servicio ORDER BY (service_type <> '*'), service_type;
END $$;

CREATE OR REPLACE FUNCTION public.ajustar_saldo(p_courier_id uuid, p_monto numeric, p_motivo text)
RETURNS public.ajustes_saldo
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.ajustes_saldo;
BEGIN
    IF public.domix_rol() IS DISTINCT FROM 'admin' THEN RAISE EXCEPTION 'no autorizado' USING errcode = '42501'; END IF;
    IF coalesce(p_monto, 0) = 0 THEN RAISE EXCEPTION 'El monto no puede ser cero'; END IF;
    IF btrim(coalesce(p_motivo, '')) = '' THEN RAISE EXCEPTION 'Escribe el motivo del ajuste'; END IF;
    INSERT INTO public.ajustes_saldo (courier_id, monto, motivo, creado_por)
    VALUES (p_courier_id, p_monto, btrim(p_motivo), public.domix_uid())
    RETURNING * INTO r;
    RETURN r;
END $$;

CREATE OR REPLACE FUNCTION public.listar_ajustes(p_courier_id uuid DEFAULT NULL)
RETURNS TABLE (id uuid, courier_id uuid, nombre text, monto numeric, motivo text, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF public.domix_rol() IS DISTINCT FROM 'admin' THEN RAISE EXCEPTION 'no autorizado' USING errcode = '42501'; END IF;
    RETURN QUERY
        SELECT a.id, a.courier_id, btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), a.monto, a.motivo, a.created_at
          FROM public.ajustes_saldo a JOIN public.profiles p ON p.id = a.courier_id
         WHERE p_courier_id IS NULL OR a.courier_id = p_courier_id
         ORDER BY a.created_at DESC LIMIT 100;
END $$;

GRANT EXECUTE ON FUNCTION public.set_comision(text, numeric), public.quitar_comision(text),
    public.listar_comisiones(), public.ajustar_saldo(uuid, numeric, text), public.listar_ajustes(uuid)
    TO anon, authenticated;

-- Nota: el cálculo usa el % vigente. Para congelar el histórico cuando se cambie un %,
-- se puede agregar service_requests.courier_pct y llenarlo al entregar.

-- Porcentajes vigentes para que la app del conductor muestre "lo que ganas" y no el precio completo.
CREATE OR REPLACE FUNCTION public.porcentajes_conductor()
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT coalesce(jsonb_object_agg(service_type, courier_pct), '{"*":70}'::jsonb) FROM public.comisiones_servicio;
$$;
GRANT EXECUTE ON FUNCTION public.porcentajes_conductor() TO anon, authenticated;
