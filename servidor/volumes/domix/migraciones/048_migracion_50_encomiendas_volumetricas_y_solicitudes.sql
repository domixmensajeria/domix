-- ==============================================================================
-- MIGRACIÓN 50: ENCOMIENDAS VOLUMÉTRICAS CALI <-> BUENAVENTURA (PASO 3)
--               + MEJORAS DE SOLICITUDES DE CONDUCTORES (PASO 4)
--
-- * Encomiendas Cali <-> Buenaventura con cálculo real por dimensiones y peso:
--     largo (cm) >= 0.5, alto (cm) >= 0.5, ancho (cm) >= 0.5, peso (kg) >= 0.1
--     piso mínimo $26.000 + (largo * alto * ancho) / peso + seguro valor declarado
--     margen objetivo Domix: 30% (70% para el conductor).
-- * Permite registro por Cliente (ambos sentidos) y por Conductor Placa Blanca
--   / Camioneta Platón desde su app (clientes presenciales en terminal).
-- * Permite que conductores placa_blanca también transporten encomiendas.
-- * Aprobación de solicitudes de conductores incluso tras rechazo/corrección.
-- ==============================================================================

-- 1. Nuevas columnas dimensionales y financieras en cali_encomiendas
ALTER TABLE public.cali_encomiendas
    ADD COLUMN IF NOT EXISTS largo_cm NUMERIC(8,2) NOT NULL DEFAULT 20,
    ADD COLUMN IF NOT EXISTS alto_cm NUMERIC(8,2) NOT NULL DEFAULT 15,
    ADD COLUMN IF NOT EXISTS ancho_cm NUMERIC(8,2) NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS peso_kg NUMERIC(8,2) NOT NULL DEFAULT 0.5,
    ADD COLUMN IF NOT EXISTS comision_domix NUMERIC NOT NULL DEFAULT 7800,
    ADD COLUMN IF NOT EXISTS pago_conductor NUMERIC NOT NULL DEFAULT 18200,
    ADD COLUMN IF NOT EXISTS creada_por_rol TEXT NOT NULL DEFAULT 'client';

ALTER TABLE public.cali_encomiendas
    ALTER COLUMN tarifa_envio SET DEFAULT 26000;

-- 2. Configuración global de fórmula en app_config
INSERT INTO public.app_config (key, value) VALUES
    ('cali_encomienda_base', '26000'),
    ('cali_encomienda_factor', '1'),
    ('cali_encomienda_seguro_pct', '1'),
    ('cali_encomienda_margen_pct', '30')
