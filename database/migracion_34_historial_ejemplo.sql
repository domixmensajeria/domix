-- 34. Historial de EJEMPLO para las cuentas de prueba (solo desarrollo)
--
-- Viajes a Cali ya terminados del conductor de ejemplo Carlos (placa blanca) y pedidos entregados de
-- las cuentas de prueba Moto (300 000 0011) y Taxi (300 000 0012), repartidos en la última semana,
-- para que Ganancias y los historiales se vean con datos. Todo se reconoce por la placa WDX101, el
-- prefijo de código 'EJ' o el tracking_code 'ej…', y se borra con migracion_34_borrar.sql.

-- ---------- Placa blanca: 7 viajes terminados (Carlos) ----------
DO $$
DECLARE
    d integer;
    v_salida bigint;
    n integer;
    i integer;
BEGIN
    IF EXISTS (SELECT 1 FROM public.cali_salidas WHERE placa = 'WDX101' AND estado = 'completada') THEN RETURN; END IF;
    FOR d IN 1..7 LOOP
        INSERT INTO public.cali_salidas (conductor_id, placa, origen, destino, hora_programada, puestos_totales, precio_por_puesto, estado, salida_real_at, llegada_real_at)
        VALUES ('dd000000-0000-4000-8000-000000000001', 'WDX101',
                CASE WHEN d % 2 = 0 THEN 'Cali' ELSE 'Buenaventura' END, CASE WHEN d % 2 = 0 THEN 'Buenaventura' ELSE 'Cali' END,
                date_trunc('day', now()) - (d || ' days')::interval + interval '11 hours', 4, 70000, 'completada',
                date_trunc('day', now()) - (d || ' days')::interval + interval '11 hours 10 minutes',
                date_trunc('day', now()) - (d || ' days')::interval + interval '14 hours 5 minutes')
        RETURNING id INTO v_salida;
        n := 2 + (d % 3);
        FOR i IN 1..n LOOP
            INSERT INTO public.cali_reservas (salida_id, pasajero_nombre, pasajero_telefono, puesto_numero, abono_pagado, saldo_pendiente, metodo_pago, estado, codigo, equipaje, abordado_at)
            VALUES (v_salida, (ARRAY['Laura','Andrés','Camila','Jorge','Valentina','Mateo'])[1 + (d + i) % 6] || ' (ejemplo)', '300000' || lpad((d * 10 + i)::text, 4, '0'), i, 21000, 49000, 'efectivo', 'abordado',
                    'EJ' || d || i || 'X', 'ninguno', now() - (d || ' days')::interval);
        END LOOP;
    END LOOP;
END $$;

-- ---------- Moto y taxi: pedidos entregados ----------
INSERT INTO public.service_requests (service_type, contact_name, contact_phone, pickup_address, dropoff_address, price, tip, status, courier_id, tracking_code, source, delivered_at, created_at)
SELECT t.tipo, 'Cliente ejemplo', '3000000099', t.origen, t.destino, t.precio, t.propina, 'delivered', p.id,
       'ej' || substr(md5(p.phone_number || t.n::text), 1, 6), 'app',
       date_trunc('day', now()) - ((t.n / 3) || ' days')::interval + ((9 + (t.n % 9)) || ' hours')::interval,
       date_trunc('day', now()) - ((t.n / 3) || ' days')::interval + ((8 + (t.n % 9)) || ' hours')::interval
FROM public.profiles p
JOIN LATERAL (
    SELECT g AS n,
           CASE WHEN p.phone_number = '3000000012' THEN 'taxi' ELSE (ARRAY['encomienda','mandado','domicilio'])[1 + g % 3] END AS tipo,
           (ARRAY['Terminal Marítimo','Centro','Hospital Departamental','La Independencia','Bellavista'])[1 + g % 5] AS origen,
           (ARRAY['Pueblo Nuevo','Juan XXIII','El Piñal','Muelle Turístico','Cascajal'])[1 + (g + 2) % 5] AS destino,
           CASE WHEN p.phone_number = '3000000012' THEN 7200 + (g % 5) * 1900 ELSE 6000 + (g % 4) * 1700 END AS precio,
           CASE WHEN g % 4 = 0 THEN 1000 ELSE 0 END AS propina
    FROM generate_series(1, 16) g
) t ON true
WHERE p.phone_number IN ('3000000011', '3000000012')
  AND NOT EXISTS (SELECT 1 FROM public.service_requests x WHERE x.courier_id = p.id AND x.tracking_code LIKE 'ej%');
