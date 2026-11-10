-- Correos al cliente cuando termina un servicio de Cali (si dejó su correo):
--   * encomienda -> estado 'entregada'
--   * viaje en puesto -> la salida pasa a 'completada' (un correo por pasajero)
-- Idempotente con aviso_fin_at. Reutiliza la función notificar-viaje.
ALTER TABLE public.cali_encomiendas ADD COLUMN IF NOT EXISTS aviso_fin_at timestamptz;
ALTER TABLE public.cali_reservas    ADD COLUMN IF NOT EXISTS aviso_fin_at timestamptz;

CREATE OR REPLACE FUNCTION public.trg_aviso_fin_cali() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE v_secret text; v_body jsonb;
BEGIN
    IF TG_TABLE_NAME = 'cali_encomiendas' THEN
        IF NEW.estado = 'entregada' AND OLD.estado IS DISTINCT FROM 'entregada' AND NEW.remitente_email IS NOT NULL THEN
            v_body := jsonb_build_object('cali_encomienda_id', NEW.id);
        END IF;
    ELSIF TG_TABLE_NAME = 'cali_salidas' THEN
        IF NEW.estado = 'completada' AND OLD.estado IS DISTINCT FROM 'completada' THEN
            v_body := jsonb_build_object('cali_salida_id', NEW.id);
        END IF;
    END IF;
    IF v_body IS NOT NULL THEN
        SELECT value INTO v_secret FROM public.app_config WHERE key = 'webhook_secret';
        IF v_secret IS NOT NULL THEN
            PERFORM net.http_post(
                url := 'https://pwgofasontumxgzahuph.supabase.co/functions/v1/notificar-viaje',
                headers := jsonb_build_object('Content-Type', 'application/json', 'x-domix-secret', v_secret),
                body := v_body, timeout_milliseconds := 8000);
        END IF;
    END IF;
    RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW;   -- un fallo de correo jamás debe impedir cerrar el servicio
END $$;

DROP TRIGGER IF EXISTS trg_aviso_fin_encomienda ON public.cali_encomiendas;
CREATE TRIGGER trg_aviso_fin_encomienda AFTER UPDATE OF estado ON public.cali_encomiendas
    FOR EACH ROW EXECUTE FUNCTION public.trg_aviso_fin_cali();

DROP TRIGGER IF EXISTS trg_aviso_fin_salida ON public.cali_salidas;
CREATE TRIGGER trg_aviso_fin_salida AFTER UPDATE OF estado ON public.cali_salidas
    FOR EACH ROW EXECUTE FUNCTION public.trg_aviso_fin_cali();
