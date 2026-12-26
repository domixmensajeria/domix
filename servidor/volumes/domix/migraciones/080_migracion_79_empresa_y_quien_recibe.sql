-- La empresa (N:pedido) y quien recibe (R:pedido o R:e<paquete a Cali>) hablan con el repartidor,
-- cada uno en su propia conversación. Quien recibe entra con una clave que solo va en su enlace.
BEGIN;
CREATE TABLE IF NOT EXISTS public.hilo_receptores (
    ref text PRIMARY KEY,
    clave text NOT NULL UNIQUE DEFAULT replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
    avisado_at timestamptz, visto_at timestamptz, creado_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.hilo_receptores ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.hilo_receptores FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.hilo_receptores TO service_role;
ALTER TABLE public.llamadas ADD COLUMN IF NOT EXISTS para_clave text;

CREATE OR REPLACE FUNCTION public.hilo_id(p text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
    SELECT CASE WHEN p ~ '^[PRN]:' THEN left(p, 2) || lower(substr(p, 3)) ELSE upper(p) END;
$$;
CREATE OR REPLACE FUNCTION public.ref_receptor(p_clave text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public, extensions AS $$
    SELECT 'cliente:' || left(public.sha256_hex('recibe:' || p_clave), 24);
$$;

-- Quién recibe: lo escribió el cliente al pedir, la empresa en su envío o el remitente del paquete.
CREATE OR REPLACE FUNCTION public.receptor_de(p_ref text) RETURNS TABLE (nombre text, telefono text) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE m text[];
BEGIN
    IF p_ref ~ '^e\d{1,12}$' THEN
        RETURN QUERY SELECT e.destinatario_nombre, public.norm_tel(e.destinatario_telefono) FROM public.cali_encomiendas e
          WHERE e.id = substr(p_ref, 2)::bigint AND length(public.norm_tel(e.destinatario_telefono)) >= 10 AND public.norm_tel(e.destinatario_telefono) <> public.norm_tel(e.remitente_telefono);
        RETURN;
    END IF;
    RETURN QUERY SELECT d.destinatario, public.norm_tel(d.telefono) FROM public.empresa_despachos d WHERE d.seguimiento = p_ref AND length(public.norm_tel(d.telefono)) >= 10 LIMIT 1;
    IF FOUND THEN RETURN; END IF;
    SELECT regexp_match(concat_ws(' ', r.instrucciones_detalladas, r.description), 'Recibe: ([^(]{1,80}) \((\+?\d{10,15})\)') INTO m FROM public.service_requests r
     WHERE r.tracking_code = p_ref;
    IF m IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.service_requests r WHERE r.tracking_code = p_ref AND public.norm_tel(r.contact_phone) = public.norm_tel(m[2])) THEN
        nombre := btrim(m[1]); telefono := public.norm_tel(m[2]); RETURN NEXT;
    END IF;
END $$;

DO $m$
DECLARE d text; n text;
BEGIN
    d := pg_get_functiondef('public.hilo_contexto(text, text, text)'::regprocedure);
    IF d LIKE '%hilo_receptores%' THEN RETURN; END IF;
    n := replace(d, 'q public.cali_encomiendas;', 'q public.cali_encomiendas; v_cour uuid; v_emp uuid; v_nom text; v_cla text;');
    n := replace(n, 'ELSIF v_tipo = ''S:'' THEN', 'ELSIF v_tipo IN (''R:'', ''N:'') THEN
        IF v_ref ~ ''^e\d{1,12}$'' AND v_tipo = ''R:'' THEN
            SELECT * INTO q FROM public.cali_encomiendas WHERE id = substr(v_ref, 2)::bigint; IF NOT FOUND THEN RETURN; END IF;
            v_cour := coalesce(q.conductor_id, (SELECT conductor_id FROM public.cali_salidas WHERE id = q.salida_id));
            abierto := v_cour IS NOT NULL AND q.estado IN (''asignada'', ''recolectada'', ''en_transito''); titulo := ''Paquete para ti'';
        ELSE
            SELECT * INTO r FROM public.service_requests WHERE tracking_code = v_ref; IF NOT FOUND THEN RETURN; END IF;
            v_cour := r.courier_id; abierto := v_cour IS NOT NULL AND r.status IN (''assigned'', ''picked_up'', ''in_progress''); titulo := ''Pedido '' || r.tracking_code;
        END IF;
        SELECT * INTO c FROM public.profiles WHERE id = v_cour;
        IF v_tipo = ''R:'' THEN
            SELECT t.nombre INTO v_nom FROM public.receptor_de(v_ref) t; IF NOT FOUND THEN RETURN; END IF;
            SELECT h.clave INTO v_cla FROM public.hilo_receptores h WHERE h.ref = v_ref;
        ELSE
            SELECT e.profile_id, e.nombre_comercio INTO v_emp, v_nom FROM public.empresa_despachos x JOIN public.cuentas_empresa e ON e.id = x.empresa_id WHERE x.seguimiento = v_ref AND e.profile_id IS NOT NULL AND e.is_active LIMIT 1; IF NOT FOUND THEN RETURN; END IF;
        END IF;
        IF v_eq THEN rol := ''equipo''; yo := ''Domix''; con_nombre := v_nom;
        ELSIF public.domix_rol() = ''courier'' AND v_cour = public.domix_uid() THEN rol := ''conductor''; yo := c.first_name; con_nombre := v_nom; titulo := titulo || CASE v_tipo WHEN ''R:'' THEN '', quien recibe'' ELSE '', la empresa'' END;
        ELSIF (v_tipo = ''R:'' AND v_cla IS NOT NULL AND p_token = v_cla) OR (v_tipo = ''N:'' AND v_emp = public.domix_uid()) THEN rol := ''cliente''; yo := v_nom; con_nombre := coalesce(c.first_name, ''Domix'');
        ELSE RETURN; END IF;
        avisar := CASE WHEN v_tipo = ''R:'' THEN ARRAY[public.ref_receptor(v_cla)] ELSE ARRAY[''conductor:'' || v_emp] END;
        avisar := CASE rol WHEN ''cliente'' THEN ARRAY[''conductor:'' || v_cour] WHEN ''conductor'' THEN avisar ELSE avisar || ARRAY[''conductor:'' || v_cour] END;
    ELSIF v_tipo = ''S:'' THEN');
    IF n NOT LIKE '%v_cour uuid%' OR n NOT LIKE '%hilo_receptores%' THEN RAISE EXCEPTION 'hilo_contexto cambió: revisar la migración 79'; END IF;
    EXECUTE n;
END $m$;

-- Las otras personas con las que puede hablar el repartidor sobre un pedido o un paquete.
CREATE OR REPLACE FUNCTION public.hilos_del_servicio(p_hilo text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_ref text; v jsonb := '[]'; t text; x record;
BEGIN
    p_hilo := public.hilo_id(p_hilo); v_ref := CASE WHEN p_hilo LIKE 'E:%' THEN 'e' || substr(p_hilo, 3) ELSE substr(p_hilo, 3) END;
    FOREACH t IN ARRAY ARRAY['R:', 'N:'] LOOP
        SELECT * INTO x FROM public.hilo_contexto(t || v_ref, NULL, NULL);
        IF FOUND AND x.rol IN ('conductor', 'equipo') AND x.abierto THEN v := v || jsonb_build_object('hilo', t || v_ref, 'nombre', x.con_nombre, 'papel', CASE t WHEN 'R:' THEN 'Recibe' ELSE 'Empresa' END); END IF;
    END LOOP;
    RETURN v;
END $$;

-- Le llega su enlace por WhatsApp cuando el repartidor lo busca y todavía no está en la conversación.
CREATE OR REPLACE FUNCTION public.receptor_avisar(p_hilo text, p_de text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_ref text := substr(p_hilo, 3); h public.hilo_receptores; t record;
BEGIN
    IF p_hilo NOT LIKE 'R:%' THEN RETURN; END IF;
    INSERT INTO public.hilo_receptores (ref) VALUES (v_ref) ON CONFLICT DO NOTHING;
    SELECT * INTO h FROM public.hilo_receptores WHERE ref = v_ref FOR UPDATE;
    IF h.visto_at > now() - interval '30 seconds' OR h.avisado_at > now() - interval '15 minutes' THEN RETURN; END IF;
    SELECT * INTO t FROM public.receptor_de(v_ref); IF NOT FOUND THEN RETURN; END IF;
    UPDATE public.hilo_receptores SET avisado_at = now() WHERE ref = v_ref;
    PERFORM public.avisar_domix('aviso-receptor', jsonb_build_object('telefono', t.telefono, 'de', split_part(coalesce(p_de, 'Domix'), ' ', 1), 'codigo', v_ref, 'hilo', p_hilo, 'clave', h.clave));
END $$;
CREATE OR REPLACE FUNCTION public.trg_receptor_mensaje() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF NEW.hilo LIKE 'R:%' AND NEW.rol IN ('conductor', 'equipo') THEN PERFORM public.receptor_avisar(NEW.hilo, NEW.nombre); END IF;
    RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS receptor_mensaje ON public.hilo_mensajes;
CREATE TRIGGER receptor_mensaje AFTER INSERT ON public.hilo_mensajes FOR EACH ROW EXECUTE FUNCTION public.trg_receptor_mensaje();

DO $m$
DECLARE d text; n text;
BEGIN
    d := pg_get_functiondef('public.hilo_listar(text, text, text, bigint)'::regprocedure);
    IF d NOT LIKE '%hilo_receptores%' THEN
        n := replace(d, '    UPDATE public.hilo_mensajes SET leido_at', '    IF p_hilo LIKE ''R:%'' AND x.rol = ''cliente'' THEN UPDATE public.hilo_receptores SET visto_at = now() WHERE ref = substr(p_hilo, 3); END IF;
    UPDATE public.hilo_mensajes SET leido_at');
        IF n = d THEN RAISE EXCEPTION 'hilo_listar cambió: revisar la migración 79'; END IF; EXECUTE n;
    END IF;

    d := pg_get_functiondef('public.llamada_iniciar(text, text, text)'::regprocedure);
    IF d NOT LIKE '%v_cla%' THEN
        n := replace(d, 'v_id text;', 'v_id text; v_cla text;');
        n := replace(n, '    ELSE SELECT profile_id, CASE WHEN autor_rol', '    ELSIF p_hilo ~ ''^[RN]:'' THEN
        IF v_id ~ ''^e\d{1,12}$'' THEN SELECT coalesce(e.conductor_id, s.conductor_id) INTO v_prof FROM public.cali_encomiendas e LEFT JOIN public.cali_salidas s ON s.id = e.salida_id WHERE e.id = substr(v_id, 2)::bigint;
        ELSE SELECT courier_id INTO v_prof FROM public.service_requests WHERE tracking_code = v_id; END IF;
        IF x.rol <> ''cliente'' THEN
            v_prof := NULL;
            IF p_hilo LIKE ''N:%'' THEN SELECT e.profile_id INTO v_prof FROM public.empresa_despachos q JOIN public.cuentas_empresa e ON e.id = q.empresa_id WHERE q.seguimiento = v_id AND e.profile_id IS NOT NULL LIMIT 1;
            ELSE PERFORM public.receptor_avisar(p_hilo, x.yo); SELECT clave INTO v_cla FROM public.hilo_receptores WHERE ref = v_id; END IF;
        END IF;
    ELSE SELECT profile_id, CASE WHEN autor_rol');
        n := replace(n, '    IF v_eq THEN v_prof := NULL; v_tel := NULL;', '    IF p_hilo ~ ''^[RN]:'' THEN v_tel := NULL;
    ELSIF v_eq THEN v_prof := NULL; v_tel := NULL;');
        n := replace(n, 'IF v_prof IS NULL AND v_tel IS NULL AND NOT v_eq', 'IF v_prof IS NULL AND v_tel IS NULL AND v_cla IS NULL AND NOT v_eq');
        n := replace(n, 'para_equipo, refs)', 'para_equipo, para_clave, refs)');
        n := replace(n, 'v_prof, v_tel, v_eq,', 'v_prof, v_tel, v_eq, v_cla,');
        n := replace(n, 'public.ref_cliente(v_tel)], NULL)', 'public.ref_cliente(v_tel), public.ref_receptor(v_cla)], NULL)');
        IF (length(n) - length(replace(n, 'v_cla', ''))) / 5 <> 5 THEN RAISE EXCEPTION 'llamada_iniciar cambió: revisar la migración 79'; END IF; EXECUTE n;
    END IF;
    d := pg_get_functiondef('public.llamada_mia(text, text)'::regprocedure);
    IF d NOT LIKE '%para_clave%' THEN
        n := replace(d, 'OR (para_equipo AND public.es_equipo())', 'OR (para_equipo AND public.es_equipo()) OR (para_clave IS NOT NULL AND para_clave = p_token)');
        IF n = d THEN RAISE EXCEPTION 'llamada_mia cambió: revisar la migración 79'; END IF; EXECUTE n;
    END IF;
END $m$;

REVOKE ALL ON FUNCTION public.hilo_id(text), public.ref_receptor(text), public.receptor_de(text), public.receptor_avisar(text, text), public.trg_receptor_mensaje(), public.hilos_del_servicio(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.hilos_del_servicio(text) TO anon, authenticated, service_role;
COMMIT;
NOTIFY pgrst, 'reload schema';
