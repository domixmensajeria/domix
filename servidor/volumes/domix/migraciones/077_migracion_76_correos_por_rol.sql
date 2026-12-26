-- Secuencias de correo para cada rol, incluida la empresa, y su resumen para el panel.
BEGIN;
ALTER TABLE public.secuencia_correos DROP CONSTRAINT IF EXISTS secuencia_correos_rol_check;
ALTER TABLE public.secuencia_correos ADD CONSTRAINT secuencia_correos_rol_check CHECK (rol IN ('taxi', 'placa_blanca', 'repartidor', 'cliente', 'empresa'));

-- Conductores: igual que antes, más un correo al mes.
CREATE OR REPLACE FUNCTION public.trg_secuencia_conductor() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF NEW.email IS NULL OR btrim(NEW.email) = '' THEN RETURN NEW; END IF;
    IF NEW.estado = 'borrador' AND (TG_OP = 'INSERT' OR OLD.email IS DISTINCT FROM NEW.email) THEN
        PERFORM public.programar_secuencia(NEW.email, NEW.nombre, public.rol_secuencia(NEW.tipo), NEW.id,
            '[{"paso":"terminar_1","dias":1},{"paso":"terminar_2","dias":3}]'::jsonb);
    END IF;
    IF NEW.estado = 'aprobada' AND (TG_OP = 'INSERT' OR OLD.estado IS DISTINCT FROM 'aprobada') THEN
        PERFORM public.programar_secuencia(NEW.email, NEW.nombre, public.rol_secuencia(NEW.tipo), NEW.id,
            '[{"paso":"dia1","dias":1},{"paso":"dia3","dias":3},{"paso":"dia7","dias":7},{"paso":"dia14","dias":14},{"paso":"dia30","dias":30}]'::jsonb);
    END IF;
    RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW;
END $$;

-- Empresas: la bienvenida sale al registrarse y los consejos en las semanas siguientes.
CREATE OR REPLACE FUNCTION public.trg_secuencia_empresa() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF NEW.profile_id IS NOT NULL AND coalesce(btrim(NEW.correo), '') <> '' THEN
        PERFORM public.programar_secuencia(NEW.correo, NEW.contacto_nombre, 'empresa', NEW.id,
            '[{"paso":"hola","dias":0},{"paso":"dia2","dias":2},{"paso":"dia5","dias":5},{"paso":"dia10","dias":10},{"paso":"dia20","dias":20}]'::jsonb);
        PERFORM public.avisar_domix('procesar-secuencias', '{}'::jsonb);
    END IF;
    RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW; -- un correo jamás frena un registro
END $$;
DROP TRIGGER IF EXISTS secuencia_empresa ON public.cuentas_empresa;
CREATE TRIGGER secuencia_empresa AFTER INSERT ON public.cuentas_empresa FOR EACH ROW EXECUTE FUNCTION public.trg_secuencia_empresa();

