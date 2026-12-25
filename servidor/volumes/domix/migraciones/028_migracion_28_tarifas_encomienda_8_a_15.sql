-- ==============================================================================
-- MIGRACIÓN 28: ENCOMIENDAS ENTRE $8.000 Y $15.000 (PRECIOS PROMEDIO DE TURAPP)
--
-- Referencia de Turapp para paquetes: sobre $6.900, caja pequeña $9.900, caja grande $14.900.
-- Domix: pequeño $8.900 · mediano $9.900 · grande $12.900 · platón $14.900.
-- El administrador puede ajustarlos, pero siempre dentro de $8.000–$15.000
-- (se redondea a $100 para conservar terminaciones como $9.900).
-- ==============================================================================

UPDATE public.app_config SET value = '8900'  WHERE key = 'encomienda_precio_pequeno';
UPDATE public.app_config SET value = '9900'  WHERE key = 'encomienda_precio_mediano';
UPDATE public.app_config SET value = '12900' WHERE key = 'encomienda_precio_grande';
UPDATE public.app_config SET value = '14900' WHERE key = 'encomienda_precio_platon';

CREATE OR REPLACE FUNCTION public.cali_tarifas_encomienda()
RETURNS jsonb
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
    SELECT jsonb_build_object(
        'pequeno', coalesce((SELECT value::numeric FROM public.app_config WHERE key = 'encomienda_precio_pequeno'), 8900),
        'mediano', coalesce((SELECT value::numeric FROM public.app_config WHERE key = 'encomienda_precio_mediano'), 9900),
        'grande',  coalesce((SELECT value::numeric FROM public.app_config WHERE key = 'encomienda_precio_grande'), 12900),
        'platon',  coalesce((SELECT value::numeric FROM public.app_config WHERE key = 'encomienda_precio_platon'), 14900)
    );
$$;
GRANT EXECUTE ON FUNCTION public.cali_tarifas_encomienda() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.cali_guardar_tarifas_encomienda(p jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    t text;
    v numeric;
BEGIN
    IF coalesce(public.domix_rol(), '') <> 'admin' THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;
    FOREACH t IN ARRAY ARRAY['pequeno', 'mediano', 'grande', 'platon'] LOOP
        v := nullif(p->>t, '')::numeric;
        IF v IS NULL OR v < 8000 OR v > 15000 THEN
            RAISE EXCEPTION 'La tarifa "%" debe estar entre $8.000 y $15.000', t USING errcode = '22023';
        END IF;
        UPDATE public.app_config SET value = (round(v / 100) * 100)::text WHERE key = 'encomienda_precio_' || t;
    END LOOP;
    RETURN public.cali_tarifas_encomienda();
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_guardar_tarifas_encomienda(jsonb) TO anon, authenticated;
