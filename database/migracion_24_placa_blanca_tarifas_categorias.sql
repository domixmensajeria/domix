-- ==============================================================================
-- MIGRACIÓN 24: PLACA BLANCA SOLO INTERMUNICIPAL, TARIFAS Y COMISIÓN DEL PLAYERO,
--               ENCOMIENDAS EN CAMIONETA DE PLATÓN Y NUEVAS CATEGORÍAS
--
-- * Los conductores que solo tienen placa blanca o camioneta de platón NO ven ni
--   toman servicios urbanos (mensajería, domicilios, taxi…): solo el intermunicipal.
-- * Pasaje Buenaventura ⇄ Cali: estándar $70.000, se puede bajar a mano hasta $60.000.
-- * Comisión del playero (intermediario) por pasajero: entre $5.000 y $8.000,
--   por defecto $7.000 => al conductor le quedan $63.000 limpios con el pasaje estándar.
--   De ahí paga planilla de viaje, combustible y peajes (eso lo asume el conductor).
-- * Encomienda intermunicipal en camioneta de platón: se recoge en Cali y se entrega en
--   la dirección exacta que el cliente indica en Buenaventura.
-- * Categorías de conductor: taxi, placa blanca, motorratón, camioneta de platón, moto, bici.
-- * Confirmación del correo en la inscripción (interruptor app_config.registro_exige_correo).
-- ==============================================================================

-- ---------- Categorías -------------------------------------------------------
ALTER TABLE public.vehicles DROP CONSTRAINT IF EXISTS vehicles_vehicle_type_check;
ALTER TABLE public.vehicles ADD CONSTRAINT vehicles_vehicle_type_check
    CHECK (vehicle_type IN ('moto', 'bicicleta', 'a_pie', 'carro', 'taxi', 'placa_blanca', 'motorraton', 'camioneta_platon'));

ALTER TABLE public.solicitudes_conductor DROP CONSTRAINT IF EXISTS solicitudes_conductor_tipo_check;
ALTER TABLE public.solicitudes_conductor ADD CONSTRAINT solicitudes_conductor_tipo_check
    CHECK (tipo IN ('taxi', 'placa_blanca', 'motorraton', 'camioneta_platon', 'moto', 'bicicleta'));

-- Confirmación del correo en la inscripción
ALTER TABLE public.solicitudes_conductor
    ADD COLUMN IF NOT EXISTS email_confirmado boolean NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS email_codigo_hash text,
    ADD COLUMN IF NOT EXISTS email_codigo_exp timestamptz,
    ADD COLUMN IF NOT EXISTS email_intentos integer NOT NULL DEFAULT 0;

-- APAGADO hasta verificar el dominio en Resend: con el remitente de pruebas el correo solo
-- llega a la cuenta dueña de Resend y nadie podría inscribirse. Para exigirlo:
--   update public.app_config set value='on' where key='registro_exige_correo';
INSERT INTO public.app_config (key, value) VALUES ('registro_exige_correo', 'off')
ON CONFLICT (key) DO NOTHING;

