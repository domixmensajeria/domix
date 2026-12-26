-- Toda la comunicación va por la app: nadie ve el teléfono del otro, los mensajes con contactos o
-- tratos por fuera no salen, y las llamadas se hacen por internet dentro de Domix.
BEGIN;

-- ── 1. Qué no se puede escribir ──
-- Devuelve 'telefono', 'contacto', 'trato' o NULL si el mensaje está bien.
CREATE OR REPLACE FUNCTION public.texto_a_digitos(p text) RETURNS text LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE t text := translate(lower(coalesce(p, '')), 'áéíóúüñ', 'aeiouun'); k text; i int := 0;
BEGIN
    FOREACH k IN ARRAY ARRAY['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'] LOOP
        t := regexp_replace(t, '\m' || k || '\M', i::text, 'g'); i := i + 1;
    END LOOP;
    RETURN t;
END $$;

CREATE OR REPLACE FUNCTION public.mensaje_indebido(p text) RETURNS text LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE t text := public.texto_a_digitos(p); n text; r text;
BEGIN
    IF coalesce(btrim(p), '') = '' THEN RETURN NULL; END IF;
    -- Enlaces de Domix y puntos de Google Maps sí se pueden compartir.
    t := regexp_replace(t, 'https?://(\S*\.)?(domixmensajeria\.com|google\.com/maps|maps\.google\.com|maps\.app\.goo\.gl)\S*', ' ', 'g');

    -- Números: se quitan antes los precios y las fechas para no confundirlos.
    n := regexp_replace(t, '\$?\s?\m\d{1,3}([.,]\d{3})+(?![.,]?\d)', ' x ', 'g');
    n := regexp_replace(n, '\m\d{1,2}/\d{1,2}/\d{2,4}\M', ' x ', 'g');
    IF n ~ '\d{7,}' OR n ~ '(\d[\s.,;:_()/*+|~''"-]*){10,}' THEN RETURN 'telefono'; END IF;
    IF t ~ '\m(pasame|pasa|dame|regalame|mandame|enviame|escribeme|cual es|tienes|necesito) (tu|su) (numero|num|celular|cel|telefono|tel|fijo|contacto)\M(?! de (la )?(casa|apto|apartamento|pedido|guia|factura|torre|placa|puesto))'
       OR t ~ '\m(mi|este es mi) (numero|celular|cel|telefono|contacto) es\M' THEN RETURN 'telefono'; END IF;

    IF t ~ '\m(whats?\s?app?|watsap\w*|whatsap\w*|wasap\w*|guasap\w*|wsp|wpp|telegram|instagram|facebook|messenger)\M'
       OR t ~ '[a-z0-9._-]{2,}\s*(@|\marroba\M)\s*[a-z0-9-]{2,}' OR t ~ '(^|\s)@[a-z0-9._]{3,}'
       OR t ~ '(https?://|\mwww\.|\m[a-z0-9-]{2,}\.(com|co|net|org|me|link|app|ly|io)\M)' THEN RETURN 'contacto'; END IF;

    FOREACH r IN ARRAY ARRAY[
        '\mpor fuera de (la app|la aplicacion|domix)\M', '\msin (la app|la aplicacion|domix)\M',
        '\m(pag|cobr|arregl|cuadr|negoci|transfer|consign|hagamos|hacemos)\w*( \S+){0,4} (por fuera|por debajo|sin comision)\M',
        '\mcancel\w*( \S+){0,4} (y|para)( \S+){0,3} (llevo|cobro|cobras|hacemos|arreglamos|cuadramos|recojo|sale)\M',
        '\m(te|le|me) (cobro|cobra|sale|dejo|lo dejo)( \S+){0,2} (mas barato|menos)\M', '\mmas (barato|economico) (por fuera|directo|sin)\M',
        '\mno (le )?(digas|cuentes|avises|diga|cuente)( \S+){0,2} (a )?domix\M'] LOOP
        IF t ~ r THEN RETURN 'trato'; END IF;
    END LOOP;
    RETURN NULL;
END $$;

