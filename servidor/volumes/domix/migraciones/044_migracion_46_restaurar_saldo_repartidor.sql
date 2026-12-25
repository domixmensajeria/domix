-- saldo_repartidor había perdido su control de acceso en una migración posterior a la 14:
-- cualquiera podía leer el saldo de un conductor. Solo el propio conductor o el admin.
CREATE OR REPLACE FUNCTION public.saldo_repartidor(p_courier_id uuid)
RETURNS TABLE (ganado numeric, retirado numeric, pendiente numeric, disponible numeric, entregas integer)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF NOT (public.domix_rol() = 'admin' OR (public.domix_rol() = 'courier' AND public.domix_uid() = p_courier_id)) THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;
    RETURN QUERY SELECT * FROM public.saldo_repartidor_impl(p_courier_id);
END $$;
GRANT EXECUTE ON FUNCTION public.saldo_repartidor(uuid) TO anon, authenticated;
