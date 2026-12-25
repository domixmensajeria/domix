-- Viajes a Cali en bloques de 45 minutos, con precio que sube al acercarse la salida,
-- PIN de abordaje por pasajero, turno del conductor en un toque y avisos de todo el viaje.
BEGIN;

-- 1. Tablero: horario, cada cuánto sale un carro y precio según los minutos que faltan.
INSERT INTO public.app_config (key, value) VALUES ('cali_tablero',
  '{"inicio":"05:00","fin":"20:00","cada":45,"tramos":[{"desde":30,"precio":55000},{"desde":15,"precio":65000},{"desde":0,"precio":75000}]}')
ON CONFLICT (key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.cali_config() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT value::jsonb || jsonb_build_object('ahora', now()) FROM public.app_config WHERE key = 'cali_tablero';
$$;

CREATE OR REPLACE FUNCTION public.cali_guardar_config(p jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_cada int := (p->>'cada')::int; v_t jsonb; v_antes int := 100000; v_precio_antes numeric := 0;
BEGIN
    IF coalesce(public.domix_rol(), '') <> 'admin' THEN RAISE EXCEPTION 'no autorizado' USING errcode = '42501'; END IF;
    IF p->>'inicio' !~ '^([01]\d|2[0-3]):[0-5]\d$' OR p->>'fin' !~ '^([01]\d|2[0-3]):[0-5]\d$' OR p->>'inicio' >= p->>'fin'
       OR v_cada IS NULL OR v_cada NOT BETWEEN 15 AND 240 OR coalesce(jsonb_array_length(p->'tramos'), 0) <> 3 THEN
        RAISE EXCEPTION 'Revisa el horario y los tres precios' USING errcode = '22023';
    END IF;
    FOR v_t IN SELECT * FROM jsonb_array_elements(p->'tramos') LOOP
        IF (v_t->>'precio')::numeric NOT BETWEEN 20000 AND 300000 OR (v_t->>'precio')::numeric < v_precio_antes
           OR (v_t->>'desde')::int >= v_antes OR (v_t->>'desde')::int < 0 THEN
            RAISE EXCEPTION 'El precio debe subir a medida que se acerca la salida' USING errcode = '22023';
        END IF;
        v_antes := (v_t->>'desde')::int; v_precio_antes := (v_t->>'precio')::numeric;
    END LOOP;
    IF v_antes <> 0 THEN RAISE EXCEPTION 'El último precio debe llegar hasta la hora de salida' USING errcode = '22023'; END IF;
    UPDATE public.app_config SET value = jsonb_build_object('inicio', p->>'inicio', 'fin', p->>'fin', 'cada', v_cada,
        'tramos', p->'tramos')::text WHERE key = 'cali_tablero';
    RETURN public.cali_config();
END $$;

-- Precio de un puesto en este momento para una salida a esa hora.
CREATE OR REPLACE FUNCTION public.cali_precio(p_hora timestamptz) RETURNS numeric
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT coalesce(
        (SELECT (t->>'precio')::numeric FROM public.app_config c, jsonb_array_elements(c.value::jsonb->'tramos') t
          WHERE c.key = 'cali_tablero' AND (t->>'desde')::int <= greatest(0, extract(epoch FROM p_hora - now()) / 60)
          ORDER BY (t->>'desde')::int DESC LIMIT 1), 75000);
$$;

CREATE OR REPLACE FUNCTION public.cali_neto(p_precio numeric) RETURNS numeric
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT round(coalesce(p_precio, 0) * coalesce((SELECT courier_pct FROM public.comisiones_servicio WHERE service_type = 'placa_blanca'), 90) / 100);
$$;

-- ¿La hora cae en uno de los bloques del tablero?
CREATE OR REPLACE FUNCTION public.cali_es_bloque(p_hora timestamptz) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT (p_hora AT TIME ZONE 'America/Bogota')::time BETWEEN (c->>'inicio')::time AND (c->>'fin')::time
       AND mod(extract(epoch FROM (p_hora AT TIME ZONE 'America/Bogota')::time - (c->>'inicio')::time)::int, (c->>'cada')::int * 60) = 0
      FROM (SELECT value::jsonb AS c FROM public.app_config WHERE key = 'cali_tablero') x;
$$;

-- 2. Cada reserva guarda el precio con el que se compró y su PIN de abordaje.
ALTER TABLE public.cali_reservas
    ADD COLUMN IF NOT EXISTS precio numeric,
    ADD COLUMN IF NOT EXISTS pin text,
    ADD COLUMN IF NOT EXISTS recordatorio_at timestamptz;
UPDATE public.cali_reservas r SET precio = s.precio_por_puesto FROM public.cali_salidas s WHERE s.id = r.salida_id AND r.precio IS NULL;
ALTER TABLE public.cali_salidas DROP CONSTRAINT IF EXISTS cali_salidas_precio_rango;
ALTER TABLE public.cali_salidas ADD CONSTRAINT cali_salidas_precio_rango CHECK (precio_por_puesto BETWEEN 20000 AND 300000);
ALTER TABLE public.cali_salidas ALTER COLUMN precio_por_puesto SET DEFAULT 55000, ALTER COLUMN comision_playero SET DEFAULT 5500;

CREATE OR REPLACE FUNCTION public.cali_completar_reserva() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF NEW.precio IS NULL THEN
        SELECT precio_por_puesto INTO NEW.precio FROM public.cali_salidas WHERE id = NEW.salida_id;
    END IF;
    WHILE NEW.pin IS NULL OR EXISTS (SELECT 1 FROM public.cali_reservas WHERE salida_id = NEW.salida_id AND pin = NEW.pin AND id <> NEW.id) LOOP
        NEW.pin := lpad((('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 7))::bit(28)::int % 10000)::text, 4, '0');
    END LOOP;
    RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_cali_completar_reserva ON public.cali_reservas;
CREATE TRIGGER trg_cali_completar_reserva BEFORE INSERT ON public.cali_reservas
    FOR EACH ROW EXECUTE FUNCTION public.cali_completar_reserva();
UPDATE public.cali_reservas SET pin = lpad((id * 7919 % 10000)::text, 4, '0') WHERE pin IS NULL;

CREATE OR REPLACE FUNCTION public.cali_reservar(p jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_salida public.cali_salidas;
    v_nombre text := left(trim(coalesce(p->>'nombre', '')), 80);
    v_tel text := coalesce(p->>'telefono', '');
    v_correo text := lower(nullif(trim(coalesce(p->>'email', '')), ''));
    v_puesto int := nullif(p->>'puesto', '')::int;
    v_equipaje text := coalesce(nullif(p->>'equipaje', ''), 'ninguno');
    v_metodo text := coalesce(nullif(p->>'metodo_pago', ''), 'efectivo');
    v_precio numeric; v_abono numeric; v_saldo numeric;
    v_id bigint; v_codigo text; v_estado text := 'confirmada';
BEGIN
    PERFORM public.cali_limpiar_por_verificar();
    IF length(v_nombre) < 2 THEN RAISE EXCEPTION 'Escribe tu nombre' USING errcode = '22023'; END IF;
    IF length(public.norm_tel(v_tel)) < 10 THEN RAISE EXCEPTION 'Revisa tu número de celular' USING errcode = '22023'; END IF;
    IF v_correo IS NOT NULL AND (length(v_correo) > 120 OR v_correo !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') THEN
        RAISE EXCEPTION 'Revisa tu correo' USING errcode = '22023';
    END IF;
    IF v_equipaje NOT IN ('ninguno', 'pequeno', 'grande') THEN v_equipaje := 'ninguno'; END IF;
    IF v_metodo NOT IN ('efectivo', 'nequi', 'daviplata', 'transferencia', 'wompi', 'wallet') THEN v_metodo := 'efectivo'; END IF;

    SELECT * INTO v_salida FROM public.cali_salidas WHERE id = (p->>'salida_id')::bigint FOR UPDATE;
    IF NOT FOUND OR v_salida.estado NOT IN ('programada', 'en_turno', 'esperando_cupo', 'lista_para_salir')
       OR coalesce(v_salida.hora_fin_ventana, v_salida.hora_programada) < now() THEN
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

    v_precio := public.cali_precio(v_salida.hora_programada);
    -- Si el precio subió mientras la persona llenaba sus datos, se le avisa antes de cobrar.
    IF coalesce(p->>'precio_visto', '') ~ '^\d+$' AND (p->>'precio_visto')::numeric < v_precio THEN
        RETURN jsonb_build_object('ok', false, 'motivo', 'precio_cambio', 'precio', v_precio,
            'error', 'El precio de esta salida acaba de subir. Revísalo antes de pagar.');
    END IF;
    v_abono := round(v_precio * 0.30 / 100) * 100;
    v_saldo := greatest(0, v_precio - v_abono);
    -- Con Wompi el puesto se aparta 30 minutos y solo se confirma cuando el pago entra.
    IF v_metodo = 'wompi' THEN v_estado := 'por_verificar'; v_abono := 0; v_saldo := v_precio; END IF;

    v_codigo := public.cali_nuevo_codigo();
    WHILE EXISTS (SELECT 1 FROM public.cali_reservas WHERE codigo = v_codigo) LOOP v_codigo := public.cali_nuevo_codigo(); END LOOP;

    INSERT INTO public.cali_reservas (salida_id, pasajero_nombre, pasajero_telefono, pasajero_email, puesto_numero, precio,
                                      abono_pagado, saldo_pendiente, metodo_pago, estado, codigo, equipaje)
    VALUES (v_salida.id, v_nombre, v_tel, v_correo, v_puesto, v_precio, v_abono, v_saldo, v_metodo, v_estado, v_codigo, v_equipaje)
    RETURNING id INTO v_id;

    UPDATE public.cali_salidas
       SET puestos_ocupados = puestos_ocupados + 1,
           estado = CASE WHEN puestos_ocupados + 1 >= minimo_pasajeros AND estado IN ('programada', 'en_turno', 'esperando_cupo') THEN 'lista_para_salir'
                         WHEN estado = 'programada' THEN 'esperando_cupo' ELSE estado END
     WHERE id = v_salida.id;
    RETURN public.cali_ticket_json(v_id);
END $$;
GRANT EXECUTE ON FUNCTION public.cali_reservar(jsonb) TO anon, authenticated;

-- El cobro y la acreditación usan el precio guardado en la reserva, no el de la salida.
DO $m$
DECLARE d text; n text;
BEGIN
    d := pg_get_functiondef('public.cali_wompi_crear_pago(text,text)'::regprocedure);
    n := replace(d, 'SELECT precio_por_puesto INTO v_precio FROM public.cali_salidas WHERE id = r.salida_id;', 'v_precio := r.precio;');
    IF n = d THEN RAISE EXCEPTION 'cali_wompi_crear_pago sin cambio'; END IF; EXECUTE n;

    d := pg_get_functiondef('public.wompi_acreditar_cali(text,text,bigint,boolean)'::regprocedure);
    n := replace(d, 's.precio_por_puesto - p.monto', 'r.precio - p.monto');
    IF n = d THEN RAISE EXCEPTION 'wompi_acreditar_cali sin cambio'; END IF; EXECUTE n;

    d := pg_get_functiondef('public.cali_ticket_json(bigint)'::regprocedure);
    n := replace(replace(d, '''precio'', s.precio_por_puesto', '''precio'', r.precio, ''pin'', CASE WHEN r.estado IN (''confirmada'', ''abordado'') THEN r.pin END, ''salida_real'', s.salida_real_at, ''llegada_real'', s.llegada_real_at'),
                 'round(s.precio_por_puesto * 0.30 / 100)', 'round(r.precio * 0.30 / 100)');
    IF n = d THEN RAISE EXCEPTION 'cali_ticket_json sin cambio'; END IF; EXECUTE n;

    d := pg_get_functiondef('public.cali_mis_salidas()'::regprocedure);
    n := replace(replace(d, '''ganancia_por_pasajero'', s.ganancia_conductor',
                 '''ganancia_por_pasajero'', public.cali_neto(s.precio_por_puesto), ''ganancia_total'', (SELECT coalesce(sum(public.cali_neto(r.precio)), 0) FROM public.cali_reservas r WHERE r.salida_id = s.id AND r.estado IN (''confirmada'', ''abordado''))'),
                 '''metodo_pago'', r.metodo_pago, ''abono_pagado''', '''precio'', r.precio, ''neto'', public.cali_neto(r.precio), ''metodo_pago'', r.metodo_pago, ''abono_pagado''');
    IF n = d THEN RAISE EXCEPTION 'cali_mis_salidas sin cambio'; END IF; EXECUTE n;

    SELECT pg_get_functiondef(oid) INTO d FROM pg_proc WHERE proname = 'conductor_resumen' AND pronamespace = 'public'::regnamespace LIMIT 1;
    n := replace(d, '(s.ganancia_conductor * (SELECT count(*) FROM public.cali_reservas r WHERE r.salida_id = s.id AND r.estado = ''abordado''))',
                 '(SELECT coalesce(sum(public.cali_neto(r.precio)), 0) FROM public.cali_reservas r WHERE r.salida_id = s.id AND r.estado = ''abordado'')');
    IF n = d THEN RAISE EXCEPTION 'conductor_resumen sin cambio'; END IF; EXECUTE n;
END $m$;

-- 3. Salidas públicas con el precio del momento. Ya no entrega el teléfono del conductor a cualquiera.
CREATE OR REPLACE FUNCTION public.cali_salidas_publicas(p_origen text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    PERFORM public.cali_limpiar_por_verificar();
    RETURN (SELECT coalesce(jsonb_agg(x ORDER BY x->>'hora'), '[]'::jsonb) FROM (
        SELECT jsonb_build_object(
            'id', s.id, 'origen', s.origen, 'destino', s.destino, 'hora', s.hora_programada, 'hora_fin', s.hora_fin_ventana,
            'precio', public.cali_precio(s.hora_programada), 'puestos_totales', s.puestos_totales,
            'ocupados', (SELECT coalesce(jsonb_agg(r.puesto_numero), '[]'::jsonb) FROM public.cali_reservas r
                          WHERE r.salida_id = s.id AND r.estado IN ('por_verificar', 'confirmada', 'abordado')),
            'minimo', s.minimo_pasajeros, 'estado', s.estado, 'placa', s.placa,
            'conductor', (SELECT p.first_name FROM public.profiles p WHERE p.id = s.conductor_id),
            'modelo', (SELECT v.model FROM public.vehicles v WHERE upper(v.plate) = upper(s.placa) LIMIT 1),
            'punto_encuentro', public.cali_punto_encuentro(s.origen)) AS x
          FROM public.cali_salidas s
         WHERE s.estado IN ('programada', 'en_turno', 'esperando_cupo', 'lista_para_salir')
           AND coalesce(s.hora_fin_ventana, s.hora_programada) > now()
           AND (p_origen IS NULL OR s.origen = p_origen)) t);
END $$;
GRANT EXECUTE ON FUNCTION public.cali_salidas_publicas(text) TO anon, authenticated;

-- 4. "Estoy disponible": toma el siguiente bloque libre, o el que el conductor elija.
CREATE OR REPLACE FUNCTION public.cali_ponerme_disponible(p_origen text, p_hora timestamptz DEFAULT NULL, p_puestos int DEFAULT 4)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_uid uuid := public.domix_uid(); v_placa text; v_cfg jsonb; v_hora timestamptz := p_hora;
    v_dia date; v_paso interval; v_id bigint; v_puestos int := least(8, greatest(1, coalesce(p_puestos, 4)));
BEGIN
    IF public.domix_rol() IS DISTINCT FROM 'courier' THEN RAISE EXCEPTION 'no autorizado' USING errcode = '42501'; END IF;
    IF p_origen NOT IN ('Buenaventura', 'Cali') THEN RAISE EXCEPTION 'Elige desde dónde sales' USING errcode = '22023'; END IF;
    SELECT upper(v.plate) INTO v_placa FROM public.vehicles v
     WHERE v.courier_id = v_uid AND v.vehicle_type = 'placa_blanca' ORDER BY v.is_active DESC, v.created_at DESC LIMIT 1;
    IF v_placa IS NULL OR length(v_placa) < 4 THEN
        RAISE EXCEPTION 'Necesitas un vehículo de placa blanca registrado' USING errcode = '22023';
    END IF;
    PERFORM pg_advisory_xact_lock(hashtext('cali_tablero_' || p_origen));
    PERFORM public.cali_cerrar_vacias();

    IF v_hora IS NULL THEN
        SELECT value::jsonb INTO v_cfg FROM public.app_config WHERE key = 'cali_tablero';
        v_paso := make_interval(mins => (v_cfg->>'cada')::int);
        FOR v_dia IN SELECT (now() AT TIME ZONE 'America/Bogota')::date + g FROM generate_series(0, 2) g LOOP
            SELECT h INTO v_hora FROM (
                SELECT g AT TIME ZONE 'America/Bogota' AS h
                  FROM generate_series(v_dia + (v_cfg->>'inicio')::time, v_dia + (v_cfg->>'fin')::time, v_paso) g) b
             WHERE h > now() + interval '10 minutes'
               AND NOT EXISTS (SELECT 1 FROM public.cali_salidas s WHERE s.origen = p_origen AND s.estado <> 'cancelada' AND s.hora_programada = b.h)
               AND NOT EXISTS (SELECT 1 FROM public.cali_salidas s WHERE s.conductor_id = v_uid AND s.estado NOT IN ('cancelada', 'completada')
                                AND abs(extract(epoch FROM s.hora_programada - b.h)) < 3 * 3600)
             ORDER BY h LIMIT 1;
            EXIT WHEN v_hora IS NOT NULL;
        END LOOP;
        IF v_hora IS NULL THEN RAISE EXCEPTION 'No hay turnos libres por ahora' USING errcode = '22023'; END IF;
    ELSE
        IF v_hora < now() OR v_hora > now() + interval '15 days' OR NOT public.cali_es_bloque(v_hora) THEN
            RAISE EXCEPTION 'Elige uno de los turnos del tablero' USING errcode = '22023';
        END IF;
        IF EXISTS (SELECT 1 FROM public.cali_salidas s WHERE s.conductor_id = v_uid AND s.estado NOT IN ('cancelada', 'completada')
                    AND abs(extract(epoch FROM s.hora_programada - v_hora)) < 3 * 3600) THEN
            RAISE EXCEPTION 'Ya tienes un viaje cerca de esa hora' USING errcode = '22023';
        END IF;
    END IF;

    INSERT INTO public.cali_salidas (conductor_id, placa, origen, destino, hora_programada, puestos_totales, puestos_ocupados,
                                     minimo_pasajeros, estado)
    VALUES (v_uid, v_placa, p_origen, CASE p_origen WHEN 'Cali' THEN 'Buenaventura' ELSE 'Cali' END, v_hora, v_puestos, 0, least(3, v_puestos), 'en_turno')
    RETURNING id INTO v_id;
    RETURN jsonb_build_object('ok', true, 'id', v_id, 'hora', v_hora);
END $$;

CREATE OR REPLACE FUNCTION public.cali_cerrar_vacias() RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
    UPDATE public.cali_salidas s SET estado = 'cancelada'
     WHERE s.estado IN ('programada', 'en_turno', 'esperando_cupo', 'lista_para_salir')
       AND coalesce(s.hora_fin_ventana, s.hora_programada) < now() - interval '30 minutes'
       AND NOT EXISTS (SELECT 1 FROM public.cali_reservas r WHERE r.salida_id = s.id AND r.estado IN ('confirmada', 'abordado'));
$$;

CREATE OR REPLACE FUNCTION public.cali_retirar_mi_salida(p_id bigint) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s public.cali_salidas;
BEGIN
    SELECT * INTO s FROM public.cali_salidas WHERE id = p_id FOR UPDATE;
    IF NOT FOUND OR s.conductor_id IS DISTINCT FROM public.domix_uid() THEN RAISE EXCEPTION 'no autorizado' USING errcode = '42501'; END IF;
    IF s.estado IN ('en_ruta', 'completada', 'cancelada') THEN RAISE EXCEPTION 'Ese viaje ya no se puede retirar' USING errcode = '22023'; END IF;
    IF EXISTS (SELECT 1 FROM public.cali_reservas WHERE salida_id = p_id AND estado IN ('por_verificar', 'confirmada', 'abordado')) THEN
        RAISE EXCEPTION 'Ya tienes pasajeros. Escríbele a Domix para reubicarlos' USING errcode = '22023';
    END IF;
    UPDATE public.cali_salidas SET estado = 'cancelada' WHERE id = p_id;
    RETURN jsonb_build_object('ok', true);
END $$;

-- 5. El pasajero sube con su PIN.
CREATE OR REPLACE FUNCTION public.cali_abordar_pin(p_salida bigint, p_pin text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s public.cali_salidas; r public.cali_reservas;
BEGIN
    SELECT * INTO s FROM public.cali_salidas WHERE id = p_salida;
    IF NOT FOUND OR NOT public.cali_es_conductor_o_admin(s.conductor_id) THEN RAISE EXCEPTION 'no autorizado' USING errcode = '42501'; END IF;
    SELECT * INTO r FROM public.cali_reservas
     WHERE salida_id = p_salida AND pin = trim(p_pin) AND estado IN ('confirmada', 'abordado') FOR UPDATE;
    IF NOT FOUND THEN PERFORM pg_sleep(1); RETURN jsonb_build_object('ok', false, 'error', 'Ese PIN no es de este viaje'); END IF;
    UPDATE public.cali_reservas SET estado = 'abordado', abordado_at = coalesce(abordado_at, now()) WHERE id = r.id;
    RETURN jsonb_build_object('ok', true, 'pasajero', r.pasajero_nombre, 'puesto', r.puesto_numero, 'saldo', r.saldo_pendiente);
END $$;

-- 6. Avisos: compra confirmada, recordatorio, viaje iniciado (PIN) y llegada.
CREATE OR REPLACE FUNCTION public.trg_avisos_cali_alta() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF TG_TABLE_NAME = 'cali_reservas' THEN
        IF NEW.estado IN ('confirmada', 'abordado') AND (TG_OP = 'INSERT' OR OLD.estado IS DISTINCT FROM NEW.estado) THEN
            PERFORM public.avisar_domix('notificar-viaje', jsonb_build_object('cali_reserva_id', NEW.id, 'evento', NEW.estado));
        END IF;
    ELSIF NEW.estado <> 'por_verificar' AND (TG_OP = 'INSERT' OR OLD.estado IS DISTINCT FROM NEW.estado) THEN
        PERFORM public.avisar_domix('notificar-viaje', jsonb_build_object('cali_encomienda_id', NEW.id));
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.trg_push_cali_reserva() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_titulo text; v_conductor uuid;
BEGIN
    IF NEW.codigo IS NULL OR (TG_OP = 'UPDATE' AND OLD.estado IS NOT DISTINCT FROM NEW.estado) THEN RETURN NEW; END IF;
    v_titulo := CASE NEW.estado WHEN 'confirmada' THEN 'Puesto confirmado' WHEN 'trasladada' THEN 'Te cambiamos de salida'
        WHEN 'abordado' THEN 'Tu viaje ha iniciado' WHEN 'cancelada' THEN 'Reserva cancelada' END;
    IF v_titulo IS NULL THEN RETURN NEW; END IF;
    PERFORM public.avisar_domix('push-aviso', jsonb_build_object('referencia', NEW.codigo, 'titulo', v_titulo,
        'cuerpo', CASE WHEN NEW.estado = 'abordado' THEN 'Gracias por acompañarnos. Tu recorrido va monitoreado.'
                       ELSE 'Ticket ' || NEW.codigo || ' · puesto ' || NEW.puesto_numero END, 'url', '/cali/ticket'));
    IF NEW.estado = 'confirmada' THEN
        SELECT conductor_id INTO v_conductor FROM public.cali_salidas WHERE id = NEW.salida_id;
        IF v_conductor IS NOT NULL THEN
            PERFORM public.avisar_domix('push-aviso', jsonb_build_object('referencia', 'conductor:' || v_conductor,
                'titulo', 'Vendiste un puesto', 'cuerpo', split_part(NEW.pasajero_nombre, ' ', 1) || ' va en el puesto ' || NEW.puesto_numero, 'url', '/cali'));
        END IF;
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.cali_recordatorios() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record;
BEGIN
    PERFORM public.cali_cerrar_vacias();
    FOR r IN UPDATE public.cali_reservas x SET recordatorio_at = now() FROM public.cali_salidas s
              WHERE s.id = x.salida_id AND x.estado = 'confirmada' AND x.recordatorio_at IS NULL
                AND s.estado IN ('programada', 'en_turno', 'esperando_cupo', 'lista_para_salir')
                AND s.hora_programada BETWEEN now() AND now() + interval '60 minutes'
                AND x.created_at < now() - interval '20 minutes'
            RETURNING x.id, x.codigo, s.hora_programada LOOP
        PERFORM public.avisar_domix('notificar-viaje', jsonb_build_object('cali_reserva_id', r.id, 'evento', 'recordatorio'));
        PERFORM public.avisar_domix('push-aviso', jsonb_build_object('referencia', r.codigo, 'titulo', 'Tu carro sale pronto',
            'cuerpo', 'Sale a las ' || to_char(r.hora_programada AT TIME ZONE 'America/Bogota', 'HH12:MI AM') || '. Llega 15 minutos antes.', 'url', '/cali/ticket'));
    END LOOP;
END $$;
SELECT cron.schedule('cali_recordatorios', '*/5 * * * *', 'SELECT public.cali_recordatorios()');

REVOKE ALL ON FUNCTION public.cali_cerrar_vacias(), public.cali_recordatorios(), public.cali_neto(numeric), public.cali_es_bloque(timestamptz),
    public.cali_completar_reserva(), public.cali_guardar_config(jsonb), public.cali_abordar_pin(bigint, text), public.cali_retirar_mi_salida(bigint),
    public.cali_ponerme_disponible(text, timestamptz, int), public.cali_config(), public.cali_precio(timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cali_guardar_config(jsonb), public.cali_abordar_pin(bigint, text), public.cali_retirar_mi_salida(bigint),
    public.cali_ponerme_disponible(text, timestamptz, int), public.cali_config() TO anon, authenticated;
-- El conductor puede leer sus reservas, pero nunca el PIN: se lo tiene que dictar el pasajero.
DO $m$ BEGIN
    REVOKE SELECT ON public.cali_reservas FROM anon, authenticated;
    EXECUTE (SELECT 'GRANT SELECT (' || string_agg(quote_ident(column_name), ', ') || ') ON public.cali_reservas TO anon, authenticated'
               FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'cali_reservas' AND column_name <> 'pin');
END $m$;
COMMIT;
NOTIFY pgrst, 'reload schema';
