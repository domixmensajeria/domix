-- Viajes a Cali día a día: turnos cada 35 minutos, solo hoy y mañana, precio por franja
-- (primeros 15 min, siguientes 10 y últimos 10) y puesto que se puede pedir aunque falte conductor.
BEGIN;

UPDATE public.app_config
   SET value = (value::jsonb || '{"cada":35,"tramos":[{"desde":20,"precio":60000},{"desde":10,"precio":65000},{"desde":0,"precio":75000}]}')::text
 WHERE key = 'cali_tablero';
ALTER TABLE public.cali_salidas ALTER COLUMN precio_por_puesto SET DEFAULT 60000, ALTER COLUMN comision_playero SET DEFAULT 6000;

CREATE OR REPLACE FUNCTION public.cali_en_agenda(p_hora timestamptz) RETURNS boolean
LANGUAGE sql STABLE SET search_path = public AS $$
    SELECT p_hora > now() AND (p_hora AT TIME ZONE 'America/Bogota')::date <= (now() AT TIME ZONE 'America/Bogota')::date + 1;
$$;

-- El conductor solo toma turnos de hoy o mañana.
DO $m$
DECLARE d text; n text;
BEGIN
    d := pg_get_functiondef('public.cali_ponerme_disponible(text,timestamptz,int)'::regprocedure);
    n := replace(replace(d, 'generate_series(0, 2)', 'generate_series(0, 1)'),
                 'v_hora < now() OR v_hora > now() + interval ''15 days''', 'NOT public.cali_en_agenda(v_hora)');
    IF n = d OR n NOT LIKE '%cali_en_agenda%' OR n NOT LIKE '%generate_series(0, 1)%' THEN RAISE EXCEPTION 'cali_ponerme_disponible sin cambio'; END IF;
    EXECUTE n;
END $m$;

-- Solicitud de puesto en un turno que todavía no tiene conductor.
ALTER TABLE public.cali_intereses
    ADD COLUMN IF NOT EXISTS hora timestamptz,
    ADD COLUMN IF NOT EXISTS aviso_tramo int;

DO $m$
DECLARE d text; n text;
BEGIN
    d := pg_get_functiondef('public.cali_avisarme(jsonb)'::regprocedure);
    n := replace(d, 'v_codigo text;', 'v_codigo text;
    v_hora timestamptz := CASE WHEN p->>''hora'' ~ ''^\d{4}-\d{2}-\d{2}T'' THEN (p->>''hora'')::timestamptz END;');
    n := replace(n, 'v_fecha > v_hoy + 30 THEN', 'v_fecha > v_hoy + 1 OR (v_hora IS NOT NULL AND (NOT public.cali_en_agenda(v_hora)
       OR NOT public.cali_es_bloque(v_hora) OR (v_hora AT TIME ZONE ''America/Bogota'')::date <> v_fecha)) THEN');
    n := replace(n, 'Elige un día de este mes.', 'Elige una salida de hoy o de mañana.');
    n := replace(n, 'personas, nombre, telefono)', 'personas, nombre, telefono, hora)');
    n := replace(n, 'v_personas, v_nombre, v_tel)', 'v_personas, v_nombre, v_tel, v_hora)');
    n := replace(n, 'nombre = excluded.nombre', 'nombre = excluded.nombre, hora = excluded.hora');
    IF (length(n) - length(replace(n, 'v_hora', ''))) / 6 < 6 OR n NOT LIKE '%hora = excluded.hora%' OR n LIKE '%v_hoy + 30%' THEN
        RAISE EXCEPTION 'cali_avisarme sin cambio';
    END IF;
    EXECUTE n;
END $m$;

-- El conductor ve en qué turnos hay gente esperando; nunca quiénes son.
CREATE OR REPLACE FUNCTION public.cali_demanda()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF coalesce(public.domix_rol(), '') NOT IN ('courier', 'admin', 'coordinador', 'despachador') THEN RETURN '[]'::jsonb; END IF;
    RETURN coalesce((
        SELECT jsonb_agg(jsonb_build_object('origen', origen, 'fecha', fecha, 'hora', hora, 'personas', n) ORDER BY fecha, hora)
          FROM (SELECT origen, fecha, hora, sum(personas) AS n FROM public.cali_intereses
                 WHERE avisado_at IS NULL AND fecha >= (now() AT TIME ZONE 'America/Bogota')::date AND (hora IS NULL OR hora > now())
                 GROUP BY origen, fecha, hora) d
    ), '[]'::jsonb);
