-- ==============================================================================
-- MIGRACIÓN 42: SECUENCIAS DE CORREO (onboarding por rol)
--   * secuencia_correos: cola de correos programados (uno por paso). Idempotente por (email, rol, paso).
--   * correos_baja: quién pidió dejar de recibir consejos (los transaccionales no se afectan).
--   * Disparadores: inscripción en borrador -> recordatorios; inscripción aprobada -> días 1, 3, 7 y 14;
--     cliente con primer servicio -> días 3 y 10.
--   * pg_cron: cada hora llama a la función procesar-secuencias.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.secuencia_correos (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email       text NOT NULL,
    nombre      text,
    rol         text NOT NULL CHECK (rol IN ('taxi', 'placa_blanca', 'repartidor', 'cliente')),
    paso        text NOT NULL,
    ref         uuid,                       -- solicitud_conductor que originó la secuencia (si aplica)
    enviar_en   timestamptz NOT NULL,
    enviado_at  timestamptz,
    omitido     boolean NOT NULL DEFAULT false,
    baja_token  text NOT NULL DEFAULT replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
    created_at  timestamptz NOT NULL DEFAULT now(),
    UNIQUE (email, rol, paso)
);
CREATE INDEX IF NOT EXISTS secuencia_correos_pend_idx ON public.secuencia_correos (enviar_en) WHERE enviado_at IS NULL AND NOT omitido;
ALTER TABLE public.secuencia_correos ENABLE ROW LEVEL SECURITY;   -- solo funciones (service role)

CREATE TABLE IF NOT EXISTS public.correos_baja (
    email      text PRIMARY KEY,
    created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.correos_baja ENABLE ROW LEVEL SECURITY;

-- Programa los pasos de un rol. p_pasos: [{"paso":"dia1","dias":1}, ...]
CREATE OR REPLACE FUNCTION public.programar_secuencia(p_email text, p_nombre text, p_rol text, p_ref uuid, p_pasos jsonb)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE x jsonb;
BEGIN
    IF coalesce(btrim(p_email), '') = '' THEN RETURN; END IF;
    FOR x IN SELECT * FROM jsonb_array_elements(p_pasos) LOOP
        INSERT INTO public.secuencia_correos (email, nombre, rol, paso, ref, enviar_en)
        VALUES (lower(btrim(p_email)), p_nombre, p_rol, x->>'paso', p_ref, now() + ((x->>'dias')::numeric * interval '1 day'))
        ON CONFLICT (email, rol, paso) DO NOTHING;
    END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.rol_secuencia(p_tipo text) RETURNS text
LANGUAGE sql IMMUTABLE AS $$ SELECT CASE p_tipo WHEN 'taxi' THEN 'taxi' WHEN 'placa_blanca' THEN 'placa_blanca' ELSE 'repartidor' END $$;

-- Inscripción de conductor: recordatorios si queda a medias; secuencia completa al aprobarse
CREATE OR REPLACE FUNCTION public.trg_secuencia_conductor() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF NEW.email IS NULL OR btrim(NEW.email) = '' THEN RETURN NEW; END IF;
    IF NEW.estado = 'borrador' AND (TG_OP = 'INSERT' OR OLD.email IS DISTINCT FROM NEW.email) THEN
        PERFORM public.programar_secuencia(NEW.email, NEW.nombre, public.rol_secuencia(NEW.tipo), NEW.id,
            '[{"paso":"terminar_1","dias":1},{"paso":"terminar_2","dias":3}]'::jsonb);
    END IF;
    IF NEW.estado = 'aprobada' AND (TG_OP = 'INSERT' OR OLD.estado IS DISTINCT FROM 'aprobada') THEN
        PERFORM public.programar_secuencia(NEW.email, NEW.nombre, public.rol_secuencia(NEW.tipo), NEW.id,
            '[{"paso":"dia1","dias":1},{"paso":"dia3","dias":3},{"paso":"dia7","dias":7},{"paso":"dia14","dias":14}]'::jsonb);
    END IF;
    RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_secuencia_conductor ON public.solicitudes_conductor;
CREATE TRIGGER trg_secuencia_conductor AFTER INSERT OR UPDATE OF estado, email ON public.solicitudes_conductor
    FOR EACH ROW EXECUTE FUNCTION public.trg_secuencia_conductor();

-- Cliente: al terminar su primer servicio
CREATE OR REPLACE FUNCTION public.trg_secuencia_cliente() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF NEW.email IS NOT NULL AND NEW.primer_servicio_at IS NOT NULL AND OLD.primer_servicio_at IS NULL THEN
        PERFORM public.programar_secuencia(NEW.email, NEW.nombre, 'cliente', NULL,
            '[{"paso":"cliente_dia3","dias":3},{"paso":"cliente_dia10","dias":10}]'::jsonb);
    END IF;
    RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_secuencia_cliente ON public.clientes;
CREATE TRIGGER trg_secuencia_cliente AFTER UPDATE OF primer_servicio_at ON public.clientes
    FOR EACH ROW EXECUTE FUNCTION public.trg_secuencia_cliente();

-- Conductores ya aprobados con correo: reciben la secuencia desde hoy (los pasos ya pasados no aplican)
INSERT INTO public.secuencia_correos (email, nombre, rol, paso, ref, enviar_en)
SELECT lower(btrim(s.email)), s.nombre, public.rol_secuencia(s.tipo), p.paso, s.id, now() + (p.dias * interval '1 day')
FROM public.solicitudes_conductor s
CROSS JOIN (VALUES ('dia3', 1), ('dia7', 5), ('dia14', 12)) AS p(paso, dias)
WHERE s.estado = 'aprobada' AND s.email IS NOT NULL AND btrim(s.email) <> ''
ON CONFLICT (email, rol, paso) DO NOTHING;

-- Reloj: cada hora procesa lo vencido
CREATE EXTENSION IF NOT EXISTS pg_cron;
DO $$
DECLARE v_secret text;
BEGIN
    PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'procesar_secuencias';
    SELECT value INTO v_secret FROM public.app_config WHERE key = 'webhook_secret';
    PERFORM cron.schedule('procesar_secuencias', '7 * * * *', format(
        $c$select net.http_post(url := 'https://pwgofasontumxgzahuph.supabase.co/functions/v1/procesar-secuencias', headers := jsonb_build_object('Content-Type','application/json','x-domix-secret', %L), body := '{}'::jsonb, timeout_milliseconds := 20000)$c$, v_secret));
END $$;
