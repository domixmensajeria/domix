-- Al aprobar la inscripción de un conductor se le manda el correo de bienvenida (Resend).
CREATE OR REPLACE FUNCTION public.notificar_conductor_aprobado()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE v_secret text;
BEGIN
    IF NEW.estado = 'aprobada' AND OLD.estado IS DISTINCT FROM 'aprobada' AND NEW.email IS NOT NULL THEN
        SELECT value INTO v_secret FROM public.app_config WHERE key = 'webhook_secret';
        IF v_secret IS NOT NULL THEN
            PERFORM net.http_post(
                url := 'https://pwgofasontumxgzahuph.supabase.co/functions/v1/notificar-conductor',
                headers := jsonb_build_object('Content-Type', 'application/json', 'x-domix-secret', v_secret),
                body := jsonb_build_object('solicitud_id', NEW.id),
                timeout_milliseconds := 5000);
        END IF;
    END IF;
    RETURN NEW;
EXCEPTION WHEN OTHERS THEN
    RETURN NEW; -- un fallo de correo nunca debe impedir aprobar
END $$;

DROP TRIGGER IF EXISTS trg_notificar_conductor_aprobado ON public.solicitudes_conductor;
CREATE TRIGGER trg_notificar_conductor_aprobado AFTER UPDATE OF estado ON public.solicitudes_conductor
    FOR EACH ROW EXECUTE FUNCTION public.notificar_conductor_aprobado();
