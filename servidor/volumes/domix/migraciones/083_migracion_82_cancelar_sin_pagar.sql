-- Un pedido sin confirmar o sin pagar se cancela con su código y su celular; lo ya confirmado pide el celular verificado.
BEGIN;
CREATE OR REPLACE FUNCTION public.cliente_cancelar_pedido(p_codigo text, p_phone text, p_token text DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.service_requests; v_pago numeric;
BEGIN
    SELECT * INTO r FROM public.service_requests WHERE tracking_code = lower(trim(coalesce(p_codigo, ''))) FOR UPDATE;
    IF NOT FOUND OR length(coalesce(public.norm_tel(p_phone), '')) < 10 OR public.norm_tel(p_phone) <> public.norm_tel(r.contact_phone) THEN
        PERFORM pg_sleep(0.5);
        RETURN jsonb_build_object('ok', false, 'error', 'Solo puede cancelar quien hizo el pedido.');
    END IF;
    IF r.status = 'requested' AND public.verificacion_real_aplica(p_phone) AND NOT coalesce(public.dispositivo_verificado(p_phone, p_token), false) THEN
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
COMMIT;
NOTIFY pgrst, 'reload schema';
