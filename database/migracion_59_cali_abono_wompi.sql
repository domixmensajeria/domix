-- Abono de Viajes a Cali con Wompi (referencias DXV-). El puesto solo queda confirmado con el pago aprobado.
BEGIN;
CREATE TABLE IF NOT EXISTS public.pagos_cali_wompi (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    reference   text NOT NULL UNIQUE DEFAULT ('DXV-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 16))),
    reserva_id  bigint NOT NULL REFERENCES public.cali_reservas(id) ON DELETE CASCADE,
    phone10     text NOT NULL,
    monto       numeric NOT NULL CHECK (monto >= 1000),
    estado      text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'aprobada', 'rechazada')),
    a_saldo     boolean NOT NULL DEFAULT false,
    wompi_tx    text UNIQUE,
    created_at  timestamptz NOT NULL DEFAULT now(),
    resuelta_at timestamptz
);
CREATE INDEX IF NOT EXISTS pagos_cali_wompi_reserva_idx ON public.pagos_cali_wompi (reserva_id);
ALTER TABLE public.pagos_cali_wompi ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.pagos_cali_wompi FROM anon, authenticated;
GRANT ALL ON TABLE public.pagos_cali_wompi TO service_role;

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

    -- Con Wompi el puesto se aparta 30 minutos y solo se confirma cuando el pago entra.
    IF v_metodo = 'wompi' THEN
        v_estado := 'por_verificar';
        v_abono := 0;
        v_saldo := v_precio;
    END IF;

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

-- Crea el cobro del abono. El monto lo pone la base de datos, nunca el navegador.
CREATE OR REPLACE FUNCTION public.cali_wompi_crear_pago(p_codigo text, p_telefono text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    r public.cali_reservas;
    v_tel text := public.norm_tel(p_telefono);
    v_precio numeric;
    v_ref text;
BEGIN
    PERFORM public.cali_limpiar_por_verificar();
    SELECT * INTO r FROM public.cali_reservas
     WHERE codigo = upper(trim(p_codigo)) AND length(v_tel) >= 10 AND public.norm_tel(pasajero_telefono) = v_tel
     FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'No encontramos esa reserva' USING errcode = '22023'; END IF;
    IF r.estado = 'cancelada' THEN RAISE EXCEPTION 'Se venció el tiempo para pagar. Elige tu puesto otra vez' USING errcode = '22023'; END IF;
    IF r.estado NOT IN ('por_verificar', 'confirmada') OR r.abono_pagado > 0 THEN
        RAISE EXCEPTION 'Esta reserva ya no tiene abono pendiente' USING errcode = '22023';
    END IF;
    IF (SELECT count(*) FROM public.pagos_cali_wompi WHERE reserva_id = r.id) >= 12 THEN
        RAISE EXCEPTION 'Demasiados intentos. Escríbenos por WhatsApp' USING errcode = '22023';
    END IF;
    SELECT precio_por_puesto INTO v_precio FROM public.cali_salidas WHERE id = r.salida_id;
    INSERT INTO public.pagos_cali_wompi (reserva_id, phone10, monto)
    VALUES (r.id, v_tel, round(v_precio * 0.30 / 100) * 100)
    RETURNING reference INTO v_ref;
    RETURN v_ref;
END $$;
REVOKE ALL ON FUNCTION public.cali_wompi_crear_pago(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cali_wompi_crear_pago(text, text) TO anon, authenticated;

-- Resultado de Wompi (solo el servidor). Si el puesto ya no está libre, el dinero va al Saldo Domix.
CREATE OR REPLACE FUNCTION public.wompi_acreditar_cali(p_reference text, p_tx text, p_centavos bigint, p_aprobada boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    p public.pagos_cali_wompi;
    r public.cali_reservas;
    s public.cali_salidas;
    v_saldo boolean := false;
BEGIN
    SELECT * INTO p FROM public.pagos_cali_wompi WHERE reference = p_reference FOR UPDATE;
    IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'referencia_desconocida'); END IF;
    IF p.estado = 'aprobada' OR (p.estado = 'rechazada' AND NOT p_aprobada) THEN
        RETURN jsonb_build_object('ok', true, 'omitido', 'ya_resuelta', 'estado', p.estado, 'a_saldo', p.a_saldo);
    END IF;
    IF NOT p_aprobada THEN
        UPDATE public.pagos_cali_wompi SET estado = 'rechazada', wompi_tx = p_tx, resuelta_at = now() WHERE id = p.id;
        RETURN jsonb_build_object('ok', true, 'estado', 'rechazada');
    END IF;
    IF p_centavos <> (p.monto * 100)::bigint THEN
        RETURN jsonb_build_object('ok', false, 'error', 'monto_no_coincide');
    END IF;

    SELECT * INTO r FROM public.cali_reservas WHERE id = p.reserva_id FOR UPDATE;
    SELECT * INTO s FROM public.cali_salidas WHERE id = r.salida_id FOR UPDATE;

    IF r.estado IN ('por_verificar', 'confirmada') AND r.abono_pagado = 0 THEN
        UPDATE public.cali_reservas
           SET estado = 'confirmada', metodo_pago = 'wompi', abono_pagado = p.monto,
               saldo_pendiente = greatest(0, s.precio_por_puesto - p.monto)
         WHERE id = r.id;
    ELSIF r.estado = 'cancelada' AND r.abono_pagado = 0
          AND s.estado IN ('programada', 'en_turno', 'esperando_cupo', 'lista_para_salir')
          AND NOT EXISTS (SELECT 1 FROM public.cali_reservas x
                           WHERE x.salida_id = s.id AND x.puesto_numero = r.puesto_numero
                             AND x.estado IN ('por_verificar', 'confirmada', 'abordado')) THEN
        UPDATE public.cali_reservas
           SET estado = 'confirmada', metodo_pago = 'wompi', abono_pagado = p.monto,
               saldo_pendiente = greatest(0, s.precio_por_puesto - p.monto)
         WHERE id = r.id;
        UPDATE public.cali_salidas
           SET puestos_ocupados = puestos_ocupados + 1,
               estado = CASE WHEN puestos_ocupados + 1 >= minimo_pasajeros THEN 'lista_para_salir'
                             WHEN estado = 'programada' THEN 'esperando_cupo' ELSE estado END
         WHERE id = s.id;
    ELSE
        v_saldo := true;
        INSERT INTO public.client_wallets (phone10, nombre, saldo, total_recargado, updated_at)
        VALUES (p.phone10, r.pasajero_nombre, p.monto, p.monto, now())
        ON CONFLICT (phone10) DO UPDATE SET
            saldo = public.client_wallets.saldo + excluded.saldo,
            total_recargado = public.client_wallets.total_recargado + excluded.total_recargado,
            updated_at = now();
        INSERT INTO public.wallet_cliente_movimientos (phone10, tipo, monto, motivo, referencia, leido)
        VALUES (p.phone10, 'recarga', p.monto, 'Abono de viaje a Cali sin puesto disponible', 'Wompi ' || p_tx, false);
    END IF;

    UPDATE public.pagos_cali_wompi
       SET estado = 'aprobada', a_saldo = v_saldo, wompi_tx = p_tx, resuelta_at = now() WHERE id = p.id;
    RETURN jsonb_build_object('ok', true, 'estado', 'aprobada', 'a_saldo', v_saldo, 'codigo', r.codigo);
END $$;
REVOKE ALL ON FUNCTION public.wompi_acreditar_cali(text, text, bigint, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.wompi_acreditar_cali(text, text, bigint, boolean) TO service_role;
COMMIT;
