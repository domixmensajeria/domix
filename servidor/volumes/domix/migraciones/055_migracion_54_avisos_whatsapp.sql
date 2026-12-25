-- Avisos por WhatsApp en todo el ciclo del servicio.
-- 1) Los disparadores anteriores llamaban al proyecto antiguo de supabase.co; ahora van a la API de Domix.
-- 2) Se agregan los avisos que ninguna parte disparaba: pedido confirmado, repartidor asignado,
--    recogido, reserva a Cali confirmada, encomienda a Cali y retiro resuelto.
-- NO se aplica sola: ejecutar en la base de producción tras desplegar la API.
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

CREATE OR REPLACE FUNCTION public.avisar_domix(p_funcion text, p_body jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE v_secret text;
BEGIN
    SELECT value INTO v_secret FROM public.app_config WHERE key = 'webhook_secret';
    IF v_secret IS NULL THEN RETURN; END IF;
    PERFORM net.http_post(
        url := 'https://api.domixmensajeria.com/functions/v1/' || p_funcion,
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-domix-secret', v_secret),
        body := p_body, timeout_milliseconds := 8000);
EXCEPTION WHEN OTHERS THEN
    RETURN;  -- un aviso jamás debe frenar la operación
END $$;
REVOKE EXECUTE ON FUNCTION public.avisar_domix(text, jsonb) FROM PUBLIC, anon, authenticated;

-- Pedidos urbanos: confirmado → asignado → en camino → entregado
CREATE OR REPLACE FUNCTION public.trg_avisos_pedido() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_evento text;
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.status = 'requested' THEN v_evento := 'confirmado'; END IF;
    ELSIF OLD.status IS DISTINCT FROM NEW.status THEN
        v_evento := CASE
            WHEN NEW.status = 'requested' AND OLD.status = 'pending_verification' THEN 'confirmado'
            WHEN NEW.status = 'assigned' THEN 'asignado'
            WHEN NEW.status = 'picked_up' THEN 'tracking'
            WHEN NEW.status = 'delivered' THEN 'entregado'
        END;
    END IF;
    IF v_evento IS NOT NULL THEN
        PERFORM public.avisar_domix('notificar-viaje', jsonb_build_object('request_id', NEW.id, 'evento', v_evento));
    END IF;
    RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_notificar_viaje_entregado ON public.service_requests;
DROP TRIGGER IF EXISTS trg_avisos_pedido ON public.service_requests;
CREATE TRIGGER trg_avisos_pedido AFTER INSERT OR UPDATE OF status ON public.service_requests
    FOR EACH ROW EXECUTE FUNCTION public.trg_avisos_pedido();

-- Cali (puestos y encomiendas)
CREATE OR REPLACE FUNCTION public.trg_avisos_cali_alta() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF TG_TABLE_NAME = 'cali_reservas' THEN
        IF NEW.estado = 'confirmada' AND (TG_OP = 'INSERT' OR OLD.estado IS DISTINCT FROM 'confirmada') THEN
            PERFORM public.avisar_domix('notificar-viaje', jsonb_build_object('cali_reserva_id', NEW.id));
        END IF;
    ELSIF NEW.estado <> 'por_verificar' AND (TG_OP = 'INSERT' OR OLD.estado IS DISTINCT FROM NEW.estado) THEN
        PERFORM public.avisar_domix('notificar-viaje', jsonb_build_object('cali_encomienda_id', NEW.id));
    END IF;
    RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_avisos_reserva_cali ON public.cali_reservas;
CREATE TRIGGER trg_avisos_reserva_cali AFTER INSERT OR UPDATE OF estado ON public.cali_reservas
    FOR EACH ROW EXECUTE FUNCTION public.trg_avisos_cali_alta();
-- La encomienda ya avisa en cada cambio, incluida la entrega: se retira el disparador anterior.
DROP TRIGGER IF EXISTS trg_aviso_fin_encomienda ON public.cali_encomiendas;
DROP TRIGGER IF EXISTS trg_avisos_encomienda_cali ON public.cali_encomiendas;
CREATE TRIGGER trg_avisos_encomienda_cali AFTER INSERT OR UPDATE OF estado ON public.cali_encomiendas
    FOR EACH ROW EXECUTE FUNCTION public.trg_avisos_cali_alta();

-- Cierre de salida a Cali (misma lógica de la migración 43, con la URL correcta)
CREATE OR REPLACE FUNCTION public.trg_aviso_fin_cali() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF NEW.estado = 'completada' AND OLD.estado IS DISTINCT FROM 'completada' THEN
        PERFORM public.avisar_domix('notificar-viaje', jsonb_build_object('cali_salida_id', NEW.id));
    END IF;
    RETURN NEW;
END $$;

-- Conductor aprobado (correo y WhatsApp)
CREATE OR REPLACE FUNCTION public.notificar_conductor_aprobado() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF NEW.estado = 'aprobada' AND OLD.estado IS DISTINCT FROM 'aprobada' THEN
        PERFORM public.avisar_domix('notificar-conductor', jsonb_build_object('solicitud_id', NEW.id));
    END IF;
    RETURN NEW;
END $$;

-- Retiro resuelto
CREATE OR REPLACE FUNCTION public.trg_aviso_retiro() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF OLD.status IS DISTINCT FROM NEW.status THEN
        PERFORM public.avisar_domix('notificar-viaje', jsonb_build_object('payout_id', NEW.id));
    END IF;
    RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_aviso_retiro ON public.payouts;
CREATE TRIGGER trg_aviso_retiro AFTER UPDATE OF status ON public.payouts
    FOR EACH ROW EXECUTE FUNCTION public.trg_aviso_retiro();
