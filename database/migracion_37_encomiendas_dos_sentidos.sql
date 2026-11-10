-- ==============================================================================
-- MIGRACIÓN 37: ENCOMIENDAS INTERMUNICIPALES EN LOS DOS SENTIDOS
--
-- La tabla ya soportaba 'enviar_a_cali' (Buenaventura -> Cali) y 'traer_de_cali'
-- (Cali -> Buenaventura), pero el panel del conductor no decía cuál era cada una.
-- Ahora cali_mis_salidas() devuelve tipo_ruta en cada encomienda, para que la app
-- muestre "Recoger en Buenaventura / Entregar en Cali" o al revés.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.cali_mis_salidas()
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid uuid := public.domix_uid();
BEGIN
    IF public.domix_rol() IS DISTINCT FROM 'courier' THEN
        RETURN jsonb_build_object('salidas', '[]'::jsonb, 'encomiendas', '[]'::jsonb, 'solo_intermunicipal', false);
    END IF;

    RETURN jsonb_build_object(
        'solo_intermunicipal', public.courier_solo_intermunicipal(v_uid),
        'salidas', coalesce((
            SELECT jsonb_agg(jsonb_build_object(
                'id', s.id, 'origen', s.origen, 'destino', s.destino, 'hora', s.hora_programada,
                'estado', s.estado, 'placa', s.placa, 'puestos_totales', s.puestos_totales,
                'minimo', s.minimo_pasajeros, 'precio', s.precio_por_puesto,
                'comision_playero', s.comision_playero, 'ganancia_por_pasajero', s.ganancia_conductor,
                'punto_encuentro', public.cali_punto_encuentro(s.origen),
                'pasajeros', coalesce((
                    SELECT jsonb_agg(jsonb_build_object(
                        'codigo', r.codigo, 'puesto', r.puesto_numero, 'nombre', r.pasajero_nombre,
                        'telefono', r.pasajero_telefono, 'equipaje', r.equipaje, 'estado', r.estado,
                        'metodo_pago', r.metodo_pago, 'abono_pagado', r.abono_pagado, 'saldo', r.saldo_pendiente
                    ) ORDER BY r.puesto_numero)
                    FROM public.cali_reservas r WHERE r.salida_id = s.id AND r.estado IN ('confirmada', 'abordado')
                ), '[]'::jsonb)
            ) ORDER BY s.hora_programada)
            FROM public.cali_salidas s
            WHERE s.conductor_id = v_uid
              AND s.estado NOT IN ('cancelada')
              AND s.hora_programada > now() - interval '18 hours'
        ), '[]'::jsonb),
        'encomiendas', coalesce((
            SELECT jsonb_agg(jsonb_build_object(
                'id', e.id, 'estado', e.estado, 'tamano', e.tamano, 'articulo', e.descripcion_paquete,
                'recogida', e.direccion_recogida, 'ref_recogida', e.referencia_recogida,
                'entrega', e.direccion_entrega, 'ref_entrega', e.referencia_entrega,
                'remitente', e.remitente_nombre, 'remitente_tel', e.remitente_telefono,
                'destinatario', e.destinatario_nombre, 'destinatario_tel', e.destinatario_telefono,
                'tarifa', e.tarifa_envio, 'declarado', e.declarado_valor, 'tipo_ruta', e.tipo_ruta
            ) ORDER BY e.created_at)
            FROM public.cali_encomiendas e
            WHERE e.conductor_id = v_uid AND e.estado NOT IN ('entregada', 'cancelada')
        ), '[]'::jsonb)
    );
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_mis_salidas() TO anon, authenticated;

-- El mensaje del control de elegibilidad hablaba solo de llevar a Buenaventura.
CREATE OR REPLACE FUNCTION public.cali_validar_conductor_encomienda()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NEW.conductor_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM public.vehicles v WHERE v.courier_id = NEW.conductor_id AND v.vehicle_type = 'camioneta_platon') THEN
        RAISE EXCEPTION 'Solo los conductores con camioneta de platón pueden llevar encomiendas entre Buenaventura y Cali' USING errcode = '22023';
    END IF;
    RETURN NEW;
END;
$$;
