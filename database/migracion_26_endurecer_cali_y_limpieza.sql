-- ==============================================================================
-- MIGRACIÓN 26: ENDURECER CALI Y LIMPIEZA
--
-- * liquidar_playero no verificaba rol (cualquiera podía marcar comisiones como pagadas)
--   y su monto por defecto ($10.000) ya no cabe en el rango permitido ($5.000–$8.000).
-- * auth_verificaciones_email (códigos de correo, flujo viejo) estaba abierta al público.
-- * Solo conductores con vehículo de placa blanca pueden recibir salidas a Cali, y solo
--   conductores con camioneta de platón pueden recibir encomiendas intermunicipales.
-- ==============================================================================

-- ---------- liquidar_playero: solo admin, monto dentro del rango -----------------
DROP FUNCTION IF EXISTS public.liquidar_playero(bigint, text, numeric);
CREATE OR REPLACE FUNCTION public.liquidar_playero(p_salida_id bigint, p_playero_nombre text, p_monto numeric DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    s public.cali_salidas;
BEGIN
    IF coalesce(public.domix_rol(), '') <> 'admin' THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;

    SELECT * INTO s FROM public.cali_salidas WHERE id = p_salida_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Salida no encontrada'; END IF;
    IF coalesce(p_monto, s.comision_playero) NOT BETWEEN 5000 AND 8000 THEN
        RAISE EXCEPTION 'La comisión del playero debe estar entre $5.000 y $8.000' USING errcode = '22023';
    END IF;

    UPDATE public.cali_salidas
       SET playero_nombre = COALESCE(nullif(trim(p_playero_nombre), ''), playero_nombre),
           comision_playero = COALESCE(p_monto, comision_playero),
           comision_playero_pagada = true
     WHERE id = p_salida_id;

    RETURN jsonb_build_object('success', true, 'salida_id', p_salida_id, 'playero', p_playero_nombre,
        'comision_liquidada', COALESCE(p_monto, s.comision_playero), 'fecha', now());
END;
$$;
GRANT EXECUTE ON FUNCTION public.liquidar_playero(bigint, text, numeric) TO anon, authenticated;

-- ---------- Códigos de correo del flujo viejo: cerrados -------------------------
DROP POLICY IF EXISTS "Acceso abierto a verificaciones email" ON public.auth_verificaciones_email;
DROP POLICY IF EXISTS verif_email_admin ON public.auth_verificaciones_email;
CREATE POLICY verif_email_admin ON public.auth_verificaciones_email FOR ALL
    USING (public.domix_rol() = 'admin') WITH CHECK (public.domix_rol() = 'admin');

-- ---------- Quién puede recibir qué en Cali -------------------------------------
CREATE OR REPLACE FUNCTION public.cali_validar_conductor_salida()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NEW.conductor_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM public.vehicles v WHERE v.courier_id = NEW.conductor_id AND v.vehicle_type = 'placa_blanca') THEN
        RAISE EXCEPTION 'Solo los conductores con vehículo de placa blanca pueden llevar viajes a Cali' USING errcode = '22023';
    END IF;
    RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_cali_conductor_salida ON public.cali_salidas;
CREATE TRIGGER trg_cali_conductor_salida BEFORE INSERT OR UPDATE OF conductor_id ON public.cali_salidas
    FOR EACH ROW EXECUTE FUNCTION public.cali_validar_conductor_salida();

CREATE OR REPLACE FUNCTION public.cali_validar_conductor_encomienda()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NEW.conductor_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM public.vehicles v WHERE v.courier_id = NEW.conductor_id AND v.vehicle_type = 'camioneta_platon') THEN
        RAISE EXCEPTION 'Solo los conductores con camioneta de platón pueden llevar encomiendas a Buenaventura' USING errcode = '22023';
    END IF;
    RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_cali_conductor_encomienda ON public.cali_encomiendas;
CREATE TRIGGER trg_cali_conductor_encomienda BEFORE INSERT OR UPDATE OF conductor_id ON public.cali_encomiendas
    FOR EACH ROW EXECUTE FUNCTION public.cali_validar_conductor_encomienda();

-- Lista de conductores elegibles para el panel (placa blanca y platón), solo admin
CREATE OR REPLACE FUNCTION public.cali_conductores_elegibles()
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF coalesce(public.domix_rol(), '') <> 'admin' THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;
    RETURN coalesce((
        SELECT jsonb_agg(jsonb_build_object(
            'id', p.id, 'nombre', trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')),
            'telefono', p.phone_number, 'activo', p.is_active,
            'tipos', (SELECT jsonb_agg(DISTINCT v.vehicle_type) FROM public.vehicles v
                       WHERE v.courier_id = p.id AND v.vehicle_type IN ('placa_blanca', 'camioneta_platon')),
            'placas', (SELECT jsonb_agg(v.plate) FROM public.vehicles v
                        WHERE v.courier_id = p.id AND v.vehicle_type IN ('placa_blanca', 'camioneta_platon'))
        ) ORDER BY p.first_name)
        FROM public.profiles p
        WHERE p.role = 'courier' AND EXISTS (
            SELECT 1 FROM public.vehicles v WHERE v.courier_id = p.id AND v.vehicle_type IN ('placa_blanca', 'camioneta_platon'))
    ), '[]'::jsonb);
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_conductores_elegibles() TO anon, authenticated;
