-- ==============================================================================
-- MIGRACIÓN 49: VIAJES A CALI (PASO 2)
-- * Ventana horaria de salida (hora_fin_ventana) para turnos de ida y regreso.
-- * Liquidación separada al conductor (48h) en cali_salidas.
-- * Porcentaje oficial Placa Blanca: 90% conductor / 10% Domix ($7.000 de $70.000).
-- * Regla de cobro 30% abono ($21.000) / 70% al abordar ($49.000) en cali_reservar.
-- * RPC cali_programar_mi_salida para que el conductor placa blanca active su
--   turno de regreso (Buenaventura <-> Cali) directamente desde su app.
-- ==============================================================================

-- 1. Nuevas columnas operativas y de liquidación en cali_salidas
ALTER TABLE public.cali_salidas
    ADD COLUMN IF NOT EXISTS hora_fin_ventana TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS liquidacion_conductor_pagada BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS liquidacion_conductor_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS liquidacion_conductor_nota TEXT;

ALTER TABLE public.cali_salidas
    ALTER COLUMN precio_por_puesto SET DEFAULT 70000,
    ALTER COLUMN comision_playero SET DEFAULT 7000;

ALTER TABLE public.cali_reservas
    ALTER COLUMN abono_pagado SET DEFAULT 21000,
    ALTER COLUMN saldo_pendiente SET DEFAULT 49000;

-- 2. Porcentaje oficial Placa Blanca: 90% conductor / 10% Domix
INSERT INTO public.comisiones_servicio (service_type, courier_pct, updated_at)
VALUES ('placa_blanca', 90, now())
ON CONFLICT (service_type) DO UPDATE
SET courier_pct = 90, updated_at = now();

