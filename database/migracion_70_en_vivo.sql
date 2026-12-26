-- Todas las apps se enteran al instante: cada cambio avisa por un canal en vivo (sin datos personales,
-- solo «algo cambió») y los conductores reciben los avisos que les faltaban.
BEGIN;

CREATE OR REPLACE FUNCTION public.trg_en_vivo() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    f jsonb := to_jsonb(NEW); a jsonb := CASE WHEN TG_OP = 'UPDATE' THEN to_jsonb(OLD) END; refs text[] := ARRAY['panel'];
BEGIN
    IF TG_TABLE_NAME = 'service_requests' THEN
        IF a IS NOT NULL AND a->>'status' IS NOT DISTINCT FROM f->>'status' AND a->>'courier_id' IS NOT DISTINCT FROM f->>'courier_id'
           AND a->>'price' IS NOT DISTINCT FROM f->>'price' THEN RETURN NEW; END IF;
        refs := refs || (f->>'tracking_code');
        IF f->>'status' = 'requested' OR a->>'status' = 'requested' THEN refs := refs || 'conductores:reparto'::text; END IF;
        IF f->>'courier_id' IS NOT NULL THEN refs := refs || ('conductor:' || (f->>'courier_id')); END IF;
        IF a->>'courier_id' IS NOT NULL AND a->>'courier_id' IS DISTINCT FROM f->>'courier_id' THEN refs := refs || ('conductor:' || (a->>'courier_id')); END IF;
    ELSIF TG_TABLE_NAME = 'cali_reservas' THEN
        refs := refs || 'cali'::text || coalesce(f->>'codigo', 'cali')
             || coalesce((SELECT 'conductor:' || conductor_id FROM public.cali_salidas WHERE id = (f->>'salida_id')::bigint AND conductor_id IS NOT NULL), 'cali');
    ELSIF TG_TABLE_NAME = 'cali_salidas' THEN
        refs := refs || 'cali'::text || 'conductores:cali'::text || coalesce('conductor:' || (f->>'conductor_id'), 'cali')
             || ARRAY(SELECT codigo FROM public.cali_reservas WHERE salida_id = (f->>'id')::bigint AND codigo IS NOT NULL AND estado <> 'cancelada')
             || ARRAY(SELECT codigo FROM public.cali_intereses WHERE salida_id = (f->>'id')::bigint AND cancelado_at IS NULL);
    ELSIF TG_TABLE_NAME = 'cali_intereses' THEN
        refs := refs || 'conductores:cali'::text || (f->>'codigo');
    END IF;
    PERFORM public.avisar_domix('en-vivo', jsonb_build_object('refs', to_jsonb(refs)));
    RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.trg_en_vivo() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_en_vivo ON public.service_requests;
CREATE TRIGGER trg_en_vivo AFTER INSERT OR UPDATE OF status, courier_id, price ON public.service_requests FOR EACH ROW EXECUTE FUNCTION public.trg_en_vivo();
DROP TRIGGER IF EXISTS trg_en_vivo ON public.cali_reservas;
CREATE TRIGGER trg_en_vivo AFTER INSERT OR UPDATE OF estado, puesto_numero, salida_id ON public.cali_reservas FOR EACH ROW EXECUTE FUNCTION public.trg_en_vivo();
DROP TRIGGER IF EXISTS trg_en_vivo ON public.cali_salidas;
CREATE TRIGGER trg_en_vivo AFTER INSERT OR UPDATE OF estado, conductor_id ON public.cali_salidas FOR EACH ROW EXECUTE FUNCTION public.trg_en_vivo();
DROP TRIGGER IF EXISTS trg_en_vivo ON public.cali_intereses;
CREATE TRIGGER trg_en_vivo AFTER INSERT OR UPDATE OF hora, puesto, cancelado_at ON public.cali_intereses FOR EACH ROW EXECUTE FUNCTION public.trg_en_vivo();
DROP TRIGGER IF EXISTS trg_en_vivo ON public.solicitudes_conductor;
CREATE TRIGGER trg_en_vivo AFTER INSERT OR UPDATE OF estado ON public.solicitudes_conductor FOR EACH ROW EXECUTE FUNCTION public.trg_en_vivo();

