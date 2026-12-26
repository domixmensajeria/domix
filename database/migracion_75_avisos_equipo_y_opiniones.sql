-- Cada formulario avisa por correo al equipo, y las opiniones reales se pueden mostrar en las páginas.
BEGIN;

CREATE OR REPLACE FUNCTION public.trg_aviso_equipo() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE j jsonb := to_jsonb(NEW); t text; d jsonb; u text := '/'; e text;
BEGIN
    IF TG_TABLE_NAME = 'service_requests' THEN
        -- Un pedido avisa una sola vez: cuando ya está listo para buscar repartidor.
        IF NEW.status <> 'requested' OR (TG_OP = 'UPDATE' AND OLD.status NOT IN ('pending_payment', 'pending_verification')) THEN RETURN NEW; END IF;
        t := 'Pedido nuevo: ' || NEW.service_type; u := '/pedidos';
        d := jsonb_build_array(jsonb_build_array('Código', NEW.tracking_code), jsonb_build_array('Cliente', NEW.contact_name), jsonb_build_array('Celular', NEW.contact_phone), jsonb_build_array('Recoge en', NEW.pickup_address), jsonb_build_array('Entrega en', NEW.dropoff_address), jsonb_build_array('Detalle', NEW.description), jsonb_build_array('Valor', NEW.price::text));
    ELSIF TG_TABLE_NAME = 'cuentas_empresa' THEN
        IF NEW.profile_id IS NULL THEN RETURN NEW; END IF;
        t := 'Empresa nueva: ' || NEW.nombre_comercio; u := '/empresas';
        d := jsonb_build_array(jsonb_build_array('Contacto', NEW.contacto_nombre), jsonb_build_array('Celular', NEW.telefono), jsonb_build_array('Correo', NEW.correo), jsonb_build_array('NIT', NEW.nit_o_doc), jsonb_build_array('Ciudad', NEW.ciudad), jsonb_build_array('Vende', NEW.nicho));
    ELSIF TG_TABLE_NAME = 'empresa_ingresos' THEN
        SELECT nombre_comercio INTO e FROM public.cuentas_empresa WHERE id = NEW.empresa_id;
        t := jsonb_array_length(NEW.cajas) || ' cajas para la bodega de ' || NEW.bodega; u := '/empresas';
        d := jsonb_build_array(jsonb_build_array('Empresa', e), jsonb_build_array('Código', NEW.codigo), jsonb_build_array('Día', NEW.fecha::text), jsonb_build_array('Cómo llegan', CASE NEW.modo WHEN 'llevo' THEN 'Las lleva la empresa' ELSE 'Hay que recogerlas' END), jsonb_build_array('Recoger en', NEW.direccion));
    ELSIF TG_TABLE_NAME = 'empresa_despachos' THEN
        SELECT nombre_comercio INTO e FROM public.cuentas_empresa WHERE id = NEW.empresa_id;
        t := 'Envío por empacar de ' || e; u := '/empresas';
        d := jsonb_build_array(jsonb_build_array('Código', NEW.codigo), jsonb_build_array('Recibe', NEW.destinatario), jsonb_build_array('Celular', NEW.telefono), jsonb_build_array('Dirección', NEW.direccion || ', ' || NEW.ciudad), jsonb_build_array('Empaque', NEW.empaque), jsonb_build_array('Nota', NEW.nota));
    ELSIF TG_TABLE_NAME = 'entregas_masivas' THEN
        t := NEW.cantidad_unidades || ' entregas de ' || NEW.nombre_comercio; u := '/masiva';
        d := jsonb_build_array(jsonb_build_array('Código', NEW.codigo), jsonb_build_array('Contacto', NEW.contacto_nombre), jsonb_build_array('Celular', NEW.telefono), jsonb_build_array('Recoger en', NEW.direccion_recogida), jsonb_build_array('Día', NEW.fecha_programada::text), jsonb_build_array('Carga', NEW.descripcion_carga), jsonb_build_array('Total', NEW.total_estimado::text));
    ELSIF TG_TABLE_NAME = 'solicitudes_conductor' THEN
        t := 'Quiere trabajar con Domix: ' || NEW.nombre; u := '/solicitudes';
        d := jsonb_build_array(jsonb_build_array('Ticket', NEW.ticket), jsonb_build_array('Vehículo', replace(NEW.tipo, '_', ' ')), jsonb_build_array('Celular', NEW.telefono), jsonb_build_array('Correo', NEW.email));
    ELSIF TG_TABLE_NAME = 'soporte_casos' THEN
        t := 'Soporte: ' || NEW.asunto; u := '/soporte/' || NEW.codigo;
        d := jsonb_build_array(jsonb_build_array('Caso', NEW.codigo), jsonb_build_array('Escribe', NEW.nombre || ' (' || NEW.autor_rol || ')'), jsonb_build_array('Celular', NEW.phone10), jsonb_build_array('Sobre', NEW.categoria), jsonb_build_array('Referencia', NEW.referencia));
    ELSIF TG_TABLE_NAME = 'cali_encomiendas' THEN
        t := 'Paquete ' || CASE NEW.tipo_ruta WHEN 'enviar_a_cali' THEN 'a Cali' ELSE 'a Buenaventura' END; u := '/cali';
        d := jsonb_build_array(jsonb_build_array('Envía', NEW.remitente_nombre), jsonb_build_array('Celular', NEW.remitente_telefono), jsonb_build_array('Recoger en', NEW.direccion_recogida), jsonb_build_array('Entregar en', NEW.direccion_entrega), jsonb_build_array('Paquete', NEW.descripcion_paquete), jsonb_build_array('Valor', NEW.tarifa_envio::text));
    ELSIF TG_TABLE_NAME = 'cali_intereses' THEN
        t := 'Quiere viajar desde ' || NEW.origen; u := '/cali';
        d := jsonb_build_array(jsonb_build_array('Pasajero', NEW.nombre), jsonb_build_array('Celular', NEW.telefono), jsonb_build_array('Día', NEW.fecha::text), jsonb_build_array('Personas', NEW.personas::text));
    ELSIF TG_TABLE_NAME = 'cali_reservas' THEN
        t := 'Reserva a Cali: ' || (j->>'codigo'); u := '/cali';
        d := jsonb_build_array(jsonb_build_array('Pasajero', j->>'pasajero_nombre'), jsonb_build_array('Celular', j->>'pasajero_telefono'), jsonb_build_array('Puesto', j->>'puesto'), jsonb_build_array('Estado', j->>'estado'));
    END IF;
    PERFORM public.avisar_domix('aviso-equipo', jsonb_build_object('titulo', t, 'datos', d, 'ruta', u));
    RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW; -- un aviso jamás frena un formulario