ON CONFLICT (key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.cali_tarifas_encomienda()
RETURNS jsonb
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
    SELECT jsonb_build_object(
        'baseMinima', coalesce((SELECT nullif(value, '')::numeric FROM public.app_config WHERE key = 'cali_encomienda_base'), 26000),
        'factorVolumenPeso', coalesce((SELECT nullif(value, '')::numeric FROM public.app_config WHERE key = 'cali_encomienda_factor'), 1),
        'seguroValorPct', coalesce((SELECT nullif(value, '')::numeric FROM public.app_config WHERE key = 'cali_encomienda_seguro_pct'), 1),
        'margenDomixPct', coalesce((SELECT nullif(value, '')::numeric FROM public.app_config WHERE key = 'cali_encomienda_margen_pct'), 30)
    );
$$;
GRANT EXECUTE ON FUNCTION public.cali_tarifas_encomienda() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.cali_guardar_tarifas_encomienda(p jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_base numeric := greatest(26000, round(coalesce((p->>'baseMinima')::numeric, 26000) / 100) * 100);
    v_factor numeric := greatest(0.1, coalesce((p->>'factorVolumenPeso')::numeric, 1));
    v_seguro numeric := least(10, greatest(0, coalesce((p->>'seguroValorPct')::numeric, 1)));
    v_margen numeric := least(70, greatest(5, coalesce((p->>'margenDomixPct')::numeric, 30)));
BEGIN
    IF coalesce(public.domix_rol(), '') <> 'admin' THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;

    INSERT INTO public.app_config (key, value) VALUES
        ('cali_encomienda_base', v_base::text),
        ('cali_encomienda_factor', v_factor::text),
        ('cali_encomienda_seguro_pct', v_seguro::text),
        ('cali_encomienda_margen_pct', v_margen::text)
    ON CONFLICT (key) DO UPDATE SET value = excluded.value;

    RETURN public.cali_tarifas_encomienda();
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_guardar_tarifas_encomienda(jsonb) TO anon, authenticated;

-- 3. Cálculo atómico en SQL: idéntico al cotizador de JS
CREATE OR REPLACE FUNCTION public.cali_calcular_tarifa_encomienda(
    p_largo numeric,
    p_alto numeric,
    p_ancho numeric,
    p_peso numeric,
    p_declarado numeric DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_cfg jsonb := public.cali_tarifas_encomienda();
    v_base numeric := greatest(26000, coalesce((v_cfg->>'baseMinima')::numeric, 26000));
    v_factor numeric := greatest(0.1, coalesce((v_cfg->>'factorVolumenPeso')::numeric, 1));
    v_seguro_pct numeric := greatest(0, coalesce((v_cfg->>'seguroValorPct')::numeric, 1));
    v_margen_pct numeric := least(80, greatest(0, coalesce((v_cfg->>'margenDomixPct')::numeric, 30)));
    v_largo numeric := greatest(0.5, coalesce(p_largo, 20));
    v_alto numeric := greatest(0.5, coalesce(p_alto, 15));
    v_ancho numeric := greatest(0.5, coalesce(p_ancho, 1));
    v_peso numeric := greatest(0.1, coalesce(p_peso, 0.5));
    v_declarado numeric := least(greatest(0, coalesce(p_declarado, 0)), 10000000);
    v_vol_peso numeric;
    v_seguro numeric;
    v_total numeric;
    v_domix numeric;
    v_conductor numeric;
BEGIN
    v_vol_peso := round(((v_largo * v_alto * v_ancho) / v_peso) * v_factor);
    v_seguro := CASE WHEN v_declarado > 0 THEN round((v_declarado * v_seguro_pct) / 100) ELSE 0 END;
    v_total := greatest(v_base, round((v_base + v_vol_peso + v_seguro) / 100) * 100);
    v_domix := round((v_total * (v_margen_pct / 100)) / 100) * 100;
    v_conductor := greatest(0, v_total - v_domix);

    RETURN jsonb_build_object(
        'largo_cm', v_largo,
        'alto_cm', v_alto,
        'ancho_cm', v_ancho,
        'peso_kg', v_peso,
        'declarado_valor', v_declarado,
        'tarifa', v_total,
        'comision_domix', v_domix,
        'pago_conductor', v_conductor
    );
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_calcular_tarifa_encomienda(numeric, numeric, numeric, numeric, numeric) TO anon, authenticated;

-- 4. Trigger de elegibilidad: placa_blanca y camioneta_platon pueden llevar encomiendas
CREATE OR REPLACE FUNCTION public.cali_validar_conductor_encomienda()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NEW.conductor_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM public.vehicles v
         WHERE v.courier_id = NEW.conductor_id
           AND v.vehicle_type IN ('placa_blanca', 'camioneta_platon')
    ) THEN
        RAISE EXCEPTION 'Solo los conductores placa blanca o camioneta de platón pueden llevar encomiendas Buenaventura ⇄ Cali' USING errcode = '22023';
    END IF;
    RETURN NEW;
END;
$$;

-- 5. Cliente crea encomienda en ambos sentidos con fórmula volumétrica
CREATE OR REPLACE FUNCTION public.cali_crear_encomienda(p jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_id bigint;
    v_codigo text;
    v_ruta text := CASE WHEN (p->>'tipo_ruta') = 'enviar_a_cali' THEN 'enviar_a_cali' ELSE 'traer_de_cali' END;
    v_tamano text := coalesce(nullif(p->>'tamano', ''), 'mediano');
    v_calc jsonb;
BEGIN
    IF v_tamano NOT IN ('pequeno', 'mediano', 'grande', 'platon') THEN v_tamano := 'mediano'; END IF;

    IF length(trim(coalesce(p->>'remitente_nombre', ''))) < 2
       OR length(trim(coalesce(p->>'destinatario_nombre', ''))) < 2 THEN
        RAISE EXCEPTION 'Escribe quién envía y quién recibe' USING errcode = '22023';
    END IF;
    IF length(trim(coalesce(p->>'direccion_recogida', ''))) < 5 THEN
        RAISE EXCEPTION 'Indica la dirección o punto de recogida' USING errcode = '22023';
    END IF;
    IF length(trim(coalesce(p->>'direccion_entrega', ''))) < 5 THEN
        RAISE EXCEPTION 'Indica la dirección o punto de entrega' USING errcode = '22023';
    END IF;
    IF length(trim(coalesce(p->>'descripcion_paquete', ''))) < 4 THEN
        RAISE EXCEPTION 'Describe qué artículo vas a enviar' USING errcode = '22023';
    END IF;
    IF length(public.norm_tel(p->>'remitente_telefono')) < 10 OR length(public.norm_tel(p->>'destinatario_telefono')) < 10 THEN
        RAISE EXCEPTION 'Revisa los celulares de remitente y destinatario' USING errcode = '22023';
    END IF;

    v_calc := public.cali_calcular_tarifa_encomienda(
        nullif(p->>'largo_cm', '')::numeric,
        nullif(p->>'alto_cm', '')::numeric,
        nullif(p->>'ancho_cm', '')::numeric,
        nullif(p->>'peso_kg', '')::numeric,
        nullif(p->>'declarado_valor', '')::numeric
    );

    INSERT INTO public.cali_encomiendas (
        tipo_ruta, remitente_nombre, remitente_telefono, remitente_email,
        destinatario_nombre, destinatario_telefono, direccion_recogida, direccion_entrega,
        descripcion_paquete, declarado_valor, tarifa_envio,
        largo_cm, alto_cm, ancho_cm, peso_kg, comision_domix, pago_conductor,
        tamano, vehiculo, referencia_recogida, referencia_entrega, creada_por_rol
    )
    VALUES (
        v_ruta, trim(p->>'remitente_nombre'), p->>'remitente_telefono',
        nullif(trim(coalesce(p->>'remitente_email', '')), ''),
        trim(p->>'destinatario_nombre'), p->>'destinatario_telefono',
        trim(p->>'direccion_recogida'), trim(p->>'direccion_entrega'),
        trim(p->>'descripcion_paquete'),
        (v_calc->>'declarado_valor')::numeric,
        (v_calc->>'tarifa')::numeric,
        (v_calc->>'largo_cm')::numeric,
        (v_calc->>'alto_cm')::numeric,
        (v_calc->>'ancho_cm')::numeric,
        (v_calc->>'peso_kg')::numeric,
        (v_calc->>'comision_domix')::numeric,
        (v_calc->>'pago_conductor')::numeric,
        v_tamano, 'placa_blanca',
        nullif(trim(coalesce(p->>'referencia_recogida', '')), ''),
        nullif(trim(coalesce(p->>'referencia_entrega', '')), ''),
        'client'
    )
    RETURNING id, codigo_entrega INTO v_id, v_codigo;

    RETURN jsonb_build_object(
        'id', v_id,
        'codigo_entrega', v_codigo,
        'tarifa', (v_calc->>'tarifa')::numeric,
        'comision_domix', (v_calc->>'comision_domix')::numeric,
        'pago_conductor', (v_calc->>'pago_conductor')::numeric
    );
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_crear_encomienda(jsonb) TO anon, authenticated;

-- 6. Conductor placa blanca / platón crea encomienda presencial (Terminal Cali / Portada / Buenaventura)
CREATE OR REPLACE FUNCTION public.cali_conductor_crear_encomienda(p jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid uuid := public.domix_uid();
    v_id bigint;
    v_codigo text;
    v_ruta text := CASE WHEN (p->>'tipo_ruta') = 'enviar_a_cali' THEN 'enviar_a_cali' ELSE 'traer_de_cali' END;
    v_calc jsonb;
BEGIN
    IF public.domix_rol() IS DISTINCT FROM 'courier' THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM public.vehicles v
         WHERE v.courier_id = v_uid
           AND v.vehicle_type IN ('placa_blanca', 'camioneta_platon')
    ) THEN
        RAISE EXCEPTION 'Solo conductores placa blanca o platón pueden registrar encomiendas' USING errcode = '42501';
    END IF;

    IF length(trim(coalesce(p->>'remitente_nombre', ''))) < 2
       OR length(trim(coalesce(p->>'destinatario_nombre', ''))) < 2 THEN
        RAISE EXCEPTION 'Escribe nombre del remitente y del destinatario' USING errcode = '22023';
    END IF;
    IF length(trim(coalesce(p->>'direccion_recogida', ''))) < 4
       OR length(trim(coalesce(p->>'direccion_entrega', ''))) < 4 THEN
        RAISE EXCEPTION 'Indica punto/dirección de origen y destino' USING errcode = '22023';
    END IF;
    IF length(trim(coalesce(p->>'descripcion_paquete', ''))) < 3 THEN
        RAISE EXCEPTION 'Describe el paquete o contenido' USING errcode = '22023';
    END IF;
    IF length(public.norm_tel(p->>'remitente_telefono')) < 10 OR length(public.norm_tel(p->>'destinatario_telefono')) < 10 THEN
        RAISE EXCEPTION 'Revisa los celulares de remitente y destinatario' USING errcode = '22023';
    END IF;

    v_calc := public.cali_calcular_tarifa_encomienda(
        nullif(p->>'largo_cm', '')::numeric,
        nullif(p->>'alto_cm', '')::numeric,
        nullif(p->>'ancho_cm', '')::numeric,
        nullif(p->>'peso_kg', '')::numeric,
        nullif(p->>'declarado_valor', '')::numeric
    );

    INSERT INTO public.cali_encomiendas (
        tipo_ruta, remitente_nombre, remitente_telefono,
        destinatario_nombre, destinatario_telefono,
        direccion_recogida, direccion_entrega,
        descripcion_paquete, declarado_valor, tarifa_envio,
        largo_cm, alto_cm, ancho_cm, peso_kg, comision_domix, pago_conductor,
        tamano, vehiculo, conductor_id, estado, creada_por_rol
    )
    VALUES (
        v_ruta, trim(p->>'remitente_nombre'), p->>'remitente_telefono',
        trim(p->>'destinatario_nombre'), p->>'destinatario_telefono',
        trim(p->>'direccion_recogida'), trim(p->>'direccion_entrega'),
        trim(p->>'descripcion_paquete'),
        (v_calc->>'declarado_valor')::numeric,
        (v_calc->>'tarifa')::numeric,
        (v_calc->>'largo_cm')::numeric,
        (v_calc->>'alto_cm')::numeric,
        (v_calc->>'ancho_cm')::numeric,
        (v_calc->>'peso_kg')::numeric,
        (v_calc->>'comision_domix')::numeric,
        (v_calc->>'pago_conductor')::numeric,
        'mediano', 'placa_blanca', v_uid, 'recolectada', 'courier'
    )
    RETURNING id, codigo_entrega INTO v_id, v_codigo;

    RETURN jsonb_build_object(
        'id', v_id,
        'codigo_entrega', v_codigo,
        'tarifa', (v_calc->>'tarifa')::numeric,
        'comision_domix', (v_calc->>'comision_domix')::numeric,
        'pago_conductor', (v_calc->>'pago_conductor')::numeric
    );
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_conductor_crear_encomienda(jsonb) TO anon, authenticated;

-- 7. Refrescar cali_mis_salidas con dimensiones y desglose de encomiendas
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
     WHERE v.courier_id = v_uid AND v.vehicle_type IN ('placa_blanca', 'camioneta_platon')
     ORDER BY v.is_active DESC, v.created_at DESC
     LIMIT 1;

    RETURN jsonb_build_object(
        'solo_intermunicipal', public.courier_solo_intermunicipal(v_uid),
        'puede_programar_cali', EXISTS (SELECT 1 FROM public.vehicles v WHERE v.courier_id = v_uid AND v.vehicle_type = 'placa_blanca'),
        'puede_crear_encomienda', v_placa IS NOT NULL,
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
                'tarifa', e.tarifa_envio, 'declarado', e.declarado_valor,
                'largo_cm', e.largo_cm, 'alto_cm', e.alto_cm, 'ancho_cm', e.ancho_cm, 'peso_kg', e.peso_kg,
                'comision_domix', e.comision_domix, 'pago_conductor', e.pago_conductor,
                'codigo_entrega', e.codigo_entrega
            ) ORDER BY e.created_at DESC)
            FROM public.cali_encomiendas e
            WHERE e.conductor_id = v_uid AND e.estado NOT IN ('entregada', 'cancelada')
        ), '[]'::jsonb)
    );
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_mis_salidas() TO anon, authenticated;