-- Alguien pidió puesto y no hay carro: les suena a los conductores de placa blanca.
CREATE OR REPLACE FUNCTION public.trg_push_interes() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF NEW.avisado_at IS NULL AND NEW.hora > now() AND (TG_OP = 'INSERT' OR NEW.hora IS DISTINCT FROM OLD.hora) THEN
        PERFORM public.avisar_domix('push-aviso', jsonb_build_object('referencia', 'conductores:cali',
            'titulo', 'Hay un pasajero esperando carro',
            'cuerpo', 'Desde ' || NEW.origen || ', ' || CASE WHEN (NEW.hora AT TIME ZONE 'America/Bogota')::date = (now() AT TIME ZONE 'America/Bogota')::date THEN 'hoy ' ELSE 'mañana ' END
                      || to_char(NEW.hora AT TIME ZONE 'America/Bogota', 'FMHH12:MI AM') || '. Toma el turno.', 'url', '/cali/programar'));
    END IF;
    RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_push_interes ON public.cali_intereses;
CREATE TRIGGER trg_push_interes AFTER INSERT OR UPDATE OF hora ON public.cali_intereses FOR EACH ROW EXECUTE FUNCTION public.trg_push_interes();

-- El panel le asigna un servicio a alguien, o se cancela uno que ya llevaba.
CREATE OR REPLACE FUNCTION public.trg_push_repartidor() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF NEW.courier_id IS NOT NULL AND NEW.status = 'assigned' AND NEW.courier_id IS DISTINCT FROM OLD.courier_id
       AND NEW.courier_id IS DISTINCT FROM public.domix_uid() THEN
        PERFORM public.avisar_domix('push-aviso', jsonb_build_object('referencia', 'conductor:' || NEW.courier_id,
            'titulo', 'Te asignaron un servicio', 'cuerpo', coalesce(NEW.pickup_address, '') || ' → ' || coalesce(NEW.dropoff_address, ''), 'url', '/home/entrega'));
    END IF;
    IF OLD.courier_id IS NOT NULL AND ((NEW.status = 'cancelled' AND OLD.status IN ('assigned', 'picked_up', 'in_progress'))
       OR (NEW.courier_id IS DISTINCT FROM OLD.courier_id AND OLD.status IN ('assigned', 'picked_up', 'in_progress'))) THEN
        PERFORM public.avisar_domix('push-aviso', jsonb_build_object('referencia', 'conductor:' || OLD.courier_id,
            'titulo', 'Ese servicio ya no es tuyo', 'cuerpo', 'El pedido ' || NEW.tracking_code || ' se canceló o cambió de repartidor.', 'url', '/home'));
    END IF;
    RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_push_repartidor ON public.service_requests;
CREATE TRIGGER trg_push_repartidor AFTER UPDATE OF status, courier_id ON public.service_requests FOR EACH ROW EXECUTE FUNCTION public.trg_push_repartidor();
REVOKE ALL ON FUNCTION public.trg_push_interes(), public.trg_push_repartidor() FROM PUBLIC, anon, authenticated;

-- El aviso de pedido nuevo dice cuánto vale y qué es.
DO $m$
DECLARE d text; n text;
BEGIN
    d := pg_get_functiondef('public.trg_push_pedido()'::regprocedure);
    n := replace(d, '''titulo'', ''Nuevo servicio disponible''', '''titulo'', ''Pedido nuevo por $'' || replace(to_char(NEW.price, ''FM999,999,999''), '','', ''.'')');
    n := replace(n, '''cuerpo'', coalesce(NEW.pickup_address, '''') || '' → '' || coalesce(NEW.dropoff_address, ''''), ''url'', ''/''',
                    '''cuerpo'', left(coalesce(NEW.description, ''''), 70) || E''\n'' || coalesce(NEW.pickup_address, '''') || '' → '' || coalesce(NEW.dropoff_address, ''''), ''url'', ''/home/oferta?id='' || NEW.id');
    IF n = d OR n NOT LIKE '%home/oferta%' OR n NOT LIKE '%Pedido nuevo por%' THEN RAISE EXCEPTION 'trg_push_pedido sin cambio'; END IF;
    EXECUTE n;
END $m$;
COMMIT;
