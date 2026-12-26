-- Quien pide un puesto sin conductor también recibe un pase con código y QR. Cuando aparece el carro y paga,
-- el mismo pase se convierte en su tiquete. El conductor lo escanea y ve si puede subir.
BEGIN;

ALTER TABLE public.cali_intereses
    ADD COLUMN IF NOT EXISTS equipaje_detalle jsonb,
    ADD COLUMN IF NOT EXISTS nota text,
    ADD COLUMN IF NOT EXISTS reserva_id bigint REFERENCES public.cali_reservas(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS cancelado_at timestamptz;

CREATE OR REPLACE FUNCTION public.cali_solicitud_json(p_id bigint) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT jsonb_build_object(
        'codigo', i.codigo,
        'estado', CASE WHEN i.cancelado_at IS NOT NULL THEN 'cancelada' WHEN i.hora IS NULL OR i.hora < now() THEN 'vencida' ELSE 'solicitada' END,
        'puesto', i.puesto, 'pasajero', i.nombre, 'telefono', i.telefono,
        'equipaje_detalle', i.equipaje_detalle, 'nota', i.nota,
        'precio', x.precio, 'abono_sugerido', round(x.precio * 0.30 / 100) * 100, 'abono_pagado', 0, 'saldo', x.precio,
        'origen', i.origen, 'destino', CASE i.origen WHEN 'Cali' THEN 'Buenaventura' ELSE 'Cali' END,
        'hora', coalesce(s.hora_programada, i.hora),
        'salida_id', s.id, 'estado_salida', s.estado, 'placa', s.placa,
        'modelo', (SELECT v.model FROM public.vehicles v WHERE upper(v.plate) = upper(s.placa) LIMIT 1),
        'conductor', (SELECT p.first_name FROM public.profiles p WHERE p.id = s.conductor_id),
        'puesto_libre', s.id IS NOT NULL AND i.puesto IS NOT NULL AND i.puesto <= s.puestos_totales AND NOT EXISTS (
            SELECT 1 FROM public.cali_reservas r WHERE r.salida_id = s.id AND r.puesto_numero = i.puesto AND r.estado IN ('por_verificar', 'confirmada', 'abordado')),
        'punto_encuentro', public.cali_punto_encuentro(i.origen), 'creado', i.creado_at)
      FROM public.cali_intereses i
      LEFT JOIN public.cali_salidas s ON s.id = i.salida_id AND s.hora_programada > now()
           AND s.estado IN ('programada', 'en_turno', 'esperando_cupo', 'lista_para_salir')
      CROSS JOIN LATERAL (SELECT public.cali_precio(coalesce(s.hora_programada, i.hora, now())) AS precio) x
     WHERE i.id = p_id;
$$;

DO $m$
DECLARE d text; n text;
BEGIN
    d := pg_get_functiondef('public.cali_avisarme(jsonb)'::regprocedure);
    n := replace(d, 'RETURN jsonb_build_object(''ok'', true, ''codigo'', v_codigo);',
        'UPDATE public.cali_intereses SET
            equipaje_detalle = CASE WHEN jsonb_typeof(p->''equipaje_detalle'') = ''object'' AND length((p->''equipaje_detalle'')::text) < 400 THEN p->''equipaje_detalle'' END,
            nota = left(nullif(trim(coalesce(p->>''nota'', '''')), ''''), 200)
          WHERE codigo = v_codigo;
    RETURN jsonb_build_object(''ok'', true, ''codigo'', v_codigo,
        ''ticket'', public.cali_solicitud_json((SELECT id FROM public.cali_intereses WHERE codigo = v_codigo)));');
    IF n = d THEN RAISE EXCEPTION 'cali_avisarme sin cambio'; END IF;
    EXECUTE n;
END $m$;

-- La compra del mismo celular en ese carro toma el lugar de la solicitud.
CREATE OR REPLACE FUNCTION public.trg_cali_unir_solicitud() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    UPDATE public.cali_intereses SET reserva_id = NEW.id
     WHERE id = (SELECT i.id FROM public.cali_intereses i
                  WHERE i.salida_id = NEW.salida_id AND i.telefono = public.norm_tel(NEW.pasajero_telefono) AND i.cancelado_at IS NULL
                  ORDER BY (i.puesto IS NOT DISTINCT FROM NEW.puesto_numero) DESC, i.creado_at DESC LIMIT 1);
    RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_cali_unir_solicitud ON public.cali_reservas;
CREATE TRIGGER trg_cali_unir_solicitud AFTER INSERT ON public.cali_reservas
    FOR EACH ROW EXECUTE FUNCTION public.trg_cali_unir_solicitud();

CREATE OR REPLACE FUNCTION public.cali_ticket(p_codigo text, p_telefono text) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_cod text := upper(trim(p_codigo));
    v_tel text := public.norm_tel(p_telefono);
    v_id bigint;
    i public.cali_intereses;
BEGIN
    IF length(coalesce(v_tel, '')) < 10 THEN RETURN NULL; END IF;
    IF v_cod LIKE 'AV-%' THEN
        SELECT * INTO i FROM public.cali_intereses WHERE codigo = v_cod AND telefono = v_tel;
        IF NOT FOUND THEN RETURN NULL; END IF;
        SELECT id INTO v_id FROM public.cali_reservas WHERE id = i.reserva_id AND estado <> 'cancelada';
        IF v_id IS NULL THEN RETURN public.cali_solicitud_json(i.id); END IF;
        RETURN public.cali_ticket_json(v_id) || jsonb_build_object('solicitud', i.codigo);
    END IF;
    SELECT id INTO v_id FROM public.cali_reservas WHERE codigo = v_cod AND public.norm_tel(pasajero_telefono) = v_tel;
    IF v_id IS NULL THEN RETURN NULL; END IF;
    RETURN public.cali_ticket_json(v_id);
END $$;

DO $m$
DECLARE d text; n text;
BEGIN
    d := pg_get_functiondef('public.cali_mis_tickets(text,text)'::regprocedure);
    n := regexp_replace(d, 'RETURN coalesce\(\(\s+SELECT jsonb_agg\(public\.cali_ticket_json',
        'RETURN coalesce((
        SELECT jsonb_agg(public.cali_solicitud_json(i.id) ORDER BY i.hora) FROM public.cali_intereses i
         WHERE i.telefono = v_tel AND i.hora > now() AND i.cancelado_at IS NULL
           AND NOT EXISTS (SELECT 1 FROM public.cali_reservas r WHERE r.id = i.reserva_id AND r.estado <> ''cancelada'')
    ), ''[]''::jsonb) || coalesce((
        SELECT jsonb_agg(public.cali_ticket_json');
    IF n = d THEN RAISE EXCEPTION 'cali_mis_tickets sin cambio'; END IF;
    EXECUTE n;
END $m$;

CREATE OR REPLACE FUNCTION public.cali_cancelar_solicitud(p_codigo text, p_telefono text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    UPDATE public.cali_intereses SET cancelado_at = now(), avisado_at = coalesce(avisado_at, now())
     WHERE codigo = upper(trim(p_codigo)) AND telefono = public.norm_tel(p_telefono) AND cancelado_at IS NULL;
    IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'No encontramos esa solicitud.'); END IF;
    RETURN jsonb_build_object('ok', true);
END $$;

-- El conductor escanea el pase: primero ve de quién es y si puede subir, después lo confirma.
CREATE OR REPLACE FUNCTION public.cali_verificar_pase(p_salida bigint, p_codigo text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    s public.cali_salidas; r public.cali_reservas; i public.cali_intereses; o public.cali_salidas;
    v_cod text := substring(upper(coalesce(p_codigo, '')) FROM '(DX-[A-Z0-9]{4,12}|AV-[A-F0-9]{8})');
BEGIN
    SELECT * INTO s FROM public.cali_salidas WHERE id = p_salida;
    IF NOT FOUND OR NOT coalesce(public.cali_es_conductor_o_admin(s.conductor_id), false) THEN RAISE EXCEPTION 'no autorizado' USING errcode = '42501'; END IF;
    IF v_cod LIKE 'AV-%' THEN
        SELECT * INTO i FROM public.cali_intereses WHERE codigo = v_cod;
        IF FOUND THEN
            SELECT * INTO r FROM public.cali_reservas WHERE id = i.reserva_id AND estado <> 'cancelada';
            IF NOT FOUND THEN
                IF i.cancelado_at IS NOT NULL THEN RETURN jsonb_build_object('ok', false, 'estado', 'cancelado', 'codigo', v_cod); END IF;
                IF i.salida_id IS DISTINCT FROM s.id AND (i.origen <> s.origen OR i.hora IS DISTINCT FROM s.hora_programada) THEN
                    RETURN jsonb_build_object('ok', false, 'estado', 'otro_viaje', 'codigo', v_cod, 'origen', i.origen, 'hora', i.hora);
                END IF;
                RETURN jsonb_build_object('ok', false, 'estado', 'sin_pagar', 'codigo', v_cod, 'pasajero', i.nombre, 'puesto', i.puesto,
                    'abono', round(public.cali_precio(s.hora_programada) * 0.30 / 100) * 100);
            END IF;
        END IF;
    ELSIF v_cod IS NOT NULL THEN
        SELECT * INTO r FROM public.cali_reservas WHERE codigo = v_cod;
    END IF;
    IF r.id IS NULL THEN PERFORM pg_sleep(0.6); RETURN jsonb_build_object('ok', false, 'estado', 'no_existe'); END IF;
    IF r.salida_id <> s.id THEN
        SELECT * INTO o FROM public.cali_salidas WHERE id = r.salida_id;
        RETURN jsonb_build_object('ok', false, 'estado', 'otro_viaje', 'codigo', r.codigo, 'origen', o.origen, 'hora', o.hora_programada, 'placa', o.placa);
    END IF;
    RETURN jsonb_build_object(
        'ok', r.estado = 'confirmada',
        'estado', CASE r.estado WHEN 'confirmada' THEN 'listo' WHEN 'abordado' THEN 'a_bordo' WHEN 'por_verificar' THEN 'sin_pagar' ELSE 'cancelado' END,
        'codigo', r.codigo, 'pasajero', r.pasajero_nombre, 'puesto', r.puesto_numero, 'saldo', r.saldo_pendiente,
        'abono', round(r.precio * 0.30 / 100) * 100, 'celular', right(public.norm_tel(r.pasajero_telefono), 4),
        'equipaje_detalle', r.equipaje_detalle, 'nota', r.nota);
END $$;

REVOKE ALL ON FUNCTION public.cali_solicitud_json(bigint), public.trg_cali_unir_solicitud(), public.cali_cancelar_solicitud(text, text),
    public.cali_verificar_pase(bigint, text), public.cali_ticket(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cali_cancelar_solicitud(text, text), public.cali_verificar_pase(bigint, text), public.cali_ticket(text, text) TO anon, authenticated;
COMMIT;
NOTIFY pgrst, 'reload schema';
