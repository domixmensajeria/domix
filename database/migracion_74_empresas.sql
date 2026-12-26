-- Empresas: inventario por producto, cajas hacia la bodega, despachos y llaves para conectar su software.
-- Las tablas no tienen políticas: solo se entra por estas funciones.
BEGIN;

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check
    CHECK (role IN ('client', 'courier', 'admin', 'coordinador', 'despachador', 'empresa'));

ALTER TABLE public.cuentas_empresa
    ADD COLUMN IF NOT EXISTS profile_id uuid UNIQUE REFERENCES public.profiles(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS nicho text,
    ADD COLUMN IF NOT EXISTS ciudad text NOT NULL DEFAULT 'Buenaventura';

CREATE TABLE IF NOT EXISTS public.empresa_productos (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    empresa_id uuid NOT NULL REFERENCES public.cuentas_empresa(id) ON DELETE CASCADE,
    sku text NOT NULL, nombre text NOT NULL,
    largo_cm numeric NOT NULL DEFAULT 10 CHECK (largo_cm > 0 AND largo_cm <= 300),
    ancho_cm numeric NOT NULL DEFAULT 10 CHECK (ancho_cm > 0 AND ancho_cm <= 300),
    alto_cm numeric NOT NULL DEFAULT 10 CHECK (alto_cm > 0 AND alto_cm <= 300),
    peso_kg numeric NOT NULL DEFAULT 0.5 CHECK (peso_kg > 0 AND peso_kg <= 500),
    stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
    minimo integer NOT NULL DEFAULT 5 CHECK (minimo >= 0),
    activo boolean NOT NULL DEFAULT true, creado_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (empresa_id, sku)
);
CREATE TABLE IF NOT EXISTS public.empresa_ingresos (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo text NOT NULL UNIQUE,
    empresa_id uuid NOT NULL REFERENCES public.cuentas_empresa(id) ON DELETE CASCADE,
    estado text NOT NULL DEFAULT 'por_llegar' CHECK (estado IN ('por_llegar', 'recibido', 'cancelado')),
    bodega text NOT NULL CHECK (bodega IN ('Buenaventura', 'Cali')),
    modo text NOT NULL CHECK (modo IN ('llevo', 'recogen')),
    direccion text, fecha date NOT NULL,
    cajas jsonb NOT NULL, recibido jsonb, nota text,
    creado_at timestamptz NOT NULL DEFAULT now(), recibido_at timestamptz
);
CREATE INDEX IF NOT EXISTS empresa_ingresos_empresa_idx ON public.empresa_ingresos (empresa_id, id DESC);
CREATE TABLE IF NOT EXISTS public.empresa_despachos (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo text NOT NULL UNIQUE,
    empresa_id uuid NOT NULL REFERENCES public.cuentas_empresa(id) ON DELETE CASCADE,
    estado text NOT NULL DEFAULT 'nuevo' CHECK (estado IN ('nuevo', 'empacado', 'en_camino', 'entregado', 'cancelado')),
    origen text NOT NULL DEFAULT 'panel' CHECK (origen IN ('panel', 'api')),
    externo text, -- número del pedido en el software de la empresa
    destinatario text NOT NULL, telefono text NOT NULL, direccion text NOT NULL,
    ciudad text NOT NULL CHECK (ciudad IN ('Buenaventura', 'Cali')),
    empaque text NOT NULL DEFAULT 'caja' CHECK (empaque IN ('sobre', 'bolsa', 'caja', 'fragil')),
    items jsonb NOT NULL, nota text, tarifa numeric NOT NULL DEFAULT 0,
    factura_numero text, factura_cufe text CHECK (factura_cufe IS NULL OR factura_cufe ~ '^[0-9a-f]{96}$'),
    seguimiento text, -- código del pedido con repartidor
    creado_at timestamptz NOT NULL DEFAULT now(), actualizado_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS empresa_despachos_empresa_idx ON public.empresa_despachos (empresa_id, id DESC);
CREATE UNIQUE INDEX IF NOT EXISTS empresa_despachos_externo_uq ON public.empresa_despachos (empresa_id, externo) WHERE externo IS NOT NULL AND estado <> 'cancelado';
CREATE TABLE IF NOT EXISTS public.empresa_movimientos (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    producto_id bigint NOT NULL REFERENCES public.empresa_productos(id) ON DELETE CASCADE,
    cantidad integer NOT NULL CHECK (cantidad <> 0), motivo text NOT NULL, referencia text,
    creado_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS empresa_movimientos_producto_idx ON public.empresa_movimientos (producto_id, id DESC);
CREATE TABLE IF NOT EXISTS public.empresa_llaves (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    empresa_id uuid NOT NULL REFERENCES public.cuentas_empresa(id) ON DELETE CASCADE,
    nombre text NOT NULL, final text NOT NULL, hash text NOT NULL UNIQUE,
    creada_at timestamptz NOT NULL DEFAULT now(), usada_at timestamptz, revocada_at timestamptz
);
DO $$ DECLARE t text; BEGIN
    FOREACH t IN ARRAY ARRAY['empresa_productos', 'empresa_ingresos', 'empresa_despachos', 'empresa_movimientos', 'empresa_llaves'] LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY; REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated; GRANT ALL ON public.%I TO service_role', t, t, t);
    END LOOP;
END $$;

-- ── Ayudas internas ──
CREATE OR REPLACE FUNCTION public.mi_empresa() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT id FROM public.cuentas_empresa WHERE profile_id = public.domix_uid() AND is_active AND public.domix_rol() = 'empresa';
$$;
CREATE OR REPLACE FUNCTION public.empresa_entero(p text) RETURNS integer LANGUAGE sql IMMUTABLE SET search_path = public AS $$
    SELECT CASE WHEN p ~ '^\d{1,6}$' THEN p::integer ELSE 0 END;
$$;
CREATE OR REPLACE FUNCTION public.empresa_codigo(p_pre text) RETURNS text LANGUAGE sql VOLATILE SET search_path = public AS $$
    SELECT p_pre || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 7));
$$;
CREATE OR REPLACE FUNCTION public.empresa_avisar(p_empresa uuid) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
    SELECT public.avisar_domix('en-vivo', jsonb_build_object('refs', jsonb_build_array('panel', 'empresa:' || p_empresa)));
$$;
CREATE OR REPLACE FUNCTION public.empresa_despacho_json(d public.empresa_despachos) RETURNS jsonb LANGUAGE sql STABLE SET search_path = public AS $$
    SELECT jsonb_build_object('codigo', d.codigo, 'estado', d.estado, 'origen', d.origen, 'externo', d.externo, 'destinatario', d.destinatario, 'telefono', d.telefono, 'direccion', d.direccion,
        'ciudad', d.ciudad, 'empaque', d.empaque, 'items', d.items, 'nota', d.nota, 'tarifa', d.tarifa, 'factura', CASE WHEN d.factura_numero IS NOT NULL OR d.factura_cufe IS NOT NULL
        THEN jsonb_build_object('numero', d.factura_numero, 'cufe', d.factura_cufe) END, 'seguimiento', d.seguimiento, 'creado_at', d.creado_at, 'actualizado_at', d.actualizado_at);
$$;

-- ── Cuenta ──
CREATE OR REPLACE FUNCTION public.empresa_registrar(p jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
    v_nombre text := left(trim(coalesce(p->>'empresa', '')), 80); v_contacto text := left(trim(coalesce(p->>'contacto', '')), 80);
    v_tel text := public.norm_tel(p->>'telefono'); v_mail text := nullif(lower(trim(coalesce(p->>'correo', ''))), ''); v_nit text := nullif(left(regexp_replace(coalesce(p->>'nit', ''), '[^0-9-]', '', 'g'), 15), '');
    v_id uuid; v_emp uuid;
BEGIN
    IF length(v_nombre) < 2 OR length(v_contacto) < 2 THEN RETURN jsonb_build_object('ok', false, 'error', 'Escribe el nombre de la empresa y el tuyo.'); END IF;
    IF length(coalesce(v_tel, '')) < 10 THEN RETURN jsonb_build_object('ok', false, 'error', 'Revisa el celular.'); END IF;
    IF v_mail IS NOT NULL AND v_mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN RETURN jsonb_build_object('ok', false, 'error', 'Revisa el correo.'); END IF;
    IF length(coalesce(p->>'clave', '')) < 8 THEN RETURN jsonb_build_object('ok', false, 'error', 'La clave debe tener al menos 8 caracteres.'); END IF;
    IF EXISTS (SELECT 1 FROM public.profiles WHERE public.norm_tel(phone_number) = v_tel OR (v_mail IS NOT NULL AND lower(email) = v_mail)) THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Ese celular o correo ya tiene cuenta. Entra con tu clave.');
    END IF;
    IF (SELECT count(*) FROM public.cuentas_empresa WHERE profile_id IS NOT NULL AND created_at > now() - interval '1 hour') >= 40 THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Hay muchos registros ahora mismo. Intenta en unos minutos.');
    END IF;
    INSERT INTO public.profiles (phone_number, first_name, role, email, is_active) VALUES (v_tel, v_contacto, 'empresa', v_mail, true) RETURNING id INTO v_id;
    PERFORM public.asignar_clave(v_id, p->>'clave');
    -- Siempre una cuenta nueva: el celular no está confirmado y no debe heredar convenios ni datos de otra.
    INSERT INTO public.cuentas_empresa (nombre_comercio, nit_o_doc, contacto_nombre, telefono, correo, direccion_recogida, profile_id, nicho, ciudad)
    VALUES (v_nombre, v_nit, v_contacto, v_tel, v_mail, left(trim(coalesce(p->>'direccion', '')), 200), v_id, left(coalesce(p->>'nicho', 'otro'), 30), CASE WHEN p->>'ciudad' = 'Cali' THEN 'Cali' ELSE 'Buenaventura' END) RETURNING id INTO v_emp;
    PERFORM public.empresa_avisar(v_emp);
    RETURN jsonb_build_object('ok', true);
END $$;

CREATE OR REPLACE FUNCTION public.empresa_inicio() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v uuid := public.mi_empresa(); e public.cuentas_empresa;
BEGIN
    IF v IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'sin_permiso'); END IF;
    SELECT * INTO e FROM public.cuentas_empresa WHERE id = v;
    RETURN jsonb_build_object('ok', true,
        'empresa', jsonb_build_object('id', e.id, 'nombre', e.nombre_comercio, 'nit', e.nit_o_doc, 'contacto', e.contacto_nombre, 'telefono', e.telefono, 'correo', e.correo, 'direccion', e.direccion_recogida, 'ciudad', e.ciudad, 'nicho', e.nicho, 'tarifa', coalesce(nullif(e.tarifa_acordada_unidad, 0), 6000)),
        'productos', coalesce((SELECT jsonb_agg(jsonb_build_object('id', x.id, 'sku', x.sku, 'nombre', x.nombre, 'largo', x.largo_cm, 'ancho', x.ancho_cm, 'alto', x.alto_cm, 'peso', x.peso_kg, 'stock', x.stock, 'minimo', x.minimo) ORDER BY x.nombre) FROM public.empresa_productos x WHERE x.empresa_id = v AND x.activo), '[]'::jsonb),
        'ingresos', coalesce((SELECT jsonb_agg(to_jsonb(i) - 'empresa_id' ORDER BY i.id DESC) FROM (SELECT * FROM public.empresa_ingresos WHERE empresa_id = v ORDER BY id DESC LIMIT 60) i), '[]'::jsonb),
        'despachos', coalesce((SELECT jsonb_agg(public.empresa_despacho_json(d) ORDER BY d.id DESC) FROM (SELECT * FROM public.empresa_despachos WHERE empresa_id = v ORDER BY id DESC LIMIT 200) d), '[]'::jsonb),
        'llaves', coalesce((SELECT jsonb_agg(jsonb_build_object('id', l.id, 'nombre', l.nombre, 'final', l.final, 'creada_at', l.creada_at, 'usada_at', l.usada_at) ORDER BY l.id DESC) FROM public.empresa_llaves l WHERE l.empresa_id = v AND l.revocada_at IS NULL), '[]'::jsonb));
END $$;

-- ── Productos ──
CREATE OR REPLACE FUNCTION public.empresa_producto_guardar(p jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v uuid := public.mi_empresa(); v_id bigint; v_sku text := upper(left(regexp_replace(coalesce(p->>'sku', ''), '[^A-Za-z0-9._-]', '', 'g'), 30)); v_nom text := left(trim(coalesce(p->>'nombre', '')), 90);
BEGIN
    IF v IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'Inicia sesión de nuevo.'); END IF;
    IF length(v_nom) < 2 THEN RETURN jsonb_build_object('ok', false, 'error', 'Escribe el nombre del producto.'); END IF;
    IF v_sku = '' THEN v_sku := public.empresa_codigo('P'); END IF;
    IF nullif(p->>'id', '') IS NOT NULL THEN
        UPDATE public.empresa_productos SET sku = v_sku, nombre = v_nom, largo_cm = (p->>'largo')::numeric, ancho_cm = (p->>'ancho')::numeric, alto_cm = (p->>'alto')::numeric, peso_kg = (p->>'peso')::numeric, minimo = public.empresa_entero(p->>'minimo')
         WHERE id = (p->>'id')::bigint AND empresa_id = v RETURNING id INTO v_id;
        IF v_id IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'No encontramos ese producto.'); END IF;
    ELSE
        IF (SELECT count(*) FROM public.empresa_productos WHERE empresa_id = v) >= 5000 THEN RETURN jsonb_build_object('ok', false, 'error', 'Llegaste al máximo de productos. Escríbenos para ampliarlo.'); END IF;
        INSERT INTO public.empresa_productos (empresa_id, sku, nombre, largo_cm, ancho_cm, alto_cm, peso_kg, minimo)
        VALUES (v, v_sku, v_nom, (p->>'largo')::numeric, (p->>'ancho')::numeric, (p->>'alto')::numeric, (p->>'peso')::numeric, public.empresa_entero(coalesce(p->>'minimo', '5'))) RETURNING id INTO v_id;
    END IF;
    RETURN jsonb_build_object('ok', true, 'id', v_id);
