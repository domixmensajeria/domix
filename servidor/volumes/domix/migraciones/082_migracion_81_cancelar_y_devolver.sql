-- Cancelar un pedido desde la app y devolver sin que nadie tenga que acordarse.
BEGIN;

-- Lo que de verdad entró por un pedido: saldo descontado más pagos en línea aprobados.
CREATE OR REPLACE FUNCTION public.pedido_pagado(p_id uuid) RETURNS numeric
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT coalesce((SELECT sum(-monto) FROM public.wallet_cliente_movimientos WHERE service_id = p_id AND tipo = 'pago_servicio'), 0)
         + coalesce((SELECT sum(monto) FROM public.pagos_servicio_wompi WHERE request_id = p_id AND estado = 'aprobada'), 0)
         - coalesce((SELECT sum(monto) FROM public.wallet_cliente_movimientos WHERE service_id = p_id AND tipo = 'reembolso'), 0);
$$;

CREATE OR REPLACE FUNCTION public.devolver_a_saldo(p_pedido public.service_requests, p_monto numeric, p_motivo text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_tel text := public.norm_tel(p_pedido.contact_phone);
BEGIN
    IF coalesce(p_monto, 0) <= 0 OR length(coalesce(v_tel, '')) < 10 THEN RETURN; END IF;
    INSERT INTO public.client_wallets (phone10, nombre, saldo, updated_at)
    VALUES (v_tel, p_pedido.contact_name, p_monto, now())
    ON CONFLICT (phone10) DO UPDATE SET saldo = public.client_wallets.saldo + excluded.saldo, updated_at = now();
    INSERT INTO public.wallet_cliente_movimientos (phone10, tipo, monto, motivo, referencia, service_id, leido)
    VALUES (v_tel, 'reembolso', p_monto, p_motivo, p_pedido.tracking_code, p_pedido.id, false);
END $$;

-- Sin repartidor: se devuelve todo al instante. Con repartidor: el equipo decide cuánto y recibe el aviso.
CREATE OR REPLACE FUNCTION public.trg_devolver_cancelado() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_pago numeric;
BEGIN
    IF NEW.status <> 'cancelled' OR OLD.status IN ('cancelled', 'delivered') THEN RETURN NEW; END IF;
    v_pago := public.pedido_pagado(NEW.id);
    IF v_pago <= 0 THEN RETURN NEW; END IF;
    IF OLD.courier_id IS NULL AND OLD.status IN ('requested', 'pending_verification', 'pending_payment') THEN
        PERFORM public.devolver_a_saldo(NEW, v_pago, 'Devolución del pedido cancelado');
    ELSE
        PERFORM public.avisar_domix('aviso-equipo', jsonb_build_object('titulo', 'Devolución por revisar: ' || NEW.tracking_code, 'ruta', '/pedidos',
            'datos', jsonb_build_array(jsonb_build_array('Cliente', NEW.contact_name), jsonb_build_array('Celular', NEW.contact_phone),
                     jsonb_build_array('Pagó', v_pago::text), jsonb_build_array('Iba en', OLD.status))));
    END IF;
    RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_devolver_cancelado ON public.service_requests;
CREATE TRIGGER trg_devolver_cancelado AFTER UPDATE OF status ON public.service_requests
    FOR EACH ROW EXECUTE FUNCTION public.trg_devolver_cancelado();

-- Un pago que llega cuando el pedido ya se canceló, o que se hizo dos veces, queda como saldo.
CREATE OR REPLACE FUNCTION public.wompi_acreditar_servicio(p_reference text, p_tx text, p_centavos bigint, p_aprobada boolean) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.pagos_servicio_wompi; r public.service_requests; v_antes numeric; v_saldo boolean := false;
BEGIN
    SELECT * INTO p FROM public.pagos_servicio_wompi WHERE reference = p_reference FOR UPDATE;
    IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'referencia_desconocida'); END IF;
    IF p.estado = 'aprobada' OR (p.estado <> 'pendiente' AND NOT p_aprobada) THEN
        RETURN jsonb_build_object('ok', true, 'omitido', 'ya_resuelta');
    END IF;
    IF NOT p_aprobada THEN
        UPDATE public.pagos_servicio_wompi SET estado = 'rechazada', wompi_tx = p_tx, resuelta_at = now() WHERE id = p.id;
        RETURN jsonb_build_object('ok', true, 'estado', 'rechazada');
    END IF;
    IF p_centavos <> (p.monto * 100)::bigint THEN RETURN jsonb_build_object('ok', false, 'error', 'monto_no_coincide'); END IF;
    SELECT * INTO r FROM public.service_requests WHERE id = p.request_id FOR UPDATE;
    v_antes := public.pedido_pagado(r.id);
    UPDATE public.pagos_servicio_wompi SET estado = 'aprobada', wompi_tx = p_tx, resuelta_at = now() WHERE id = p.id;
    IF r.status = 'cancelled' OR v_antes >= r.price THEN
        v_saldo := true;
        PERFORM public.devolver_a_saldo(r, p.monto, CASE WHEN r.status = 'cancelled' THEN 'Pago de un pedido ya cancelado' ELSE 'Pago repetido del pedido' END);
    ELSE
        UPDATE public.service_requests SET payment_method = 'transfer',
               status = CASE WHEN status = 'pending_payment' THEN 'requested' ELSE status END WHERE id = r.id;
    END IF;
    RETURN jsonb_build_object('ok', true, 'estado', 'aprobada', 'request_id', p.request_id, 'a_saldo', v_saldo);