-- ---------- Placa blanca / platón: solo intermunicipal ------------------------
CREATE OR REPLACE FUNCTION public.courier_solo_intermunicipal(p_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (SELECT 1 FROM public.vehicles v WHERE v.courier_id = p_id
                    AND v.vehicle_type IN ('placa_blanca', 'camioneta_platon'))
       AND NOT EXISTS (SELECT 1 FROM public.vehicles v WHERE v.courier_id = p_id
                    AND v.vehicle_type NOT IN ('placa_blanca', 'camioneta_platon'));
$$;

DROP POLICY IF EXISTS sr_courier_leer ON public.service_requests;
CREATE POLICY sr_courier_leer ON public.service_requests FOR SELECT
    USING (public.domix_rol() = 'courier' AND (
        courier_id = public.domix_uid()
        OR (status = 'requested' AND NOT public.courier_solo_intermunicipal(public.domix_uid()))
    ));

DROP POLICY IF EXISTS sr_courier_actualizar ON public.service_requests;
CREATE POLICY sr_courier_actualizar ON public.service_requests FOR UPDATE
    USING (public.domix_rol() = 'courier' AND (
        courier_id = public.domix_uid()
        OR (status = 'requested' AND courier_id IS NULL AND NOT public.courier_solo_intermunicipal(public.domix_uid()))
    ))
    WITH CHECK (public.domix_rol() = 'courier' AND courier_id = public.domix_uid());

-- ---------- Tarifas del pasaje y comisión del playero -------------------------
INSERT INTO public.app_config (key, value) VALUES
    ('placa_blanca_precio_estandar', '70000'),
    ('placa_blanca_precio_minimo', '60000'),
    ('placa_blanca_comision_minima', '5000'),
    ('placa_blanca_comision_maxima', '8000'),
    ('placa_blanca_comision_defecto', '7000')
ON CONFLICT (key) DO NOTHING;

ALTER TABLE public.cali_salidas ALTER COLUMN precio_por_puesto SET DEFAULT 70000;
ALTER TABLE public.cali_salidas ALTER COLUMN comision_playero SET DEFAULT 7000;

ALTER TABLE public.cali_salidas DROP CONSTRAINT IF EXISTS cali_salidas_precio_rango;
ALTER TABLE public.cali_salidas ADD CONSTRAINT cali_salidas_precio_rango
    CHECK (precio_por_puesto BETWEEN 60000 AND 70000);
ALTER TABLE public.cali_salidas DROP CONSTRAINT IF EXISTS cali_salidas_comision_rango;
ALTER TABLE public.cali_salidas ADD CONSTRAINT cali_salidas_comision_rango
    CHECK (comision_playero BETWEEN 5000 AND 8000);

-- Lo que le queda al conductor por pasajero (antes de planilla, combustible y peajes)
ALTER TABLE public.cali_salidas
    ADD COLUMN IF NOT EXISTS ganancia_conductor numeric GENERATED ALWAYS AS (precio_por_puesto - comision_playero) STORED;

-- ---------- Encomienda intermunicipal en camioneta de platón -------------------
ALTER TABLE public.cali_encomiendas
    ADD COLUMN IF NOT EXISTS tamano text NOT NULL DEFAULT 'mediano'
        CHECK (tamano IN ('pequeno', 'mediano', 'grande', 'platon')),
    ADD COLUMN IF NOT EXISTS vehiculo text NOT NULL DEFAULT 'camioneta_platon',
    ADD COLUMN IF NOT EXISTS referencia_recogida text,
    ADD COLUMN IF NOT EXISTS referencia_entrega text;

CREATE OR REPLACE FUNCTION public.cali_crear_encomienda(p jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_id bigint;
    v_codigo text;
    v_tarifa numeric := 25000;
    v_tamano text := coalesce(nullif(p->>'tamano', ''), 'mediano');
BEGIN
    -- La logística es una sola: se recoge en Cali y se entrega en Buenaventura
    IF v_tamano NOT IN ('pequeno', 'mediano', 'grande', 'platon') THEN v_tamano := 'mediano'; END IF;

    IF length(trim(coalesce(p->>'remitente_nombre', ''))) < 2
       OR length(trim(coalesce(p->>'destinatario_nombre', ''))) < 2 THEN
        RAISE EXCEPTION 'Escribe quién envía y quién recibe' USING errcode = '22023';
    END IF;
    IF length(trim(coalesce(p->>'direccion_recogida', ''))) < 8 THEN
        RAISE EXCEPTION 'Indica el lugar exacto donde recogemos en Cali (dirección completa)' USING errcode = '22023';
    END IF;
    IF length(trim(coalesce(p->>'direccion_entrega', ''))) < 8 THEN
        RAISE EXCEPTION 'Indica la dirección exacta de entrega en Buenaventura (barrio, calle y número)' USING errcode = '22023';
    END IF;
    IF length(trim(coalesce(p->>'descripcion_paquete', ''))) < 8 THEN
        RAISE EXCEPTION 'Describe exactamente qué artículo vas a enviar' USING errcode = '22023';
    END IF;
    IF length(public.norm_tel(p->>'remitente_telefono')) < 10 OR length(public.norm_tel(p->>'destinatario_telefono')) < 10 THEN
        RAISE EXCEPTION 'Revisa los celulares' USING errcode = '22023';
    END IF;

    INSERT INTO public.cali_encomiendas (tipo_ruta, remitente_nombre, remitente_telefono, remitente_email,
        destinatario_nombre, destinatario_telefono, direccion_recogida, direccion_entrega,
        descripcion_paquete, declarado_valor, tarifa_envio, tamano, vehiculo, referencia_recogida, referencia_entrega)
    VALUES ('traer_de_cali', trim(p->>'remitente_nombre'), p->>'remitente_telefono',
        nullif(trim(coalesce(p->>'remitente_email', '')), ''),
        trim(p->>'destinatario_nombre'), p->>'destinatario_telefono',
        trim(p->>'direccion_recogida'), trim(p->>'direccion_entrega'),
        trim(p->>'descripcion_paquete'),
        least(coalesce(nullif(p->>'declarado_valor', '')::numeric, 0), 5000000), v_tarifa, v_tamano, 'camioneta_platon',
        nullif(trim(coalesce(p->>'referencia_recogida', '')), ''), nullif(trim(coalesce(p->>'referencia_entrega', '')), ''))
    RETURNING id, codigo_entrega INTO v_id, v_codigo;

    RETURN jsonb_build_object('id', v_id, 'codigo_entrega', v_codigo, 'tarifa', v_tarifa);
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_crear_encomienda(jsonb) TO anon, authenticated;