EXCEPTION
    WHEN unique_violation THEN RETURN jsonb_build_object('ok', false, 'error', 'Ya tienes un producto con esa referencia.');
    WHEN check_violation OR not_null_violation OR invalid_text_representation OR numeric_value_out_of_range THEN RETURN jsonb_build_object('ok', false, 'error', 'Revisa las medidas y el peso.');
END $$;

CREATE OR REPLACE FUNCTION public.empresa_producto_archivar(p_id bigint) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v uuid := public.mi_empresa(); v_stock int;
BEGIN
    SELECT stock INTO v_stock FROM public.empresa_productos WHERE id = p_id AND empresa_id = v AND activo;
    IF v_stock IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'No encontramos ese producto.'); END IF;
    IF v_stock > 0 THEN RETURN jsonb_build_object('ok', false, 'error', 'Todavía tiene unidades en bodega.'); END IF;
    UPDATE public.empresa_productos SET activo = false, sku = left(sku, 20) || '~' || id WHERE id = p_id;
    RETURN jsonb_build_object('ok', true);
END $$;

-- ── Cajas hacia la bodega ──
CREATE OR REPLACE FUNCTION public.empresa_ingreso_crear(p jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v uuid := public.mi_empresa(); c jsonb; i jsonb; v_cajas jsonb := '[]'; v_items jsonb; v_prod public.empresa_productos; v_n int := 0; v_cant int; v_cod text; v_fecha date; v_hoy date := (now() AT TIME ZONE 'America/Bogota')::date;
BEGIN
    IF v IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'Inicia sesión de nuevo.'); END IF;
    IF coalesce(p->>'fecha', '') !~ '^\d{4}-\d{2}-\d{2}$' THEN RETURN jsonb_build_object('ok', false, 'error', 'Elige el día.'); END IF;
    v_fecha := (p->>'fecha')::date;
    IF v_fecha < v_hoy OR v_fecha > v_hoy + 60 THEN RETURN jsonb_build_object('ok', false, 'error', 'Elige un día entre hoy y dos meses.'); END IF;
    IF coalesce(p->>'modo', '') NOT IN ('llevo', 'recogen') OR coalesce(p->>'bodega', '') NOT IN ('Buenaventura', 'Cali') THEN RETURN jsonb_build_object('ok', false, 'error', 'Elige la bodega y cómo llegan las cajas.'); END IF;
    IF p->>'modo' = 'recogen' AND length(trim(coalesce(p->>'direccion', ''))) < 5 THEN RETURN jsonb_build_object('ok', false, 'error', 'Escribe dónde recogemos.'); END IF;
    IF jsonb_typeof(p->'cajas') IS DISTINCT FROM 'array' OR jsonb_array_length(p->'cajas') NOT BETWEEN 1 AND 100 THEN RETURN jsonb_build_object('ok', false, 'error', 'Arma al menos una caja.'); END IF;
    FOR c IN SELECT * FROM jsonb_array_elements(p->'cajas') LOOP
        v_n := v_n + 1; v_items := '[]';
        IF jsonb_typeof(c->'items') IS DISTINCT FROM 'array' OR jsonb_array_length(c->'items') NOT BETWEEN 1 AND 50 THEN RETURN jsonb_build_object('ok', false, 'error', 'La caja ' || v_n || ' está vacía.'); END IF;
        FOR i IN SELECT * FROM jsonb_array_elements(c->'items') LOOP
            v_cant := public.empresa_entero(i->>'cantidad');
            SELECT * INTO v_prod FROM public.empresa_productos WHERE id = public.empresa_entero(i->>'id') AND empresa_id = v AND activo;
            IF NOT FOUND OR v_cant < 1 THEN RETURN jsonb_build_object('ok', false, 'error', 'Revisa los productos de la caja ' || v_n || '.'); END IF;
            v_items := v_items || jsonb_build_object('id', v_prod.id, 'sku', v_prod.sku, 'nombre', v_prod.nombre, 'cantidad', v_cant);
        END LOOP;
        v_cajas := v_cajas || jsonb_build_object('n', v_n, 'largo', greatest(1, least(300, public.empresa_entero(c->>'largo'))), 'ancho', greatest(1, least(300, public.empresa_entero(c->>'ancho'))), 'alto', greatest(1, least(300, public.empresa_entero(c->>'alto'))),
            'peso', round(greatest(0.1, least(1000, coalesce(nullif(regexp_replace(c->>'peso', '[^0-9.]', '', 'g'), '')::numeric, 1))), 1), 'items', v_items);
    END LOOP;
    v_cod := public.empresa_codigo('ING');
    INSERT INTO public.empresa_ingresos (codigo, empresa_id, bodega, modo, direccion, fecha, cajas, nota)
    VALUES (v_cod, v, p->>'bodega', p->>'modo', nullif(left(trim(coalesce(p->>'direccion', '')), 200), ''), v_fecha, v_cajas, nullif(left(trim(coalesce(p->>'nota', '')), 300), ''));
    PERFORM public.empresa_avisar(v);
    RETURN jsonb_build_object('ok', true, 'codigo', v_cod);