END $$;
REVOKE ALL ON FUNCTION public.trg_aviso_equipo() FROM PUBLIC, anon, authenticated;
DO $$ DECLARE t text; BEGIN
    FOREACH t IN ARRAY ARRAY['cuentas_empresa', 'empresa_ingresos', 'empresa_despachos', 'entregas_masivas', 'solicitudes_conductor', 'soporte_casos', 'cali_encomiendas', 'cali_intereses', 'cali_reservas'] LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS aviso_equipo ON public.%I; CREATE TRIGGER aviso_equipo AFTER INSERT ON public.%I FOR EACH ROW EXECUTE FUNCTION public.trg_aviso_equipo()', t, t);
    END LOOP;
END $$;
DROP TRIGGER IF EXISTS aviso_equipo ON public.service_requests;
CREATE TRIGGER aviso_equipo AFTER INSERT OR UPDATE OF status ON public.service_requests FOR EACH ROW EXECUTE FUNCTION public.trg_aviso_equipo();

-- ── Opiniones: solo de entregas reales, con permiso del cliente y aprobadas por el equipo ──
ALTER TABLE public.calificaciones_servicio
    ADD COLUMN IF NOT EXISTS permite boolean NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS visible boolean NOT NULL DEFAULT false;
DROP FUNCTION IF EXISTS public.calificar_servicio(text, int, text);
CREATE OR REPLACE FUNCTION public.calificar_servicio(p_codigo text, p_estrellas int, p_comentario text DEFAULT NULL, p_permite boolean DEFAULT false) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s public.service_requests;
BEGIN
    SELECT * INTO s FROM public.service_requests WHERE tracking_code = p_codigo;
    IF NOT FOUND OR s.status <> 'delivered' THEN RAISE EXCEPTION 'Podrás calificar cuando el servicio esté entregado' USING errcode = '22023'; END IF;
    IF p_estrellas IS NULL OR p_estrellas NOT BETWEEN 1 AND 5 THEN RAISE EXCEPTION 'Elige de 1 a 5 estrellas' USING errcode = '22023'; END IF;
    INSERT INTO public.calificaciones_servicio (request_id, courier_id, estrellas, comentario, permite)
    VALUES (s.id, s.courier_id, p_estrellas, nullif(left(trim(coalesce(p_comentario, '')), 280), ''), coalesce(p_permite, false)) ON CONFLICT (request_id) DO NOTHING;
    IF NOT FOUND THEN RETURN jsonb_build_object('ok', true, 'repetida', true); END IF;
    IF s.courier_id IS NOT NULL THEN
        UPDATE public.courier_profiles SET rating = (SELECT round(avg(estrellas)::numeric, 1) FROM public.calificaciones_servicio WHERE courier_id = s.courier_id) WHERE id = s.courier_id;
    END IF;
    RETURN jsonb_build_object('ok', true);
