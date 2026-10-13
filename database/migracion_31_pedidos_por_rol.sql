-- 31. Cada conductor ve y toma solo los pedidos de su tipo de transporte
--
--   taxi                         → solo servicios de taxi
--   moto / bicicleta / a pie     → mensajería, encomiendas, domicilios y mandados (no taxi)
--   placa blanca / platón        → ninguno en la ciudad (solo Viajes a Cali; ya lo cubre courier_solo_intermunicipal)
--   sin vehículo registrado      → lo mismo que moto (el caso histórico)

CREATE OR REPLACE FUNCTION public.courier_atiende(p_id uuid, p_servicio text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
    SELECT CASE
        WHEN public.courier_solo_intermunicipal(p_id) THEN false
        WHEN EXISTS (SELECT 1 FROM public.vehicles v WHERE v.courier_id = p_id AND v.vehicle_type = 'taxi') THEN p_servicio = 'taxi'
        ELSE p_servicio <> 'taxi'
    END;
$$;
GRANT EXECUTE ON FUNCTION public.courier_atiende(uuid, text) TO anon, authenticated;

DROP POLICY IF EXISTS sr_courier_leer ON public.service_requests;
CREATE POLICY sr_courier_leer ON public.service_requests FOR SELECT
    USING (public.domix_rol() = 'courier' AND (
        courier_id = public.domix_uid()
        OR (status = 'requested' AND public.courier_atiende(public.domix_uid(), service_type))
    ));

DROP POLICY IF EXISTS sr_courier_actualizar ON public.service_requests;
CREATE POLICY sr_courier_actualizar ON public.service_requests FOR UPDATE
    USING (public.domix_rol() = 'courier' AND (
        courier_id = public.domix_uid()
        OR (status = 'requested' AND courier_id IS NULL AND public.courier_atiende(public.domix_uid(), service_type))
    ))
    WITH CHECK (public.domix_rol() = 'courier' AND courier_id = public.domix_uid());
