CREATE TABLE IF NOT EXISTS public.push_suscripciones (
    endpoint text NOT NULL,
    referencia text NOT NULL,
    p256dh text NOT NULL,
    auth text NOT NULL,
    creado timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (endpoint, referencia)
);
CREATE INDEX IF NOT EXISTS push_suscripciones_ref_idx ON public.push_suscripciones (referencia);
ALTER TABLE public.push_suscripciones ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.push_suscripciones FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.push_suscripciones TO service_role;

CREATE OR REPLACE FUNCTION public.trg_push_pedido() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_titulo text;
BEGIN
    IF TG_OP = 'UPDATE' AND OLD.status IS NOT DISTINCT FROM NEW.status THEN RETURN NEW; END IF;
    v_titulo := CASE NEW.status
        WHEN 'requested' THEN 'Pedido confirmado'
        WHEN 'assigned' THEN 'Tu domiciliario va a recoger'
        WHEN 'picked_up' THEN 'Pedido recogido'
        WHEN 'in_progress' THEN 'Tu pedido va en camino'
        WHEN 'delivered' THEN '¡Pedido entregado!'
        WHEN 'cancelled' THEN 'Pedido cancelado'
    END;
    IF v_titulo IS NULL THEN RETURN NEW; END IF;
    PERFORM public.avisar_domix('push-aviso', jsonb_build_object('referencia', NEW.tracking_code, 'titulo', v_titulo,
        'cuerpo', NEW.tracking_code || ' · ' || coalesce(NEW.dropoff_address, ''), 'url', '/seguimiento/' || NEW.tracking_code));
    IF NEW.status = 'requested' AND NEW.courier_id IS NULL THEN
        PERFORM public.avisar_domix('push-aviso', jsonb_build_object(
            'referencia', CASE WHEN NEW.service_type = 'taxi' THEN 'conductores:taxi' ELSE 'conductores:reparto' END,
            'titulo', 'Nuevo servicio disponible',
            'cuerpo', coalesce(NEW.pickup_address, '') || ' → ' || coalesce(NEW.dropoff_address, ''), 'url', '/'));
    END IF;
    RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_push_pedido ON public.service_requests;
CREATE TRIGGER trg_push_pedido AFTER INSERT OR UPDATE OF status ON public.service_requests
    FOR EACH ROW EXECUTE FUNCTION public.trg_push_pedido();

CREATE OR REPLACE FUNCTION public.trg_push_cali_reserva() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_titulo text;
BEGIN
    IF NEW.codigo IS NULL OR (TG_OP = 'UPDATE' AND OLD.estado IS NOT DISTINCT FROM NEW.estado) THEN RETURN NEW; END IF;
    v_titulo := CASE NEW.estado
        WHEN 'confirmada' THEN 'Puesto confirmado'
        WHEN 'trasladada' THEN 'Te cambiamos de salida'
        WHEN 'abordado' THEN 'Buen viaje'
        WHEN 'cancelada' THEN 'Reserva cancelada'
    END;
    IF v_titulo IS NULL THEN RETURN NEW; END IF;
    PERFORM public.avisar_domix('push-aviso', jsonb_build_object('referencia', NEW.codigo, 'titulo', v_titulo,
        'cuerpo', 'Ticket ' || NEW.codigo || ' · puesto ' || NEW.puesto_numero, 'url', '/cali/ticket'));
    RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_push_cali_reserva ON public.cali_reservas;
CREATE TRIGGER trg_push_cali_reserva AFTER INSERT OR UPDATE OF estado ON public.cali_reservas
    FOR EACH ROW EXECUTE FUNCTION public.trg_push_cali_reserva();

CREATE OR REPLACE FUNCTION public.trg_push_cali_salida() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_titulo text; r record;
BEGIN
    IF OLD.estado IS NOT DISTINCT FROM NEW.estado THEN RETURN NEW; END IF;
    v_titulo := CASE NEW.estado
        WHEN 'lista_para_salir' THEN 'Tu viaje está listo para salir'
        WHEN 'en_ruta' THEN 'Tu viaje va en camino'
        WHEN 'completada' THEN 'Llegaste a tu destino'
        WHEN 'cancelada' THEN 'La salida se canceló'
    END;
    IF v_titulo IS NULL THEN RETURN NEW; END IF;
    FOR r IN SELECT codigo FROM public.cali_reservas WHERE salida_id = NEW.id AND codigo IS NOT NULL AND estado IN ('confirmada', 'abordado') LOOP
        PERFORM public.avisar_domix('push-aviso', jsonb_build_object('referencia', r.codigo, 'titulo', v_titulo,
            'cuerpo', NEW.origen || ' → ' || NEW.destino || ' · placa ' || NEW.placa, 'url', '/cali/ticket'));
    END LOOP;
    RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_push_cali_salida ON public.cali_salidas;
CREATE TRIGGER trg_push_cali_salida AFTER UPDATE OF estado ON public.cali_salidas
    FOR EACH ROW EXECUTE FUNCTION public.trg_push_cali_salida();
