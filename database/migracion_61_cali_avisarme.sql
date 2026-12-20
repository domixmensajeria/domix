-- "Avísame cuando haya carro": lista de espera de Viajes a Cali.
-- Aditiva. Guarda el interés del pasajero y, al publicarse una salida de ese día, avisa una sola vez.
BEGIN;

CREATE TABLE IF NOT EXISTS public.cali_intereses (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo text NOT NULL UNIQUE,
    origen text NOT NULL CHECK (origen IN ('Buenaventura', 'Cali')),
    fecha date NOT NULL,
    franja text NOT NULL DEFAULT 'cualquiera' CHECK (franja IN ('manana', 'tarde', 'cualquiera')),
    puesto smallint CHECK (puesto BETWEEN 1 AND 11),
    personas smallint NOT NULL DEFAULT 1 CHECK (personas BETWEEN 1 AND 4),
    nombre text NOT NULL,
    telefono text NOT NULL,
    creado_at timestamptz NOT NULL DEFAULT now(),
    avisado_at timestamptz,
    salida_id bigint REFERENCES public.cali_salidas(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS cali_intereses_pendientes_idx ON public.cali_intereses (origen, fecha) WHERE avisado_at IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS cali_intereses_uno_por_dia_idx ON public.cali_intereses (telefono, origen, fecha) WHERE avisado_at IS NULL;
ALTER TABLE public.cali_intereses ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.cali_intereses FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.cali_intereses TO service_role;

CREATE OR REPLACE FUNCTION public.cali_avisarme(p jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_nombre text := left(regexp_replace(trim(coalesce(p->>'nombre', '')), '\s+', ' ', 'g'), 80);
    v_tel text := public.norm_tel(p->>'telefono');
    v_origen text := p->>'origen';
    v_franja text := coalesce(p->>'franja', 'cualquiera');
    v_puesto smallint := CASE WHEN p->>'puesto' ~ '^([1-9]|1[01])$' THEN (p->>'puesto')::smallint END;
    v_personas smallint := CASE WHEN p->>'personas' ~ '^[1-4]$' THEN (p->>'personas')::smallint ELSE 1 END;
    v_hoy date := (now() AT TIME ZONE 'America/Bogota')::date;
    v_fecha date;
    v_codigo text;
BEGIN
    IF length(v_nombre) < 2 THEN RETURN jsonb_build_object('ok', false, 'error', 'Escribe tu nombre.'); END IF;
    IF v_tel IS NULL OR v_tel !~ '^3[0-9]{9}$' THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Escribe un celular colombiano de 10 dígitos.');
    END IF;
    IF v_origen IS NULL OR v_origen NOT IN ('Buenaventura', 'Cali') OR v_franja NOT IN ('manana', 'tarde', 'cualquiera') THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Revisa la ruta y la hora.');
    END IF;
    IF coalesce(p->>'fecha', '') !~ '^\d{4}-\d{2}-\d{2}$' THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Elige el día del viaje.');
    END IF;
    v_fecha := (p->>'fecha')::date;
    IF v_fecha < v_hoy OR v_fecha > v_hoy + 30 THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Elige un día de este mes.');
    END IF;
    -- Frena abusos: pocas solicitudes abiertas por celular y un tope por hora en total.
    IF (SELECT count(*) FROM public.cali_intereses
         WHERE telefono = v_tel AND avisado_at IS NULL AND fecha >= v_hoy
           AND NOT (origen = v_origen AND fecha = v_fecha)) >= 5
       OR (SELECT count(*) FROM public.cali_intereses WHERE creado_at > now() - interval '1 hour') >= 200 THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Ya tienes varios avisos pedidos. Escríbenos por WhatsApp.');
    END IF;

    INSERT INTO public.cali_intereses (codigo, origen, fecha, franja, puesto, personas, nombre, telefono)
    VALUES ('AV-' || upper(substr(md5(gen_random_uuid()::text), 1, 8)), v_origen, v_fecha, v_franja, v_puesto, v_personas, v_nombre, v_tel)
    ON CONFLICT (telefono, origen, fecha) WHERE avisado_at IS NULL
    DO UPDATE SET franja = excluded.franja, puesto = excluded.puesto, personas = excluded.personas, nombre = excluded.nombre
    RETURNING codigo INTO v_codigo;
    RETURN jsonb_build_object('ok', true, 'codigo', v_codigo);
EXCEPTION WHEN datetime_field_overflow OR invalid_datetime_format THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Elige el día del viaje.');
END $$;

-- El conductor solo ve cuántas personas esperan por día; nunca quiénes son.
CREATE OR REPLACE FUNCTION public.cali_demanda()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF coalesce(public.domix_rol(), '') NOT IN ('courier', 'admin', 'coordinador', 'despachador') THEN
        RETURN '[]'::jsonb;
    END IF;
    RETURN coalesce((
        SELECT jsonb_agg(jsonb_build_object('origen', origen, 'fecha', fecha, 'personas', n) ORDER BY fecha)
          FROM (SELECT origen, fecha, sum(personas) AS n FROM public.cali_intereses
                 WHERE avisado_at IS NULL AND fecha >= (now() AT TIME ZONE 'America/Bogota')::date
                 GROUP BY origen, fecha) d
    ), '[]'::jsonb);
END $$;

-- Lista con datos de contacto, solo para el equipo de Domix.
CREATE OR REPLACE FUNCTION public.cali_intereses_lista()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF coalesce(public.domix_rol(), '') NOT IN ('admin', 'coordinador', 'despachador') THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;
    RETURN coalesce((
        SELECT jsonb_agg(to_jsonb(x) ORDER BY x.fecha, x.creado_at)
          FROM (SELECT codigo, origen, fecha, franja, puesto, personas, nombre, telefono, creado_at, avisado_at
                  FROM public.cali_intereses
                 WHERE fecha >= (now() AT TIME ZONE 'America/Bogota')::date
                 ORDER BY fecha, creado_at LIMIT 200) x
    ), '[]'::jsonb);
END $$;

REVOKE ALL ON FUNCTION public.cali_avisarme(jsonb), public.cali_demanda(), public.cali_intereses_lista() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cali_avisarme(jsonb), public.cali_demanda(), public.cali_intereses_lista() TO anon, authenticated;

-- Al publicarse una salida se avisa a quienes la esperaban ese día.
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
                       ORDER BY creado_at LIMIT 40)
        RETURNING id, codigo
    LOOP
        PERFORM public.avisar_domix('notificar-viaje', jsonb_build_object('cali_interes_id', r.id));
        PERFORM public.avisar_domix('push-aviso', jsonb_build_object('referencia', r.codigo,
            'titulo', 'Ya hay carro a ' || NEW.destino,
            'cuerpo', 'Sale ' || to_char(NEW.hora_programada AT TIME ZONE 'America/Bogota', 'DD/MM HH12:MI AM') || '. Aparta tu puesto.',
            'url', '/cali'));
    END LOOP;
    RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_cali_avisar_interesados ON public.cali_salidas;
CREATE TRIGGER trg_cali_avisar_interesados AFTER INSERT ON public.cali_salidas
    FOR EACH ROW EXECUTE FUNCTION public.trg_cali_avisar_interesados();

COMMIT;
NOTIFY pgrst, 'reload schema';
