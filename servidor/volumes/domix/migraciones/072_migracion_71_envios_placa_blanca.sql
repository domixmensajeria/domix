-- Placa blanca también lleva mandados, domicilios y paquetes. Sus viajes de pasajeros siguen aparte y sin cambios.
BEGIN;
CREATE OR REPLACE FUNCTION public.courier_atiende(p_id uuid, p_servicio text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT CASE
        WHEN EXISTS (SELECT 1 FROM public.vehicles v WHERE v.courier_id = p_id AND v.vehicle_type = 'taxi') THEN p_servicio = 'taxi'
        ELSE p_servicio IN ('domicilio', 'mensajeria', 'mandado', 'encomienda')
    END;
$$;

-- Paquetes a Cali (o de Cali) que nadie ha tomado. Sin nombres ni celulares hasta tomarlos.
CREATE OR REPLACE FUNCTION public.cali_encomiendas_libres() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF public.domix_rol() IS DISTINCT FROM 'courier' OR NOT EXISTS (SELECT 1 FROM public.vehicles v
        WHERE v.courier_id = public.domix_uid() AND v.is_active AND v.vehicle_type IN ('placa_blanca', 'camioneta_platon')) THEN RETURN '[]'::jsonb; END IF;
    RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('id', e.id, 'tipo_ruta', e.tipo_ruta, 'articulo', e.descripcion_paquete,
            'recogida', e.direccion_recogida, 'entrega', e.direccion_entrega, 'largo_cm', e.largo_cm, 'alto_cm', e.alto_cm, 'ancho_cm', e.ancho_cm,
            'peso_kg', e.peso_kg, 'tarifa', e.tarifa_envio, 'pago_conductor', e.pago_conductor) ORDER BY e.created_at)
        FROM public.cali_encomiendas e WHERE e.conductor_id IS NULL AND e.estado NOT IN ('por_verificar', 'entregada', 'cancelada', 'en_transito', 'recolectada')
          AND e.created_at > now() - interval '10 days'), '[]'::jsonb);
END $$;

CREATE OR REPLACE FUNCTION public.cali_tomar_encomienda(p_id bigint) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF public.domix_rol() IS DISTINCT FROM 'courier' OR NOT EXISTS (SELECT 1 FROM public.vehicles v
        WHERE v.courier_id = public.domix_uid() AND v.is_active AND v.vehicle_type IN ('placa_blanca', 'camioneta_platon')) THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;
    UPDATE public.cali_encomiendas SET conductor_id = public.domix_uid()
     WHERE id = p_id AND conductor_id IS NULL AND estado NOT IN ('por_verificar', 'entregada', 'cancelada', 'en_transito', 'recolectada');
    IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'Ese paquete ya lo tomó otro conductor.'); END IF;
    RETURN jsonb_build_object('ok', true);
END $$;

CREATE OR REPLACE FUNCTION public.trg_encomienda_viva() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF TG_OP = 'UPDATE' AND OLD.estado IS NOT DISTINCT FROM NEW.estado AND OLD.conductor_id IS NOT DISTINCT FROM NEW.conductor_id THEN RETURN NEW; END IF;
    PERFORM public.avisar_domix('en-vivo', jsonb_build_object('refs', jsonb_build_array('panel', 'conductores:cali', coalesce('conductor:' || NEW.conductor_id, 'panel'))));
    IF NEW.conductor_id IS NULL AND NEW.estado NOT IN ('por_verificar', 'entregada', 'cancelada') AND (TG_OP = 'INSERT' OR OLD.estado = 'por_verificar') THEN
        PERFORM public.avisar_domix('push-aviso', jsonb_build_object('referencia', 'conductores:cali',
            'titulo', 'Paquete ' || CASE WHEN NEW.tipo_ruta = 'enviar_a_cali' THEN 'a Cali' ELSE 'a Buenaventura' END || ', ganas $' || replace(to_char(coalesce(NEW.pago_conductor, 0), 'FM999,999,999'), ',', '.'),
            'cuerpo', left(coalesce(NEW.descripcion_paquete, ''), 70), 'url', '/envios'));
    END IF;
    RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_encomienda_viva ON public.cali_encomiendas;
CREATE TRIGGER trg_encomienda_viva AFTER INSERT OR UPDATE OF estado, conductor_id ON public.cali_encomiendas FOR EACH ROW EXECUTE FUNCTION public.trg_encomienda_viva();

REVOKE ALL ON FUNCTION public.cali_encomiendas_libres(), public.cali_tomar_encomienda(bigint), public.trg_encomienda_viva() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cali_encomiendas_libres(), public.cali_tomar_encomienda(bigint) TO anon, authenticated;
COMMIT;
NOTIFY pgrst, 'reload schema';