-- Clientes: solo quien autorizó promociones, tiene cuenta y dejó su correo.
CREATE OR REPLACE FUNCTION public.programar_cliente(p_tel text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c public.clientes;
BEGIN
    SELECT * INTO c FROM public.clientes WHERE phone10 = nullif(public.norm_tel(p_tel), '');
    IF NOT FOUND OR coalesce(c.email, '') = '' OR NOT public.acepta_promociones(c.phone10, c.email) THEN RETURN; END IF;
    PERFORM public.programar_secuencia(c.email, c.nombre, 'cliente', NULL,
        '[{"paso":"dia3","dias":3},{"paso":"dia10","dias":10},{"paso":"dia21","dias":21},{"paso":"dia35","dias":35}]'::jsonb);
END $$;
CREATE OR REPLACE FUNCTION public.trg_secuencia_cliente() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF TG_TABLE_NAME = 'clientes' THEN PERFORM public.programar_cliente(NEW.phone10);
    ELSIF NEW.tipo = 'promociones' AND NEW.acepta AND NEW.phone10 IS NOT NULL THEN PERFORM public.programar_cliente(NEW.phone10);
    END IF;
    RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_secuencia_cliente ON public.clientes;
CREATE TRIGGER trg_secuencia_cliente AFTER INSERT OR UPDATE OF email, primer_servicio_at ON public.clientes FOR EACH ROW EXECUTE FUNCTION public.trg_secuencia_cliente();
DROP TRIGGER IF EXISTS secuencia_cliente ON public.datos_autorizaciones;
CREATE TRIGGER secuencia_cliente AFTER INSERT ON public.datos_autorizaciones FOR EACH ROW EXECUTE FUNCTION public.trg_secuencia_cliente();

-- El cliente prende o apaga los consejos desde su cuenta, con su celular confirmado.
CREATE OR REPLACE FUNCTION public.cliente_novedades(p_phone text, p_token text, p_correo text DEFAULT NULL, p_acepta boolean DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_tel text := public.norm_tel(p_phone); v_correo text := nullif(lower(btrim(coalesce(p_correo, ''))), ''); c public.clientes;
BEGIN
    IF length(coalesce(v_tel, '')) < 10 OR NOT public.dispositivo_verificado(p_phone, p_token) THEN RETURN jsonb_build_object('ok', false, 'error', 'sin_verificar'); END IF;
    SELECT * INTO c FROM public.clientes WHERE phone10 = v_tel;
    IF p_acepta IS NOT NULL THEN
        v_correo := coalesce(v_correo, c.email);
        IF v_correo IS NULL OR length(v_correo) > 120 OR v_correo !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN RETURN jsonb_build_object('ok', false, 'error', 'Revisa el correo.'); END IF;
        IF p_acepta THEN DELETE FROM public.correos_baja WHERE email = v_correo;
        ELSE
            INSERT INTO public.correos_baja (email) VALUES (v_correo) ON CONFLICT DO NOTHING;
            DELETE FROM public.secuencia_correos WHERE email = v_correo AND rol = 'cliente' AND enviado_at IS NULL;
        END IF;
        INSERT INTO public.datos_autorizaciones (phone10, correo, tipo, version, origen, acepta) VALUES (v_tel, v_correo, 'promociones', 'cuenta', 'cuenta', p_acepta);
        INSERT INTO public.clientes (phone10, email) VALUES (v_tel, v_correo) ON CONFLICT (phone10) DO UPDATE SET email = excluded.email;
        c.email := v_correo;
    END IF;
    RETURN jsonb_build_object('ok', true, 'correo', c.email, 'activo', c.email IS NOT NULL AND public.acepta_promociones(v_tel, c.email));
END $$;

-- Panel: cuántos salieron de cada paso, cuántos esperan y quiénes se dieron de baja.
CREATE OR REPLACE FUNCTION public.correos_panel() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF NOT public.es_equipo() THEN RAISE EXCEPTION 'no autorizado' USING errcode = '42501'; END IF;
    RETURN jsonb_build_object('bajas', (SELECT count(*) FROM public.correos_baja),
        'pasos', coalesce((SELECT jsonb_agg(x) FROM (
            SELECT CASE rol WHEN 'taxi' THEN 'placa_blanca' ELSE rol END AS rol, regexp_replace(paso, '^cliente_', '') AS paso,
                   count(*) FILTER (WHERE enviado_at IS NOT NULL) AS enviados, count(*) FILTER (WHERE enviado_at IS NULL AND NOT omitido) AS esperan
              FROM public.secuencia_correos GROUP BY 1, 2) x), '[]'::jsonb));
END $$;

-- Dónde está el repartidor y hace cuánto lo sabemos: el mapa avisa si la señal es vieja.
DO $m$
DECLARE d text; n text;
BEGIN
    d := pg_get_functiondef('public.track_service_request(text, text)'::regprocedure);
    IF d LIKE '%courier_seen_at%' THEN RETURN; END IF;
    n := regexp_replace(d, 'courier_lon double precision,', 'courier_lon double precision, courier_seen_at timestamp with time zone,');
    n := regexp_replace(n, 'END AS courier_lon,', 'END AS courier_lon, CASE WHEN sr.status IN (''assigned'', ''picked_up'', ''in_progress'') THEN cp.last_seen_at END AS courier_seen_at,');
    IF (length(n) - length(replace(n, 'courier_seen_at', ''))) / length('courier_seen_at') <> 2 THEN RAISE EXCEPTION 'track_service_request cambió: revisar la migración 76'; END IF;
    DROP FUNCTION public.track_service_request(text, text);
    EXECUTE n;
END $m$;
GRANT EXECUTE ON FUNCTION public.track_service_request(text, text) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.trg_secuencia_empresa(), public.trg_secuencia_cliente(), public.programar_cliente(text), public.cliente_novedades(text, text, text, boolean), public.correos_panel() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cliente_novedades(text, text, text, boolean), public.correos_panel() TO anon, authenticated, service_role;
COMMIT;
NOTIFY pgrst, 'reload schema';