END $$;

-- El cliente cancela mientras nadie haya aceptado; después lo atiende soporte.
CREATE OR REPLACE FUNCTION public.cliente_cancelar_pedido(p_codigo text, p_phone text, p_token text DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.service_requests; v_pago numeric;
BEGIN
    SELECT * INTO r FROM public.service_requests WHERE tracking_code = lower(trim(coalesce(p_codigo, ''))) FOR UPDATE;
    IF NOT FOUND OR length(coalesce(public.norm_tel(p_phone), '')) < 10 OR public.norm_tel(p_phone) <> public.norm_tel(r.contact_phone) THEN
        PERFORM pg_sleep(0.5);
        RETURN jsonb_build_object('ok', false, 'error', 'Solo puede cancelar quien hizo el pedido.');
    END IF;
    IF public.verificacion_real_aplica(p_phone) AND NOT coalesce(public.dispositivo_verificado(p_phone, p_token), false) THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Confirma tu celular para cancelar.', 'verificar', true);
    END IF;
    IF r.status = 'cancelled' THEN RETURN jsonb_build_object('ok', true, 'repetido', true); END IF;
    IF r.courier_id IS NOT NULL OR r.status NOT IN ('requested', 'pending_verification', 'pending_payment') THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Ya lo aceptó un repartidor. Escríbenos y lo resolvemos.', 'soporte', true);
    END IF;
    v_pago := public.pedido_pagado(r.id);
    UPDATE public.service_requests SET status = 'cancelled' WHERE id = r.id;
    RETURN jsonb_build_object('ok', true, 'devuelto', greatest(0, v_pago));
END $$;

-- El precio mínimo ya no confía en la distancia del celular: nunca menos que la línea recta entre los dos puntos.
DO $m$
DECLARE d text; n text;
BEGIN
    d := pg_get_functiondef('public.crear_solicitud(jsonb)'::regprocedure);
    n := replace(d, E'IF r.service_type = ''taxi'' THEN\n    piso', E'IF r.pickup_lat IS NOT NULL AND r.pickup_lon IS NOT NULL AND r.dropoff_lat IS NOT NULL AND r.dropoff_lon IS NOT NULL THEN\n    r.distance_km := greatest(coalesce(r.distance_km, 0), round((6371 * 2 * asin(least(1, sqrt(\n      power(sin(radians((r.dropoff_lat - r.pickup_lat) / 2)), 2) + cos(radians(r.pickup_lat)) * cos(radians(r.dropoff_lat))\n      * power(sin(radians((r.dropoff_lon - r.pickup_lon) / 2)), 2)))))::numeric, 2));\n  END IF;\n\n  IF r.service_type = ''taxi'' THEN\n    piso');
    IF n = d THEN RAISE EXCEPTION 'crear_solicitud sin cambio'; END IF;
    EXECUTE n;
END $m$;

REVOKE ALL ON FUNCTION public.pedido_pagado(uuid), public.devolver_a_saldo(public.service_requests, numeric, text),
    public.trg_devolver_cancelado(), public.wompi_acreditar_servicio(text, text, bigint, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.wompi_acreditar_servicio(text, text, bigint, boolean) TO service_role;
REVOKE ALL ON FUNCTION public.cliente_cancelar_pedido(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cliente_cancelar_pedido(text, text, text) TO anon, authenticated, service_role;
COMMIT;
NOTIFY pgrst, 'reload schema';
