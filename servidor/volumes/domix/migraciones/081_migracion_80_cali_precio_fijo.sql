-- Viajes a Cali: un solo precio por puesto, a cualquier hora. Se cambia desde el panel.
BEGIN;

UPDATE public.app_config
   SET value = (value::jsonb || '{"tramos":[{"desde":0,"precio":70000}]}')::text
 WHERE key = 'cali_tablero';
ALTER TABLE public.cali_salidas ALTER COLUMN precio_por_puesto SET DEFAULT 70000, ALTER COLUMN comision_playero SET DEFAULT 7000;
-- Lo ya comprado conserva su precio (cali_reservas.precio); cambian las salidas que aún no parten.
UPDATE public.cali_salidas SET precio_por_puesto = 70000 WHERE hora_programada > now();

CREATE OR REPLACE FUNCTION public.cali_guardar_config(p jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_cada int := (p->>'cada')::int; v_precio numeric := (p->>'precio')::numeric;
BEGIN
    IF coalesce(public.domix_rol(), '') <> 'admin' THEN RAISE EXCEPTION 'no autorizado' USING errcode = '42501'; END IF;
    IF coalesce(p->>'inicio', '') !~ '^([01]\d|2[0-3]):[0-5]\d$' OR coalesce(p->>'fin', '') !~ '^([01]\d|2[0-3]):[0-5]\d$'
       OR p->>'inicio' >= p->>'fin' OR v_cada IS NULL OR v_cada NOT BETWEEN 15 AND 240 THEN
        RAISE EXCEPTION 'Revisa el horario' USING errcode = '22023';
    END IF;
    IF v_precio IS NULL OR v_precio NOT BETWEEN 20000 AND 300000 OR v_precio <> round(v_precio) THEN
        RAISE EXCEPTION 'El precio debe estar entre $20.000 y $300.000' USING errcode = '22023';
    END IF;
    UPDATE public.app_config SET value = jsonb_build_object('inicio', p->>'inicio', 'fin', p->>'fin', 'cada', v_cada,
        'tramos', jsonb_build_array(jsonb_build_object('desde', 0, 'precio', v_precio)))::text WHERE key = 'cali_tablero';
    UPDATE public.cali_salidas SET precio_por_puesto = v_precio WHERE hora_programada > now();
    RETURN public.cali_config();
END $$;

-- Sin subidas de precio ya no hay de qué avisar.
SELECT cron.unschedule('cali_avisar_subidas');
DROP FUNCTION public.cali_avisar_subidas();
COMMIT;
NOTIFY pgrst, 'reload schema';