-- 8. Aprobación de conductor: también permitir aprobar si estaba en 'rechazada' tras correcciones
CREATE OR REPLACE FUNCTION public.aprobar_solicitud_conductor(p_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    s public.solicitudes_conductor;
BEGIN
    IF coalesce(public.domix_rol(), '') <> 'admin' THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;
    SELECT * INTO s FROM public.solicitudes_conductor WHERE id = p_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Solicitud no encontrada'; END IF;
    IF s.estado = 'aprobada' THEN
        RETURN jsonb_build_object('ok', true, 'profile_id', s.profile_id, 'ticket', s.ticket, 'ya_aprobada', true);
    END IF;
    IF s.profile_id IS NULL THEN
        RAISE EXCEPTION 'Esta solicitud aún no completó la creación de cuenta';
    END IF;

    UPDATE public.profiles SET is_active = true WHERE id = s.profile_id;
    UPDATE public.courier_profiles SET is_active = true WHERE id = s.profile_id;
    UPDATE public.vehicles SET is_active = true WHERE courier_id = s.profile_id;
    UPDATE public.courier_documents SET status = 'approved', reviewed_at = now() WHERE courier_id = s.profile_id;
    UPDATE public.solicitudes_conductor SET estado = 'aprobada', revisada_at = now(), notas = NULL WHERE id = p_id;

    RETURN jsonb_build_object('ok', true, 'profile_id', s.profile_id, 'ticket', s.ticket);
END;
$$;
GRANT EXECUTE ON FUNCTION public.aprobar_solicitud_conductor(uuid) TO anon, authenticated;
