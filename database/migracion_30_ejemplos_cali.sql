-- 30. Conductores y salidas de EJEMPLO para Viajes a Cali (modo desarrollo)
--
-- Dos conductores de placa blanca inscritos y aprobados, sin contraseña (no pueden iniciar sesión),
-- y una función que mantiene siempre salidas futuras: 2 Buenaventura → Cali y 1 Cali → Buenaventura.
-- Se apaga con:  update app_config set value = 'off' where key = 'cali_ejemplos';

INSERT INTO public.profiles (id, phone_number, first_name, last_name, role, is_active)
VALUES
    ('dd000000-0000-4000-8000-000000000001', '3000000001', 'Carlos', 'Mosquera (ejemplo)', 'courier', true),
    ('dd000000-0000-4000-8000-000000000002', '3000000002', 'Marta', 'Cuero (ejemplo)', 'courier', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.courier_profiles (id, document_id, is_active, status, work_zone)
VALUES
    ('dd000000-0000-4000-8000-000000000001', '1000000001', true, 'offline', 'Buenaventura'),
    ('dd000000-0000-4000-8000-000000000002', '1000000002', true, 'offline', 'Buenaventura')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.vehicles (courier_id, vehicle_type, plate, make, model, seats, is_active)
SELECT v.courier_id, 'placa_blanca', v.plate, v.make, v.model, 4, true
FROM (VALUES
    ('dd000000-0000-4000-8000-000000000001'::uuid, 'WDX101', 'Renault', 'Duster'),
    ('dd000000-0000-4000-8000-000000000002'::uuid, 'WDX202', 'Chevrolet', 'Captiva')
) AS v(courier_id, plate, make, model)
WHERE NOT EXISTS (SELECT 1 FROM public.vehicles x WHERE x.courier_id = v.courier_id);

INSERT INTO public.solicitudes_conductor (ticket, estado, tipo, nombre, apellido, telefono, cedula, vehiculo, profile_id, enviada_at, revisada_at)
VALUES
    ('INS-EJEMP1', 'aprobada', 'placa_blanca', 'Carlos', 'Mosquera (ejemplo)', '3000000001', '1000000001',
     '{"placa":"WDX101","marca":"Renault","modelo":"Duster","puestos":4}', 'dd000000-0000-4000-8000-000000000001', now(), now()),
    ('INS-EJEMP2', 'aprobada', 'placa_blanca', 'Marta', 'Cuero (ejemplo)', '3000000002', '1000000002',
     '{"placa":"WDX202","marca":"Chevrolet","modelo":"Captiva","puestos":4}', 'dd000000-0000-4000-8000-000000000002', now(), now())
ON CONFLICT (ticket) DO NOTHING;

INSERT INTO public.app_config (key, value) VALUES ('cali_ejemplos', 'on') ON CONFLICT (key) DO NOTHING;

-- Las salidas de ejemplo van entre las 6 a. m. y las 8 p. m. (hora de Colombia)
CREATE OR REPLACE FUNCTION public.cali_hora_diurna(t timestamptz)
RETURNS timestamptz
LANGUAGE sql IMMUTABLE
AS $f$
    SELECT CASE
        WHEN extract(hour FROM t AT TIME ZONE 'America/Bogota') >= 21
            THEN (date_trunc('day', t AT TIME ZONE 'America/Bogota') + interval '1 day 6 hours') AT TIME ZONE 'America/Bogota'
        WHEN extract(hour FROM t AT TIME ZONE 'America/Bogota') < 6
            THEN (date_trunc('day', t AT TIME ZONE 'America/Bogota') + interval '6 hours') AT TIME ZONE 'America/Bogota'
        ELSE t
    END
$f$;

-- Mantiene salidas de ejemplo siempre en el futuro
CREATE OR REPLACE FUNCTION public.cali_asegurar_ejemplos()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_modo text;
    v_precio numeric;
    v_n int;
    v_ultima timestamptz;
    v_local timestamp;
BEGIN
    SELECT value INTO v_modo FROM public.app_config WHERE key = 'cali_ejemplos';
    IF coalesce(v_modo, 'on') = 'off' THEN RETURN; END IF;
    SELECT coalesce((SELECT value::numeric FROM public.app_config WHERE key = 'placa_blanca_precio_estandar'), 70000) INTO v_precio;

    -- Buenaventura → Cali: siempre 2
    SELECT count(*), max(hora_programada) INTO v_n, v_ultima
      FROM public.cali_salidas
     WHERE placa IN ('WDX101', 'WDX202') AND origen = 'Buenaventura' AND estado = 'programada' AND hora_programada > now();
    WHILE v_n < 2 LOOP
        v_ultima := date_trunc('hour', greatest(coalesce(v_ultima, now()), now()) + interval '2 hours');
        v_ultima := public.cali_hora_diurna(v_ultima);
        INSERT INTO public.cali_salidas (conductor_id, placa, origen, destino, hora_programada, puestos_totales, precio_por_puesto)
        VALUES (
            CASE WHEN v_n = 0 THEN 'dd000000-0000-4000-8000-000000000001'::uuid ELSE 'dd000000-0000-4000-8000-000000000002'::uuid END,
            CASE WHEN v_n = 0 THEN 'WDX101' ELSE 'WDX202' END,
            'Buenaventura', 'Cali', v_ultima, 4, v_precio);
        v_n := v_n + 1;
    END LOOP;

    -- Cali → Buenaventura: siempre 1
    SELECT count(*) INTO v_n
      FROM public.cali_salidas
     WHERE placa IN ('WDX101', 'WDX202') AND origen = 'Cali' AND estado = 'programada' AND hora_programada > now();
    IF v_n < 1 THEN
        INSERT INTO public.cali_salidas (conductor_id, placa, origen, destino, hora_programada, puestos_totales, precio_por_puesto)
        VALUES ('dd000000-0000-4000-8000-000000000002', 'WDX202', 'Cali', 'Buenaventura',
                public.cali_hora_diurna(date_trunc('hour', now() + interval '3 hours')), 4, v_precio);
    END IF;
END;
$$;

-- La lista pública se asegura de que haya ejemplos antes de responder
CREATE OR REPLACE FUNCTION public.cali_salidas_publicas(p_origen text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    PERFORM public.cali_limpiar_por_verificar();
    PERFORM public.cali_asegurar_ejemplos();
    RETURN (
        SELECT coalesce(jsonb_agg(x ORDER BY x->>'hora'), '[]'::jsonb) FROM (
            SELECT jsonb_build_object(
                'id', s.id, 'origen', s.origen, 'destino', s.destino, 'hora', s.hora_programada,
                'precio', s.precio_por_puesto, 'puestos_totales', s.puestos_totales,
                'ocupados', (SELECT coalesce(jsonb_agg(r.puesto_numero), '[]'::jsonb) FROM public.cali_reservas r
                              WHERE r.salida_id = s.id AND r.estado IN ('por_verificar', 'confirmada', 'abordado')),
                'minimo', s.minimo_pasajeros, 'estado', s.estado, 'placa', s.placa,
                'conductor', (SELECT p.first_name FROM public.profiles p WHERE p.id = s.conductor_id),
                'modelo', (SELECT v.model FROM public.vehicles v WHERE upper(v.plate) = upper(s.placa) LIMIT 1),
                'punto_encuentro', public.cali_punto_encuentro(s.origen)
            ) AS x
            FROM public.cali_salidas s
            WHERE s.estado IN ('programada', 'en_turno', 'esperando_cupo', 'lista_para_salir')
              AND s.hora_programada > now() - interval '30 minutes'
              AND (p_origen IS NULL OR s.origen = p_origen)
        ) t
    );
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_salidas_publicas(text) TO anon, authenticated;