END $$;
CREATE OR REPLACE FUNCTION public.opiniones_publicas() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT jsonb_build_object('total', (SELECT count(*) FROM public.calificaciones_servicio), 'promedio', (SELECT round(avg(estrellas), 1) FROM public.calificaciones_servicio),
        'opiniones', coalesce((SELECT jsonb_agg(jsonb_build_object('nombre', split_part(trim(o.contact_name), ' ', 1), 'servicio', o.service_type, 'estrellas', o.estrellas, 'texto', o.comentario, 'fecha', o.created_at::date) ORDER BY o.created_at DESC)
            FROM (SELECT c.*, r.contact_name, r.service_type FROM public.calificaciones_servicio c JOIN public.service_requests r ON r.id = c.request_id WHERE c.visible AND c.permite AND c.comentario IS NOT NULL ORDER BY c.created_at DESC LIMIT 12) o), '[]'::jsonb));
$$;
CREATE OR REPLACE FUNCTION public.opiniones_panel() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF NOT public.es_equipo() THEN RAISE EXCEPTION 'no autorizado' USING errcode = '42501'; END IF;
    RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('id', o.request_id, 'nombre', o.contact_name, 'servicio', o.service_type, 'estrellas', o.estrellas, 'texto', o.comentario, 'permite', o.permite, 'visible', o.visible, 'fecha', o.created_at) ORDER BY o.created_at DESC)
        FROM (SELECT c.*, r.contact_name, r.service_type FROM public.calificaciones_servicio c JOIN public.service_requests r ON r.id = c.request_id ORDER BY c.created_at DESC LIMIT 200) o), '[]'::jsonb);
END $$;
CREATE OR REPLACE FUNCTION public.opinion_mostrar(p_id uuid, p_visible boolean) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF NOT public.es_equipo() THEN RAISE EXCEPTION 'no autorizado' USING errcode = '42501'; END IF;
    UPDATE public.calificaciones_servicio SET visible = p_visible WHERE request_id = p_id AND (permite OR NOT p_visible);
    RETURN jsonb_build_object('ok', FOUND);
END $$;
REVOKE ALL ON FUNCTION public.calificar_servicio(text, int, text, boolean), public.opiniones_publicas(), public.opiniones_panel(), public.opinion_mostrar(uuid, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.calificar_servicio(text, int, text, boolean), public.opiniones_publicas(), public.opiniones_panel(), public.opinion_mostrar(uuid, boolean) TO anon, authenticated, service_role;
COMMIT;
NOTIFY pgrst, 'reload schema';