-- 3. Salidas públicas: incluir hora_fin_ventana
CREATE OR REPLACE FUNCTION public.cali_salidas_publicas(p_origen text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    PERFORM public.cali_limpiar_por_verificar();
    RETURN (
        SELECT coalesce(jsonb_agg(x ORDER BY x->>'hora'), '[]'::jsonb) FROM (
            SELECT jsonb_build_object(
                'id', s.id,
                'origen', s.origen,
                'destino', s.destino,
                'hora', s.hora_programada,
                'hora_fin', s.hora_fin_ventana,
                'precio', s.precio_por_puesto,
                'puestos_totales', s.puestos_totales,
                'ocupados', (SELECT coalesce(jsonb_agg(r.puesto_numero), '[]'::jsonb) FROM public.cali_reservas r
                              WHERE r.salida_id = s.id AND r.estado IN ('por_verificar', 'confirmada', 'abordado')),
                'minimo', s.minimo_pasajeros,
                'estado', s.estado,
                'placa', s.placa,
                'conductor', (SELECT p.first_name FROM public.profiles p WHERE p.id = s.conductor_id),
                'conductor_tel', (SELECT p.phone_number FROM public.profiles p WHERE p.id = s.conductor_id),
                'modelo', (SELECT v.model FROM public.vehicles v WHERE upper(v.plate) = upper(s.placa) LIMIT 1),
                'punto_encuentro', public.cali_punto_encuentro(s.origen)
            ) AS x
            FROM public.cali_salidas s
            WHERE s.estado IN ('programada', 'en_turno', 'esperando_cupo', 'lista_para_salir')
              AND coalesce(s.hora_fin_ventana, s.hora_programada) > now() - interval '30 minutes'
              AND (p_origen IS NULL OR s.origen = p_origen)
        ) t
    );
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_salidas_publicas(text) TO anon, authenticated;

-- 4. Reservar puesto aplicando regla 30% abono ($21.000) / 70% al abordar ($49.000)
CREATE OR REPLACE FUNCTION public.cali_reservar(p jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_salida public.cali_salidas;
    v_nombre text := trim(coalesce(p->>'nombre', ''));
    v_tel text := coalesce(p->>'telefono', '');
    v_puesto int := nullif(p->>'puesto', '')::int;
    v_equipaje text := coalesce(nullif(p->>'equipaje', ''), 'ninguno');
    v_metodo text := coalesce(nullif(p->>'metodo_pago', ''), 'efectivo');
    v_precio numeric;
    v_abono numeric;
    v_saldo numeric;
    v_id bigint;
    v_codigo text;
    v_estado text := 'confirmada';
BEGIN
    PERFORM public.cali_limpiar_por_verificar();

    IF length(v_nombre) < 2 THEN RAISE EXCEPTION 'Escribe tu nombre' USING errcode = '22023'; END IF;
    IF length(public.norm_tel(v_tel)) < 10 THEN RAISE EXCEPTION 'Revisa tu número de celular' USING errcode = '22023'; END IF;
    IF v_equipaje NOT IN ('ninguno', 'pequeno', 'grande') THEN v_equipaje := 'ninguno'; END IF;
    IF v_metodo NOT IN ('efectivo', 'nequi', 'daviplata', 'transferencia', 'wompi', 'wallet') THEN v_metodo := 'efectivo'; END IF;

    SELECT * INTO v_salida FROM public.cali_salidas WHERE id = (p->>'salida_id')::bigint FOR UPDATE;
    IF NOT FOUND OR v_salida.estado NOT IN ('programada', 'en_turno', 'esperando_cupo', 'lista_para_salir') THEN
        RAISE EXCEPTION 'Esta salida ya no está disponible' USING errcode = '22023';
    END IF;
    IF v_puesto IS NULL OR v_puesto < 1 OR v_puesto > v_salida.puestos_totales THEN
        RAISE EXCEPTION 'Elige un puesto válido' USING errcode = '22023';
    END IF;
    IF EXISTS (SELECT 1 FROM public.cali_reservas
                WHERE salida_id = v_salida.id AND puesto_numero = v_puesto AND estado IN ('por_verificar', 'confirmada', 'abordado')) THEN
        RAISE EXCEPTION 'Ese puesto acaba de ser reservado. Elige otro' USING errcode = '23505';
    END IF;

    IF public.verificacion_aplica(v_tel) AND NOT public.dispositivo_verificado(v_tel, p->>'device_token') THEN
        v_estado := 'por_verificar';
    END IF;

    v_precio := v_salida.precio_por_puesto;
    v_abono := round(v_precio * 0.30 / 100) * 100;
    v_saldo := GREATEST(0, v_precio - v_abono);

    v_codigo := public.cali_nuevo_codigo();
    WHILE EXISTS (SELECT 1 FROM public.cali_reservas WHERE codigo = v_codigo) LOOP
        v_codigo := public.cali_nuevo_codigo();
    END LOOP;

    INSERT INTO public.cali_reservas (salida_id, pasajero_nombre, pasajero_telefono, pasajero_email,
                                      puesto_numero, abono_pagado, saldo_pendiente, metodo_pago,
                                      estado, codigo, equipaje)
    VALUES (v_salida.id, v_nombre, v_tel, nullif(trim(coalesce(p->>'email', '')), ''),
            v_puesto, v_abono, v_saldo, v_metodo, v_estado, v_codigo, v_equipaje)
    RETURNING id INTO v_id;

    UPDATE public.cali_salidas
       SET puestos_ocupados = puestos_ocupados + 1,
           estado = CASE WHEN puestos_ocupados + 1 >= minimo_pasajeros
                              AND estado IN ('programada', 'en_turno', 'esperando_cupo')
                         THEN 'lista_para_salir'
                         WHEN estado = 'programada' THEN 'esperando_cupo'
                         ELSE estado END
     WHERE id = v_salida.id;

    RETURN public.cali_ticket_json(v_id);
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_reservar(jsonb) TO anon, authenticated;

-- 5. Panel del conductor: incluir franja horaria, placa del vehículo y estado de liquidación
CREATE OR REPLACE FUNCTION public.cali_mis_salidas()
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid uuid := public.domix_uid();
    v_placa text;
BEGIN
    IF public.domix_rol() IS DISTINCT FROM 'courier' THEN
        RETURN jsonb_build_object('salidas', '[]'::jsonb, 'encomiendas', '[]'::jsonb, 'solo_intermunicipal', false, 'vehiculo_placa', null);
    END IF;

    SELECT v.plate INTO v_placa
      FROM public.vehicles v
     WHERE v.courier_id = v_uid AND v.vehicle_type = 'placa_blanca'
     ORDER BY v.is_active DESC, v.created_at DESC
     LIMIT 1;

    RETURN jsonb_build_object(
        'solo_intermunicipal', public.courier_solo_intermunicipal(v_uid),
        'puede_programar_cali', v_placa IS NOT NULL,
        'vehiculo_placa', v_placa,
        'salidas', coalesce((
            SELECT jsonb_agg(jsonb_build_object(
                'id', s.id,
                'origen', s.origen,
                'destino', s.destino,
                'hora', s.hora_programada,
                'hora_fin', s.hora_fin_ventana,
                'estado', s.estado,
                'placa', s.placa,
                'puestos_totales', s.puestos_totales,
                'minimo', s.minimo_pasajeros,
                'precio', s.precio_por_puesto,
                'comision_playero', s.comision_playero,
                'ganancia_por_pasajero', s.ganancia_conductor,
                'liquidacion_conductor_pagada', s.liquidacion_conductor_pagada,
                'liquidacion_conductor_at', s.liquidacion_conductor_at,
                'punto_encuentro', public.cali_punto_encuentro(s.origen),
                'pasajeros', coalesce((
                    SELECT jsonb_agg(jsonb_build_object(
                        'codigo', r.codigo, 'puesto', r.puesto_numero, 'nombre', r.pasajero_nombre,
                        'telefono', r.pasajero_telefono, 'equipaje', r.equipaje, 'estado', r.estado,
                        'metodo_pago', r.metodo_pago, 'abono_pagado', r.abono_pagado, 'saldo', r.saldo_pendiente
                    ) ORDER BY r.puesto_numero)
                    FROM public.cali_reservas r WHERE r.salida_id = s.id AND r.estado IN ('confirmada', 'abordado')
                ), '[]'::jsonb)
            ) ORDER BY s.hora_programada DESC)
            FROM public.cali_salidas s
            WHERE s.conductor_id = v_uid
              AND s.estado NOT IN ('cancelada')
              AND s.hora_programada > now() - interval '24 hours'
        ), '[]'::jsonb),
        'encomiendas', coalesce((
            SELECT jsonb_agg(jsonb_build_object(
                'id', e.id, 'estado', e.estado, 'tipo_ruta', e.tipo_ruta, 'tamano', e.tamano, 'articulo', e.descripcion_paquete,
                'recogida', e.direccion_recogida, 'ref_recogida', e.referencia_recogida,
                'entrega', e.direccion_entrega, 'ref_entrega', e.referencia_entrega,
                'remitente', e.remitente_nombre, 'remitente_tel', e.remitente_telefono,
                'destinatario', e.destinatario_nombre, 'destinatario_tel', e.destinatario_telefono,
                'tarifa', e.tarifa_envio, 'declarado', e.declarado_valor
            ) ORDER BY e.created_at)
            FROM public.cali_encomiendas e
            WHERE e.conductor_id = v_uid AND e.estado NOT IN ('entregada', 'cancelada')
        ), '[]'::jsonb)
    );
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_mis_salidas() TO anon, authenticated;

-- 6. Conductor programa su propio turno de regreso o salida Buenaventura <-> Cali
CREATE OR REPLACE FUNCTION public.cali_programar_mi_salida(
    p_origen text,
    p_destino text,
    p_hora_inicio timestamptz,
    p_hora_fin timestamptz DEFAULT NULL,
    p_puestos integer DEFAULT 4,
    p_placa text DEFAULT NULL
)
RETURNS public.cali_salidas
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid uuid := public.domix_uid();
    v_placa text;
    v_puestos integer := least(8, greatest(1, coalesce(p_puestos, 4)));
    v_salida public.cali_salidas;
BEGIN
    IF public.domix_rol() IS DISTINCT FROM 'courier' THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;

    SELECT upper(coalesce(nullif(trim(p_placa), ''), v.plate))
      INTO v_placa
      FROM public.vehicles v
     WHERE v.courier_id = v_uid AND v.vehicle_type = 'placa_blanca'
     ORDER BY v.is_active DESC, v.created_at DESC
     LIMIT 1;

    IF v_placa IS NULL OR length(v_placa) < 4 THEN
        RAISE EXCEPTION 'Necesitas un vehículo placa blanca registrado para programar salidas a Cali' USING errcode = '22023';
    END IF;

    IF p_origen NOT IN ('Buenaventura', 'Cali') OR p_destino NOT IN ('Buenaventura', 'Cali') OR p_origen = p_destino THEN
        RAISE EXCEPTION 'La ruta debe ser Buenaventura ➔ Cali o Cali ➔ Buenaventura' USING errcode = '22023';
    END IF;

    IF p_hora_inicio IS NULL OR p_hora_inicio < now() - interval '15 minutes' THEN
        RAISE EXCEPTION 'Elige una hora de salida vigente' USING errcode = '22023';
    END IF;

    IF p_hora_fin IS NOT NULL AND p_hora_fin <= p_hora_inicio THEN
        RAISE EXCEPTION 'El cierre de la franja horaria debe ser posterior a la hora de inicio' USING errcode = '22023';
    END IF;

    INSERT INTO public.cali_salidas (
        conductor_id, placa, origen, destino, hora_programada, hora_fin_ventana,
        puestos_totales, puestos_ocupados, minimo_pasajeros,
        precio_por_puesto, comision_playero, estado
    )
    VALUES (
        v_uid, v_placa, p_origen, p_destino, p_hora_inicio, p_hora_fin,
        v_puestos, 0, least(3, v_puestos),
        70000, 7000, 'en_turno'
    )
    RETURNING * INTO v_salida;

    RETURN v_salida;
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_programar_mi_salida(text, text, timestamptz, timestamptz, integer, text) TO anon, authenticated;

-- 7. Admin registra liquidación/dispersión al conductor (48h) separado de la comisión Domix
CREATE OR REPLACE FUNCTION public.liquidar_conductor_cali(
    p_salida_id bigint,
    p_pagada boolean DEFAULT true,
    p_nota text DEFAULT NULL
)
RETURNS public.cali_salidas
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_salida public.cali_salidas;
BEGIN
    IF coalesce(public.domix_rol(), '') <> 'admin' THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;

    UPDATE public.cali_salidas
       SET liquidacion_conductor_pagada = coalesce(p_pagada, true),
           liquidacion_conductor_at = CASE WHEN coalesce(p_pagada, true) THEN now() ELSE NULL END,
           liquidacion_conductor_nota = nullif(trim(coalesce(p_nota, '')), '')
     WHERE id = p_salida_id
    RETURNING * INTO v_salida;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Salida no encontrada' USING errcode = '22023';
    END IF;

    RETURN v_salida;
END;
$$;
GRANT EXECUTE ON FUNCTION public.liquidar_conductor_cali(bigint, boolean, text) TO anon, authenticated;