EXCEPTION WHEN datetime_field_overflow OR invalid_text_representation THEN RETURN jsonb_build_object('ok', false, 'error', 'Revisa los datos de las cajas.');
END $$;

CREATE OR REPLACE FUNCTION public.empresa_ingreso_cancelar(p_codigo text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v uuid := public.mi_empresa();
BEGIN
    UPDATE public.empresa_ingresos SET estado = 'cancelado' WHERE codigo = p_codigo AND empresa_id = v AND estado = 'por_llegar';
    IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'Ese ingreso ya no se puede cancelar.'); END IF;
    PERFORM public.empresa_avisar(v);
    RETURN jsonb_build_object('ok', true);
END $$;

-- ── Despachos (los usa el panel y la conexión con otros programas) ──
CREATE OR REPLACE FUNCTION public.empresa_despachar(v uuid, p jsonb, p_origen text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE i jsonb; v_items jsonb := '[]'; v_prod public.empresa_productos; v_cant int; v_cod text; v_tel text := public.norm_tel(p->>'telefono'); v_ext text := nullif(left(trim(coalesce(p->>'externo', '')), 60), ''); v_cufe text := nullif(lower(trim(coalesce(p#>>'{factura,cufe}', ''))), ''); v_ya public.empresa_despachos;
BEGIN
    IF v_ext IS NOT NULL THEN
        SELECT * INTO v_ya FROM public.empresa_despachos WHERE empresa_id = v AND externo = v_ext AND estado <> 'cancelado';
        IF FOUND THEN RETURN jsonb_build_object('ok', true, 'repetido', true, 'codigo', v_ya.codigo); END IF;
    END IF;
    IF length(trim(coalesce(p->>'destinatario', ''))) < 2 THEN RETURN jsonb_build_object('ok', false, 'error', 'Escribe quién recibe.'); END IF;
    IF length(coalesce(v_tel, '')) < 10 THEN RETURN jsonb_build_object('ok', false, 'error', 'Revisa el celular de quien recibe.'); END IF;
    IF length(trim(coalesce(p->>'direccion', ''))) < 5 OR coalesce(p->>'ciudad', '') NOT IN ('Buenaventura', 'Cali') THEN RETURN jsonb_build_object('ok', false, 'error', 'Escribe la dirección y la ciudad (Buenaventura o Cali).'); END IF;
    IF coalesce(p->>'empaque', 'caja') NOT IN ('sobre', 'bolsa', 'caja', 'fragil') THEN RETURN jsonb_build_object('ok', false, 'error', 'Ese empaque no existe.'); END IF;
    IF v_cufe IS NOT NULL AND v_cufe !~ '^[0-9a-f]{96}$' THEN RETURN jsonb_build_object('ok', false, 'error', 'El CUFE tiene 96 caracteres. Cópialo completo de la factura.'); END IF;
    IF jsonb_typeof(p->'items') IS DISTINCT FROM 'array' OR jsonb_array_length(p->'items') NOT BETWEEN 1 AND 50 THEN RETURN jsonb_build_object('ok', false, 'error', 'Elige al menos un producto.'); END IF;
    v_cod := public.empresa_codigo('ENV');
    -- Se descuenta en orden de id para que dos pedidos a la vez no se bloqueen entre sí.
    FOR i IN SELECT x FROM jsonb_array_elements(p->'items') x ORDER BY public.empresa_entero(x->>'id'), x->>'sku' LOOP
        v_cant := public.empresa_entero(i->>'cantidad');
        IF v_cant < 1 THEN RAISE EXCEPTION 'Revisa las cantidades.' USING errcode = 'P0001'; END IF;
        UPDATE public.empresa_productos SET stock = stock - v_cant WHERE empresa_id = v AND activo AND stock >= v_cant
           AND (id = public.empresa_entero(i->>'id') OR (i->>'id' IS NULL AND sku = upper(trim(coalesce(i->>'sku', ''))))) RETURNING * INTO v_prod;
        IF NOT FOUND THEN RAISE EXCEPTION 'No hay unidades suficientes de %.', coalesce((SELECT nombre FROM public.empresa_productos WHERE empresa_id = v AND (id = public.empresa_entero(i->>'id') OR sku = upper(i->>'sku')) LIMIT 1), i->>'sku', 'ese producto') USING errcode = 'P0001'; END IF;
        INSERT INTO public.empresa_movimientos (producto_id, cantidad, motivo, referencia) VALUES (v_prod.id, -v_cant, 'despacho', v_cod);
        v_items := v_items || jsonb_build_object('id', v_prod.id, 'sku', v_prod.sku, 'nombre', v_prod.nombre, 'cantidad', v_cant);
    END LOOP;
    INSERT INTO public.empresa_despachos (codigo, empresa_id, origen, externo, destinatario, telefono, direccion, ciudad, empaque, items, nota, tarifa, factura_numero, factura_cufe)
    VALUES (v_cod, v, p_origen, v_ext, left(trim(p->>'destinatario'), 90), v_tel, left(trim(p->>'direccion'), 200), p->>'ciudad', coalesce(p->>'empaque', 'caja'), v_items, nullif(left(trim(coalesce(p->>'nota', '')), 300), ''),
            (SELECT coalesce(nullif(tarifa_acordada_unidad, 0), 6000) FROM public.cuentas_empresa WHERE id = v), nullif(left(trim(coalesce(p#>>'{factura,numero}', '')), 30), ''), v_cufe);
    PERFORM public.empresa_avisar(v);
    RETURN jsonb_build_object('ok', true, 'codigo', v_cod);
EXCEPTION
    WHEN raise_exception THEN RETURN jsonb_build_object('ok', false, 'error', SQLERRM);
    WHEN unique_violation THEN RETURN jsonb_build_object('ok', false, 'error', 'Ese pedido ya se había enviado.');
END $$;
CREATE OR REPLACE FUNCTION public.empresa_despacho_anular(v uuid, p_codigo text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE d public.empresa_despachos; i jsonb;
BEGIN
    UPDATE public.empresa_despachos SET estado = 'cancelado', actualizado_at = now() WHERE codigo = p_codigo AND empresa_id = v AND estado IN ('nuevo', 'empacado') RETURNING * INTO d;
    IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'Ese envío ya salió y no se puede cancelar.'); END IF;
    FOR i IN SELECT * FROM jsonb_array_elements(d.items) LOOP
        UPDATE public.empresa_productos SET stock = stock + (i->>'cantidad')::int WHERE id = (i->>'id')::bigint;
        INSERT INTO public.empresa_movimientos (producto_id, cantidad, motivo, referencia) VALUES ((i->>'id')::bigint, (i->>'cantidad')::int, 'cancelado', d.codigo);
    END LOOP;
    PERFORM public.empresa_avisar(v);
    RETURN jsonb_build_object('ok', true);
END $$;
CREATE OR REPLACE FUNCTION public.empresa_despacho_crear(p jsonb) RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
    SELECT CASE WHEN public.mi_empresa() IS NULL THEN jsonb_build_object('ok', false, 'error', 'Inicia sesión de nuevo.') ELSE public.empresa_despachar(public.mi_empresa(), p, 'panel') END;
$$;
CREATE OR REPLACE FUNCTION public.empresa_despacho_cancelar(p_codigo text) RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
    SELECT CASE WHEN public.mi_empresa() IS NULL THEN jsonb_build_object('ok', false, 'error', 'Inicia sesión de nuevo.') ELSE public.empresa_despacho_anular(public.mi_empresa(), p_codigo) END;
$$;

-- ── Llaves para conectar otros programas: se muestran una sola vez y se guardan cifradas ──
CREATE OR REPLACE FUNCTION public.empresa_llave_crear(p_nombre text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v uuid := public.mi_empresa(); k text := 'dmx_' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
BEGIN
    IF v IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'Inicia sesión de nuevo.'); END IF;
    IF length(trim(coalesce(p_nombre, ''))) < 2 THEN RETURN jsonb_build_object('ok', false, 'error', 'Ponle un nombre a la llave.'); END IF;
    IF (SELECT count(*) FROM public.empresa_llaves WHERE empresa_id = v AND revocada_at IS NULL) >= 5 THEN RETURN jsonb_build_object('ok', false, 'error', 'Puedes tener hasta 5 llaves. Borra una primero.'); END IF;
    INSERT INTO public.empresa_llaves (empresa_id, nombre, final, hash) VALUES (v, left(trim(p_nombre), 40), right(k, 4), public.sha256_hex(k));
    RETURN jsonb_build_object('ok', true, 'llave', k);
END $$;
CREATE OR REPLACE FUNCTION public.empresa_llave_borrar(p_id bigint) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    UPDATE public.empresa_llaves SET revocada_at = now() WHERE id = p_id AND empresa_id = public.mi_empresa() AND revocada_at IS NULL;
    RETURN jsonb_build_object('ok', FOUND);
END $$;

-- La API pública entra por aquí, y solo con la llave de servicio de nuestro servidor.
CREATE OR REPLACE FUNCTION public.empresa_api(p_llave text, p_accion text, p jsonb DEFAULT '{}') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v uuid; d public.empresa_despachos;
BEGIN
    UPDATE public.empresa_llaves l SET usada_at = now() FROM public.cuentas_empresa e WHERE l.hash = public.sha256_hex(coalesce(p_llave, '')) AND l.revocada_at IS NULL AND e.id = l.empresa_id AND e.is_active RETURNING l.empresa_id INTO v;
    IF v IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'llave_invalida'); END IF;
    IF p_accion = 'productos' THEN
        RETURN jsonb_build_object('ok', true, 'productos', coalesce((SELECT jsonb_agg(jsonb_build_object('sku', sku, 'nombre', nombre, 'stock', stock, 'minimo', minimo) ORDER BY sku) FROM public.empresa_productos WHERE empresa_id = v AND activo), '[]'::jsonb));
    ELSIF p_accion = 'enviar' THEN RETURN public.empresa_despachar(v, p, 'api');
    ELSIF p_accion = 'cancelar' THEN RETURN public.empresa_despacho_anular(v, upper(p->>'codigo'));
    ELSIF p_accion = 'ver' THEN
        SELECT * INTO d FROM public.empresa_despachos WHERE empresa_id = v AND codigo = upper(p->>'codigo');
        RETURN CASE WHEN d.id IS NULL THEN jsonb_build_object('ok', false, 'error', 'no_existe') ELSE jsonb_build_object('ok', true, 'envio', public.empresa_despacho_json(d)) END;
    ELSIF p_accion = 'factura' THEN
        IF coalesce(p->>'cufe', '') <> '' AND lower(p->>'cufe') !~ '^[0-9a-f]{96}$' THEN RETURN jsonb_build_object('ok', false, 'error', 'El CUFE tiene 96 caracteres.'); END IF;
        UPDATE public.empresa_despachos SET factura_numero = coalesce(nullif(left(p->>'numero', 30), ''), factura_numero), factura_cufe = coalesce(nullif(lower(p->>'cufe'), ''), factura_cufe), actualizado_at = now() WHERE empresa_id = v AND codigo = upper(p->>'codigo');
        RETURN CASE WHEN FOUND THEN jsonb_build_object('ok', true) ELSE jsonb_build_object('ok', false, 'error', 'no_existe') END;
    END IF;
    RETURN jsonb_build_object('ok', false, 'error', 'no_existe');
END $$;

-- ── Equipo Domix ──
CREATE OR REPLACE FUNCTION public.empresas_panel() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF NOT public.es_equipo() THEN RAISE EXCEPTION 'no autorizado' USING errcode = '42501'; END IF;
    RETURN jsonb_build_object(
        'empresas', coalesce((SELECT jsonb_agg(jsonb_build_object('id', e.id, 'nombre', e.nombre_comercio, 'nit', e.nit_o_doc, 'contacto', e.contacto_nombre, 'telefono', e.telefono, 'ciudad', e.ciudad, 'nicho', e.nicho, 'tarifa', coalesce(nullif(e.tarifa_acordada_unidad, 0), 6000), 'activa', e.is_active,
            'unidades', (SELECT coalesce(sum(stock), 0) FROM public.empresa_productos WHERE empresa_id = e.id), 'envios_mes', (SELECT count(*) FROM public.empresa_despachos WHERE empresa_id = e.id AND estado <> 'cancelado' AND creado_at > date_trunc('month', now()))) ORDER BY e.nombre_comercio) FROM public.cuentas_empresa e WHERE e.profile_id IS NOT NULL), '[]'::jsonb),
        'ingresos', coalesce((SELECT jsonb_agg(to_jsonb(i) || jsonb_build_object('empresa', e.nombre_comercio) ORDER BY i.fecha, i.id) FROM public.empresa_ingresos i JOIN public.cuentas_empresa e ON e.id = i.empresa_id WHERE i.estado = 'por_llegar'), '[]'::jsonb),
        'despachos', coalesce((SELECT jsonb_agg(public.empresa_despacho_json(d) || jsonb_build_object('empresa', e.nombre_comercio) ORDER BY d.id) FROM public.empresa_despachos d JOIN public.cuentas_empresa e ON e.id = d.empresa_id
            WHERE d.estado IN ('nuevo', 'empacado', 'en_camino') OR (d.estado = 'entregado' AND d.actualizado_at > now() - interval '3 days')), '[]'::jsonb));
END $$;
CREATE OR REPLACE FUNCTION public.empresa_ingreso_recibir(p_codigo text, p_recibido jsonb, p_nota text DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE i public.empresa_ingresos; x record;
BEGIN
    IF NOT public.es_equipo() THEN RAISE EXCEPTION 'no autorizado' USING errcode = '42501'; END IF;
    SELECT * INTO i FROM public.empresa_ingresos WHERE codigo = p_codigo AND estado = 'por_llegar' FOR UPDATE;
    IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'Ese ingreso ya se recibió o se canceló.'); END IF;
    -- p_recibido: { "<id del producto>": unidades contadas }. Solo cuentan los productos anunciados.
    FOR x IN SELECT (it->>'id')::bigint AS id, public.empresa_entero(p_recibido->>(it->>'id')) AS n FROM jsonb_array_elements(i.cajas) c, jsonb_array_elements(c->'items') it GROUP BY 1, 2 ORDER BY 1 LOOP
        IF x.n > 0 THEN
            UPDATE public.empresa_productos SET stock = stock + x.n WHERE id = x.id AND empresa_id = i.empresa_id;
            INSERT INTO public.empresa_movimientos (producto_id, cantidad, motivo, referencia) VALUES (x.id, x.n, 'ingreso', i.codigo);
        END IF;
    END LOOP;
    UPDATE public.empresa_ingresos SET estado = 'recibido', recibido = p_recibido, nota = coalesce(nullif(left(trim(coalesce(p_nota, '')), 300), ''), nota), recibido_at = now() WHERE id = i.id;
    PERFORM public.empresa_avisar(i.empresa_id);
    PERFORM public.avisar_domix('push-aviso', jsonb_build_object('referencia', 'conductor:' || (SELECT profile_id FROM public.cuentas_empresa WHERE id = i.empresa_id), 'titulo', 'Tus cajas llegaron a la bodega', 'cuerpo', i.codigo || ' ya está en tu inventario', 'url', '/empresa/inventario'));
    RETURN jsonb_build_object('ok', true);
END $$;
CREATE OR REPLACE FUNCTION public.empresa_despacho_mover(p_codigo text, p_estado text, p_seguimiento text DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE d public.empresa_despachos;
BEGIN
    IF NOT public.es_equipo() THEN RAISE EXCEPTION 'no autorizado' USING errcode = '42501'; END IF;
    IF p_estado NOT IN ('nuevo', 'empacado', 'en_camino', 'entregado') THEN RETURN jsonb_build_object('ok', false, 'error', 'Ese estado no existe.'); END IF;
    UPDATE public.empresa_despachos SET estado = p_estado, seguimiento = coalesce(nullif(lower(trim(coalesce(p_seguimiento, ''))), ''), seguimiento), actualizado_at = now() WHERE codigo = p_codigo AND estado <> 'cancelado' RETURNING * INTO d;
    IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'Ese envío se canceló.'); END IF;
    PERFORM public.empresa_avisar(d.empresa_id);
    IF p_estado = 'entregado' THEN
        PERFORM public.avisar_domix('push-aviso', jsonb_build_object('referencia', 'conductor:' || (SELECT profile_id FROM public.cuentas_empresa WHERE id = d.empresa_id), 'titulo', 'Envío entregado', 'cuerpo', d.destinatario || ', ' || d.codigo, 'url', '/empresa/envios'));
    END IF;
    RETURN jsonb_build_object('ok', true);
END $$;

-- ── Soporte también para empresas ──
ALTER TABLE public.soporte_casos DROP CONSTRAINT IF EXISTS soporte_casos_autor_rol_check;
ALTER TABLE public.soporte_casos ADD CONSTRAINT soporte_casos_autor_rol_check CHECK (autor_rol IN ('cliente', 'repartidor', 'conductor', 'empresa'));
DO $$ DECLARE f text; d text; BEGIN
    FOREACH f IN ARRAY ARRAY['public.soporte_crear(jsonb)', 'public.soporte_mios(text,text)'] LOOP
        d := replace(pg_get_functiondef(f::regprocedure), 'public.domix_rol() = ''courier''', 'public.domix_rol() IN (''courier'', ''empresa'')');
        d := replace(d, 'v_rol := CASE WHEN EXISTS', 'v_rol := CASE WHEN public.domix_rol() = ''empresa'' THEN ''empresa'' WHEN EXISTS');
        EXECUTE d;
    END LOOP;
END $$;

DO $$ DECLARE f record; BEGIN
    FOR f IN SELECT p.oid::regprocedure AS s, p.proname AS n FROM pg_proc p JOIN pg_namespace x ON x.oid = p.pronamespace WHERE x.nspname = 'public' AND (p.proname LIKE 'empresa\_%' OR p.proname IN ('empresas_panel', 'mi_empresa')) LOOP
        EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f.s);
        IF f.n IN ('empresa_registrar', 'empresa_inicio', 'empresa_producto_guardar', 'empresa_producto_archivar', 'empresa_ingreso_crear', 'empresa_ingreso_cancelar', 'empresa_despacho_crear', 'empresa_despacho_cancelar', 'empresa_llave_crear', 'empresa_llave_borrar',
                   'empresas_panel', 'empresa_ingreso_recibir', 'empresa_despacho_mover') THEN EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO anon, authenticated', f.s); END IF;
        EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', f.s);
    END LOOP;
END $$;
COMMIT;
NOTIFY pgrst, 'reload schema';