-- El mismo teléfono mandado por pedazos: «300», «123 45», «67».
CREATE OR REPLACE FUNCTION public.telefono_por_partes(p_hilo text, p_rol text, p text) RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE s text := regexp_replace(public.texto_a_digitos(p), '[^0-9a-z]', '', 'g'); m record; v text;
BEGIN
    IF s !~ '^\d+$' THEN RETURN false; END IF;
    FOR m IN SELECT texto FROM public.hilo_mensajes WHERE hilo = p_hilo AND rol = p_rol AND creado_at > now() - interval '10 minutes' ORDER BY id DESC LIMIT 9 LOOP
        v := regexp_replace(public.texto_a_digitos(m.texto), '[^0-9a-z]', '', 'g');
        EXIT WHEN v !~ '^\d+$';
        s := v || s;
        IF length(s) >= 10 THEN RETURN true; END IF;
    END LOOP;
    RETURN false;
END $$;

CREATE TABLE IF NOT EXISTS public.hilo_bloqueos (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    hilo text NOT NULL, rol text NOT NULL, nombre text, motivo text NOT NULL, texto text,
    creado_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS hilo_bloqueos_hilo_idx ON public.hilo_bloqueos (hilo, creado_at);
ALTER TABLE public.hilo_bloqueos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.hilo_bloqueos FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.hilo_bloqueos TO service_role;

-- No sale el mensaje, queda el registro, los dos ven el aviso y el equipo se entera al tercer intento.
CREATE OR REPLACE FUNCTION public.hilo_bloquear(p_hilo text, p_rol text, p_nombre text, p_motivo text, p_texto text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_n int;
BEGIN
    INSERT INTO public.hilo_bloqueos (hilo, rol, nombre, motivo, texto) VALUES (p_hilo, p_rol, left(p_nombre, 60), p_motivo, left(p_texto, 300));
    SELECT count(*) INTO v_n FROM public.hilo_bloqueos WHERE hilo = p_hilo AND rol = p_rol AND creado_at > now() - interval '24 hours';
    IF NOT EXISTS (SELECT 1 FROM public.hilo_mensajes WHERE hilo = p_hilo AND rol = 'sistema' AND texto LIKE 'Domix bloqueó%' AND creado_at > now() - interval '10 minutes') THEN
        INSERT INTO public.hilo_mensajes (hilo, rol, texto) VALUES (p_hilo, 'sistema', 'Domix bloqueó un mensaje para protegerlos. Lo que se acuerda fuera de la app no tiene respaldo.');
    END IF;
    IF v_n = 3 THEN
        PERFORM public.avisar_domix('aviso-equipo', jsonb_build_object('titulo', 'Tres mensajes bloqueados en un chat', 'ruta', '/chat/' || p_hilo,
            'datos', jsonb_build_array(jsonb_build_array('Chat', p_hilo), jsonb_build_array('Escribe', coalesce(p_nombre, '') || ' (' || p_rol || ')'), jsonb_build_array('Último intento', p_texto))));
    END IF;
    PERFORM public.avisar_domix('en-vivo', jsonb_build_object('refs', jsonb_build_array('hilo:' || substr(p_hilo, 3), 'panel')));
    RETURN jsonb_build_object('ok', false, 'bloqueado', p_motivo, 'error', CASE p_motivo
        WHEN 'telefono' THEN 'No se pueden compartir ni pedir teléfonos. Usa el botón de llamar: es gratis y queda protegido.'
        WHEN 'contacto' THEN 'No se pueden compartir correos, enlaces ni otras redes. Sigan hablando por aquí.'
        ELSE 'Lo que se acuerda por fuera de Domix no tiene respaldo, seguro ni devolución.' END);
END $$;

-- ── 2. El teléfono del otro no viaja, y los paquetes a Cali también tienen chat (E:id) ──
CREATE OR REPLACE FUNCTION public.ref_cliente(p_tel text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public, extensions AS $$
    SELECT 'cliente:' || left(public.sha256_hex('domix:' || public.norm_tel(p_tel)), 24);
$$;
DO $m$
DECLARE d text; n text;
BEGIN
    d := pg_get_functiondef('public.hilo_contexto(text, text, text)'::regprocedure);
    n := replace(d, 'con_tel := CASE WHEN abierto THEN r.contact_phone END', 'con_tel := NULL');
    n := replace(n, 'con_tel := CASE WHEN r.status IN (''assigned'', ''picked_up'', ''in_progress'') THEN c.phone_number END', 'con_tel := NULL');
    n := replace(n, 'con_nombre := b.pasajero_nombre; con_tel := b.pasajero_telefono;' || E'\n        ELSIF length', 'con_nombre := b.pasajero_nombre; con_tel := NULL;' || E'\n        ELSIF length');
    n := replace(n, 'con_tel := CASE WHEN abierto THEN c.phone_number END', 'con_tel := NULL');
    n := replace(n, 'WHEN ''conductor'' THEN ARRAY[r.tracking_code] ELSE ARRAY[r.tracking_code,', 'WHEN ''conductor'' THEN ARRAY[r.tracking_code, public.ref_cliente(r.contact_phone)] ELSE ARRAY[r.tracking_code, public.ref_cliente(r.contact_phone),');
    n := replace(n, 'WHEN ''conductor'' THEN ARRAY[b.codigo] ELSE ARRAY[b.codigo,', 'WHEN ''conductor'' THEN ARRAY[b.codigo, public.ref_cliente(b.pasajero_telefono)] ELSE ARRAY[b.codigo, public.ref_cliente(b.pasajero_telefono),');
    n := replace(n, 'v_mio boolean;', 'v_mio boolean; q public.cali_encomiendas;');
    n := replace(n, 'ELSIF v_tipo = ''S:'' THEN', 'ELSIF v_tipo = ''E:'' AND v_ref ~ ''^\d{1,12}$'' THEN
        SELECT * INTO q FROM public.cali_encomiendas WHERE id = v_ref::bigint; IF NOT FOUND THEN RETURN; END IF;
        SELECT p.* INTO c FROM public.profiles p WHERE p.id = coalesce(q.conductor_id, (SELECT conductor_id FROM public.cali_salidas WHERE id = q.salida_id));
        titulo := ''Paquete a '' || CASE q.tipo_ruta WHEN ''enviar_a_cali'' THEN ''Cali'' ELSE ''Buenaventura'' END;
        abierto := c.id IS NOT NULL AND q.estado IN (''asignada'', ''recolectada'', ''en_transito'');
        IF v_eq THEN rol := ''equipo''; yo := ''Domix''; con_nombre := q.remitente_nombre; con_tel := q.remitente_telefono;
        ELSIF public.domix_rol() = ''courier'' AND c.id = public.domix_uid() THEN rol := ''conductor''; yo := c.first_name; con_nombre := q.remitente_nombre; con_tel := NULL;
        ELSIF length(coalesce(public.norm_tel(p_phone), '''')) >= 10 AND public.norm_tel(p_phone) = public.norm_tel(q.remitente_telefono)
              AND (NOT public.verificacion_real_aplica(p_phone) OR public.dispositivo_verificado(p_phone, p_token)) THEN
            rol := ''cliente''; yo := q.remitente_nombre; con_nombre := coalesce(c.first_name, ''Domix''); con_tel := NULL;
        ELSE RETURN; END IF;
        avisar := CASE rol WHEN ''cliente'' THEN ARRAY[''conductor:'' || c.id] WHEN ''conductor'' THEN ARRAY[public.ref_cliente(q.remitente_telefono)] ELSE ARRAY[public.ref_cliente(q.remitente_telefono), ''conductor:'' || c.id] END;
    ELSIF v_tipo = ''S:'' THEN');
    n := replace(n, 'WHEN rol = ''equipo'' THEN ARRAY[k.codigo,', 'WHEN rol = ''equipo'' THEN ARRAY[k.codigo, public.ref_cliente(k.phone10),');
    IF n LIKE '%con_tel := c.phone_number%' OR n LIKE '%THEN c.phone_number END%' OR n LIKE '%THEN r.contact_phone END%' OR (length(n) - length(replace(n, 'con_tel := NULL', ''))) / length('con_tel := NULL') <> 6
       OR (length(n) - length(replace(n, 'ref_cliente(', ''))) / length('ref_cliente(') <> 7 THEN RAISE EXCEPTION 'hilo_contexto cambió: revisar la migración 78'; END IF;
    EXECUTE n;

    d := pg_get_functiondef('public.hilo_enviar(text, text, text, text, jsonb, boolean)'::regprocedure);
    IF d NOT LIKE '%hilo_bloquear%' THEN
        n := replace(d, '    IF p_archivo IS NOT NULL THEN', '    IF v_txt IS NOT NULL AND p_hilo NOT LIKE ''S:%'' AND x.rol IN (''cliente'', ''conductor'') THEN
        v_ref := coalesce(public.mensaje_indebido(v_txt), CASE WHEN public.telefono_por_partes(p_hilo, x.rol, v_txt) THEN ''telefono'' END);
        IF v_ref IS NOT NULL THEN RETURN public.hilo_bloquear(p_hilo, x.rol, x.yo, v_ref, v_txt); END IF;
    END IF;
    IF p_archivo IS NOT NULL THEN');
        IF n = d THEN RAISE EXCEPTION 'hilo_enviar cambió: revisar la migración 78'; END IF;
        EXECUTE n;
    END IF;

    -- Seguimiento y tiquete: sin el teléfono del repartidor ni del conductor.
    d := pg_get_functiondef('public.track_service_request(text, text)'::regprocedure);
    n := regexp_replace(d, 'CASE\s+WHEN sr\.status IN \([^)]*\) THEN p\.phone_number\s+END AS courier_phone', 'NULL::text AS courier_phone');
    IF n = d AND d LIKE '%phone_number%' THEN RAISE EXCEPTION 'track_service_request cambió: revisar la migración 78'; END IF;
    EXECUTE n;
END $m$;

-- Funciones de Cali: el conductor recibe el nombre y el chat, no el número.
DO $m$
DECLARE f record; d text; n text;
BEGIN
    FOR f IN SELECT p.oid, p.proname FROM pg_proc p JOIN pg_namespace s ON s.oid = p.pronamespace WHERE s.nspname = 'public' AND p.prokind = 'f' AND p.proname IN ('cali_ticket', 'cali_mis_tickets', 'cali_mis_salidas') LOOP
        d := pg_get_functiondef(f.oid);
        n := replace(d, '''conductor_tel'', (SELECT p.phone_number FROM public.profiles p WHERE p.id = s.conductor_id)', '''conductor_tel'', NULL::text');
        n := replace(n, '''telefono'', r.pasajero_telefono', '''telefono'', NULL::text');
        n := replace(n, '''remitente_tel'', e.remitente_telefono', '''remitente_tel'', NULL::text');
        n := replace(n, '''destinatario_tel'', e.destinatario_telefono', '''destinatario_tel'', NULL::text');
        IF n <> d THEN EXECUTE n; END IF;
    END LOOP;
END $m$;

-- ── 3. Llamadas por internet dentro de la app ──
CREATE TABLE IF NOT EXISTS public.llamadas (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    hilo text NOT NULL, de_rol text NOT NULL, de_nombre text,
    para_profile uuid, para_phone text, para_equipo boolean NOT NULL DEFAULT false, refs text[] NOT NULL DEFAULT '{}',
    clave_de text NOT NULL DEFAULT replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
    clave_para text NOT NULL DEFAULT replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
    estado text NOT NULL DEFAULT 'sonando' CHECK (estado IN ('sonando', 'en_curso', 'terminada', 'rechazada', 'perdida')),
    creada_at timestamptz NOT NULL DEFAULT now(), contestada_at timestamptz, terminada_at timestamptz
);
CREATE INDEX IF NOT EXISTS llamadas_sonando_idx ON public.llamadas (creada_at) WHERE estado = 'sonando';
CREATE INDEX IF NOT EXISTS llamadas_hilo_idx ON public.llamadas (hilo, creada_at);
ALTER TABLE public.llamadas ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.llamadas FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.llamadas TO service_role;

CREATE OR REPLACE FUNCTION public.llamada_iniciar(p_hilo text, p_phone text DEFAULT NULL, p_token text DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE x record; l public.llamadas; v_ref text; v_prof uuid; v_tel text; v_eq boolean := false; v_id text;
BEGIN
    p_hilo := public.hilo_id(p_hilo); v_id := substr(p_hilo, 3);
    SELECT * INTO x FROM public.hilo_contexto(p_hilo, p_phone, p_token);
    IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'No tienes permiso para llamar aquí.'); END IF;
    IF NOT x.abierto THEN RETURN jsonb_build_object('ok', false, 'error', 'Este servicio ya terminó. Escríbenos por Soporte.'); END IF;
    -- A quién le suena.
    IF p_hilo LIKE 'P:%' THEN SELECT courier_id, public.norm_tel(contact_phone) INTO v_prof, v_tel FROM public.service_requests WHERE tracking_code = v_id;
    ELSIF p_hilo LIKE 'C:%' THEN SELECT s.conductor_id, public.norm_tel(b.pasajero_telefono) INTO v_prof, v_tel FROM public.cali_reservas b JOIN public.cali_salidas s ON s.id = b.salida_id WHERE b.codigo = v_id;
    ELSIF p_hilo LIKE 'E:%' THEN SELECT coalesce(e.conductor_id, s.conductor_id), public.norm_tel(e.remitente_telefono) INTO v_prof, v_tel FROM public.cali_encomiendas e LEFT JOIN public.cali_salidas s ON s.id = e.salida_id WHERE e.id = v_id::bigint;
    ELSE SELECT profile_id, CASE WHEN autor_rol = 'cliente' THEN phone10 END INTO v_prof, v_tel FROM public.soporte_casos WHERE codigo = v_id; v_eq := x.rol <> 'equipo'; END IF;
    IF v_eq THEN v_prof := NULL; v_tel := NULL;
    ELSIF x.rol = 'cliente' THEN v_tel := NULL;
    ELSIF x.rol = 'conductor' THEN v_prof := NULL;
    ELSIF p_hilo NOT LIKE 'S:%' THEN v_prof := NULL; END IF;
    IF v_prof IS NULL AND v_tel IS NULL AND NOT v_eq THEN RETURN jsonb_build_object('ok', false, 'error', 'Todavía no hay con quién hablar.'); END IF;
    UPDATE public.llamadas SET estado = 'perdida', terminada_at = now() WHERE hilo = p_hilo AND estado = 'sonando' AND creada_at < now() - interval '50 seconds';
    IF EXISTS (SELECT 1 FROM public.llamadas WHERE hilo = p_hilo AND (estado = 'sonando' OR (estado = 'en_curso' AND contestada_at > now() - interval '30 minutes'))) THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Ya hay una llamada en curso.'); END IF;
    IF (SELECT count(*) FROM public.llamadas WHERE hilo = p_hilo AND de_rol = x.rol AND creada_at > now() - interval '10 minutes') >= 6 THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Llamaste varias veces seguidas. Deja una nota de voz.'); END IF;
    INSERT INTO public.llamadas (hilo, de_rol, de_nombre, para_profile, para_phone, para_equipo, refs)
    VALUES (p_hilo, x.rol, split_part(coalesce(x.yo, 'Domix'), ' ', 1), v_prof, v_tel, v_eq,
            CASE WHEN v_eq THEN ARRAY['panel'] ELSE array_remove(ARRAY['conductor:' || v_prof, public.ref_cliente(v_tel)], NULL) END) RETURNING * INTO l;
    PERFORM public.avisar_domix('en-vivo', jsonb_build_object('refs', to_jsonb(l.refs)));
    FOREACH v_ref IN ARRAY CASE WHEN v_eq THEN ARRAY[]::text[] ELSE x.avisar END LOOP
        PERFORM public.avisar_domix('push-aviso', jsonb_build_object('referencia', v_ref, 'titulo', l.de_nombre || ' te está llamando', 'cuerpo', 'Toca para contestar en Domix', 'url', '/chat/' || p_hilo, 'llamada', true));
    END LOOP;
    RETURN jsonb_build_object('ok', true, 'id', l.id, 'clave', l.clave_de, 'con', x.con_nombre);
END $$;

-- ¿Me está llamando alguien ahora?
CREATE OR REPLACE FUNCTION public.llamada_mia(p_phone text DEFAULT NULL, p_token text DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE l public.llamadas; v_tel text := public.norm_tel(p_phone);
BEGIN
    SELECT * INTO l FROM public.llamadas WHERE estado = 'sonando' AND creada_at > now() - interval '45 seconds'
       AND ((para_profile IS NOT NULL AND para_profile = public.domix_uid()) OR (para_equipo AND public.es_equipo())
            OR (length(coalesce(v_tel, '')) >= 10 AND para_phone = v_tel AND (NOT public.verificacion_real_aplica(p_phone) OR public.dispositivo_verificado(p_phone, p_token))))
     ORDER BY creada_at DESC LIMIT 1;
    IF NOT FOUND THEN RETURN jsonb_build_object('ok', false); END IF;
    RETURN jsonb_build_object('ok', true, 'id', l.id, 'clave', l.clave_para, 'hilo', l.hilo, 'con', l.de_nombre, 'rol', l.de_rol);
END $$;

CREATE OR REPLACE FUNCTION public.llamada_cambiar(p_id uuid, p_clave text, p_estado text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE l public.llamadas; v_seg int; v_nuevo text := p_estado;
BEGIN
    SELECT * INTO l FROM public.llamadas WHERE id = p_id AND p_clave IN (clave_de, clave_para) FOR UPDATE;
    IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'estado', 'terminada'); END IF;
    IF p_estado = 'en_curso' THEN
        IF l.estado <> 'sonando' OR p_clave <> l.clave_para THEN RETURN jsonb_build_object('ok', false, 'estado', l.estado); END IF;
        UPDATE public.llamadas SET estado = 'en_curso', contestada_at = now() WHERE id = l.id;
    ELSIF p_estado IN ('terminada', 'rechazada') THEN
        IF l.estado NOT IN ('sonando', 'en_curso') THEN RETURN jsonb_build_object('ok', true, 'estado', l.estado); END IF;
        IF l.estado = 'sonando' THEN v_nuevo := CASE WHEN p_clave = l.clave_para THEN 'rechazada' ELSE 'perdida' END; ELSE v_nuevo := 'terminada'; END IF;
        UPDATE public.llamadas SET estado = v_nuevo, terminada_at = now() WHERE id = l.id;
        v_seg := extract(epoch FROM now() - l.contestada_at)::int;
        INSERT INTO public.hilo_mensajes (hilo, rol, texto) VALUES (l.hilo, 'sistema', CASE WHEN v_nuevo = 'terminada' THEN 'Llamada de ' || (v_seg / 60) || ':' || lpad((v_seg % 60)::text, 2, '0') ELSE 'Llamada sin respuesta de ' || coalesce(l.de_nombre, 'Domix') END);
    ELSE RETURN jsonb_build_object('ok', false, 'estado', l.estado); END IF;
    PERFORM public.avisar_domix('en-vivo', jsonb_build_object('refs', to_jsonb(ARRAY['hilo:' || substr(l.hilo, 3)] || l.refs)));
    RETURN jsonb_build_object('ok', true, 'estado', v_nuevo);
END $$;

-- La usa el servidor de voz para saber si quien entra es de la llamada.
CREATE OR REPLACE FUNCTION public.llamada_lado(p_id uuid, p_clave text) RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT CASE WHEN p_clave = clave_de THEN 'de' WHEN p_clave = clave_para THEN 'para' END FROM public.llamadas
     WHERE id = p_id AND estado IN ('sonando', 'en_curso') AND creada_at > now() - interval '1 hour';
$$;

-- El chat viejo ya no lo usa ninguna app y no tenía el filtro.
DO $m$
DECLARE f record;
BEGIN
    FOR f IN SELECT p.oid::regprocedure AS firma FROM pg_proc p JOIN pg_namespace s ON s.oid = p.pronamespace WHERE s.nspname = 'public' AND p.proname IN ('chat_enviar', 'chat_listar', 'chat_audio', 'chat_no_leidos', 'chat_contexto') LOOP
        EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f.firma);
    END LOOP;
END $m$;

-- ── 4. Ni consultando la tabla directamente sale el celular del cliente ──
DO $m$
DECLARE v text;
BEGIN
    SELECT string_agg(quote_ident(column_name), ', ') INTO v FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'service_requests' AND column_name NOT IN ('contact_phone', 'cliente_email');
    REVOKE SELECT ON public.service_requests FROM anon, authenticated;
    EXECUTE format('GRANT SELECT (%s) ON public.service_requests TO anon, authenticated', v);
END $m$;

REVOKE ALL ON FUNCTION public.texto_a_digitos(text), public.mensaje_indebido(text), public.telefono_por_partes(text, text, text), public.hilo_bloquear(text, text, text, text, text), public.ref_cliente(text),
    public.llamada_iniciar(text, text, text), public.llamada_mia(text, text), public.llamada_cambiar(uuid, text, text), public.llamada_lado(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.llamada_iniciar(text, text, text), public.llamada_mia(text, text), public.llamada_cambiar(uuid, text, text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.llamada_lado(uuid, text) TO service_role;
COMMIT;
NOTIFY pgrst, 'reload schema';