END $$;

-- Al tomarse un turno se avisa a quien pidió esa hora (o una vecina), con su puesto ya marcado.
CREATE OR REPLACE FUNCTION public.trg_cali_avisar_interesados() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record;
BEGIN
    IF NEW.estado NOT IN ('en_turno', 'programada') THEN RETURN NEW; END IF;
    FOR r IN
        UPDATE public.cali_intereses SET avisado_at = now(), salida_id = NEW.id
         WHERE id IN (SELECT id FROM public.cali_intereses
                       WHERE avisado_at IS NULL AND origen = NEW.origen
                         AND fecha = (NEW.hora_programada AT TIME ZONE 'America/Bogota')::date
                         AND (hora IS NULL OR abs(extract(epoch FROM hora - NEW.hora_programada)) <= 70 * 60)
                       ORDER BY (hora IS NOT DISTINCT FROM NEW.hora_programada) DESC, creado_at LIMIT 40)
        RETURNING id, codigo, puesto
    LOOP
        PERFORM public.avisar_domix('notificar-viaje', jsonb_build_object('cali_interes_id', r.id));
        PERFORM public.avisar_domix('push-aviso', jsonb_build_object('referencia', r.codigo,
            'titulo', 'Ya hay carro a ' || NEW.destino,
            'cuerpo', 'Sale ' || to_char(NEW.hora_programada AT TIME ZONE 'America/Bogota', 'DD/MM HH12:MI AM') || '. Aparta tu puesto.',
            'url', '/cali?de=' || NEW.origen || '&salida=' || NEW.id || coalesce('&puesto=' || r.puesto, '')));
    END LOOP;
    RETURN NEW;
END $$;

-- Aviso corto antes de cada subida, solo a quien pidió puesto y aún no compra.
CREATE OR REPLACE FUNCTION public.cali_avisar_subidas() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record;
BEGIN
    FOR r IN
        WITH t AS (SELECT (x->>'desde')::int AS desde, (SELECT min((y->>'precio')::numeric) FROM jsonb_array_elements(c.value::jsonb->'tramos') y
                            WHERE (y->>'desde')::int < (x->>'desde')::int) AS nuevo
                     FROM public.app_config c, jsonb_array_elements(c.value::jsonb->'tramos') x
                    WHERE c.key = 'cali_tablero' AND (x->>'desde')::int > 0)
        UPDATE public.cali_intereses i SET aviso_tramo = t.desde
          FROM public.cali_salidas s, t
         WHERE s.id = i.salida_id AND i.aviso_tramo IS DISTINCT FROM t.desde
           AND s.estado IN ('programada', 'en_turno', 'esperando_cupo', 'lista_para_salir')
           AND extract(epoch FROM s.hora_programada - now()) / 60 BETWEEN t.desde AND t.desde + 4
           AND (SELECT count(*) FROM public.cali_reservas c WHERE c.salida_id = s.id AND c.estado IN ('por_verificar', 'confirmada', 'abordado')) < s.puestos_totales
           AND NOT EXISTS (SELECT 1 FROM public.cali_reservas c WHERE c.salida_id = s.id AND c.estado <> 'cancelada'
                              AND public.norm_tel(c.pasajero_telefono) = i.telefono)
        RETURNING i.codigo, i.puesto, s.id AS salida, s.origen, s.destino, t.nuevo
    LOOP
        PERFORM public.avisar_domix('push-aviso', jsonb_build_object('referencia', r.codigo,
            'titulo', 'Tu puesto a ' || r.destino || ' está por subir',
            'cuerpo', 'En unos minutos pasa a $' || replace(to_char(r.nuevo, 'FM999,999'), ',', '.') || '.',
            'url', '/cali?de=' || r.origen || '&salida=' || r.salida || coalesce('&puesto=' || r.puesto, '')));
    END LOOP;
END $$;
SELECT cron.schedule('cali_avisar_subidas', '* * * * *', 'SELECT public.cali_avisar_subidas()');

REVOKE ALL ON FUNCTION public.cali_avisar_subidas(), public.cali_en_agenda(timestamptz) FROM PUBLIC, anon, authenticated;
COMMIT;
NOTIFY pgrst, 'reload schema';
