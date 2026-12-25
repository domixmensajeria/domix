-- ============================================================
-- Domix — Migración 52: Rol Coordinador, Bandeja IA y Entrega Masiva B2B
--
-- 1. Agrega el rol 'coordinador' (reemplazo operativo de despachador) y permite
--    gestionar cuentas desde Equipo sin exponer finanzas ni tarifas.
-- 2. Permite al Coordinador operar pedidos, Viajes a Cali, Entrega Masiva,
--    conductores y Bandeja WhatsApp, manteniendo payouts, wallets y tarifas
--    exclusivos de 'admin'.
-- 3. Crea tablas y RPCs para Entrega Masiva (cuentas_empresa + entregas_masivas).
-- ============================================================

-- 1) Actualizar restricción de roles en profiles
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles
    ADD CONSTRAINT profiles_role_check
    CHECK (role IN ('client', 'courier', 'admin', 'coordinador', 'despachador'));

-- 2) Permitir a coordinadores usar admin_delivery_pin y modificar pedidos operativos
CREATE OR REPLACE FUNCTION public.admin_delivery_pin(p_request_id uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF public.domix_rol() NOT IN ('admin', 'coordinador', 'despachador') THEN
        RAISE EXCEPTION 'no autorizado' USING ERRCODE = '42501';
    END IF;
    RETURN public.admin_delivery_pin_impl(p_request_id);
END $$;
GRANT EXECUTE ON FUNCTION public.admin_delivery_pin(uuid) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.proteger_pedido() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
    IF current_user IN ('anon', 'authenticated')
       AND public.domix_rol() NOT IN ('admin', 'coordinador', 'despachador') THEN
        IF new.status = 'delivered' AND old.status IS DISTINCT FROM 'delivered' THEN
            RAISE EXCEPTION 'La entrega se confirma con el PIN' USING ERRCODE = '42501';
        END IF;
        IF (new.price, new.tip, new.tracking_code, new.service_type, new.contact_phone, new.pickup_address, new.dropoff_address, new.branch_id, new.client_id)
           IS DISTINCT FROM
           (old.price, old.tip, old.tracking_code, old.service_type, old.contact_phone, old.pickup_address, old.dropoff_address, old.branch_id, old.client_id) THEN
            RAISE EXCEPTION 'Campo no editable' USING ERRCODE = '42501';
        END IF;
    END IF;
    RETURN new;
END $$;

-- 3) Políticas RLS operativas para Coordinador (sin finanzas ni tarifas)
DROP POLICY IF EXISTS sr_admin ON public.service_requests;
CREATE POLICY sr_admin ON public.service_requests FOR ALL
    USING (public.domix_rol() IN ('admin', 'coordinador', 'despachador'))
    WITH CHECK (public.domix_rol() IN ('admin', 'coordinador', 'despachador'));

DROP POLICY IF EXISTS tp_admin ON public.tracking_points;
CREATE POLICY tp_admin ON public.tracking_points FOR ALL
    USING (public.domix_rol() IN ('admin', 'coordinador', 'despachador'))
    WITH CHECK (public.domix_rol() IN ('admin', 'coordinador', 'despachador'));

DROP POLICY IF EXISTS wc_admin ON public.whatsapp_conversations;
CREATE POLICY wc_admin ON public.whatsapp_conversations FOR ALL
    USING (public.domix_rol() IN ('admin', 'coordinador', 'despachador'))
    WITH CHECK (public.domix_rol() IN ('admin', 'coordinador', 'despachador'));

DROP POLICY IF EXISTS wm_admin ON public.whatsapp_messages;
CREATE POLICY wm_admin ON public.whatsapp_messages FOR ALL
    USING (public.domix_rol() IN ('admin', 'coordinador', 'despachador'))
    WITH CHECK (public.domix_rol() IN ('admin', 'coordinador', 'despachador'));

-- Lectura operativa de flota y sedes (sin permitir editar tarifas ni payouts)
DROP POLICY IF EXISTS prof_coordinador_leer ON public.profiles;
CREATE POLICY prof_coordinador_leer ON public.profiles FOR SELECT
    USING (public.domix_rol() IN ('coordinador', 'despachador'));

DROP POLICY IF EXISTS cp_coordinador_leer ON public.courier_profiles;
CREATE POLICY cp_coordinador_leer ON public.courier_profiles FOR SELECT
    USING (public.domix_rol() IN ('coordinador', 'despachador'));

DROP POLICY IF EXISTS doc_coordinador_leer ON public.courier_documents;
CREATE POLICY doc_coordinador_leer ON public.courier_documents FOR SELECT
    USING (public.domix_rol() IN ('coordinador', 'despachador'));

DROP POLICY IF EXISTS veh_coordinador_leer ON public.vehicles;
CREATE POLICY veh_coordinador_leer ON public.vehicles FOR SELECT
    USING (public.domix_rol() IN ('coordinador', 'despachador'));

DROP POLICY IF EXISTS br_leer ON public.branches;
CREATE POLICY br_leer ON public.branches FOR SELECT
    USING (public.domix_rol() IN ('admin', 'coordinador', 'despachador', 'courier'));

-- Viajes a Cali y encomiendas intermunicipales para Coordinador
DROP POLICY IF EXISTS cali_salidas_admin ON public.cali_salidas;
CREATE POLICY cali_salidas_admin ON public.cali_salidas FOR ALL
    USING (public.domix_rol() IN ('admin', 'coordinador', 'despachador'))
    WITH CHECK (public.domix_rol() IN ('admin', 'coordinador', 'despachador'));

DROP POLICY IF EXISTS cali_reservas_admin ON public.cali_reservas;
CREATE POLICY cali_reservas_admin ON public.cali_reservas FOR ALL
    USING (public.domix_rol() IN ('admin', 'coordinador', 'despachador'))
    WITH CHECK (public.domix_rol() IN ('admin', 'coordinador', 'despachador'));

DROP POLICY IF EXISTS cali_encomiendas_admin ON public.cali_encomiendas;
CREATE POLICY cali_encomiendas_admin ON public.cali_encomiendas FOR ALL
    USING (public.domix_rol() IN ('admin', 'coordinador', 'despachador'))
    WITH CHECK (public.domix_rol() IN ('admin', 'coordinador', 'despachador'));

-- 4) Gestión de cuentas de Coordinadores (solo admin)
CREATE OR REPLACE FUNCTION public.listar_equipo_panel()
RETURNS TABLE (
    id uuid,
    first_name text,
    last_name text,
    phone_number text,
    email text,
    role text,
    is_active boolean,
    created_at timestamp with time zone,
    last_login_at timestamp with time zone
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF public.domix_rol() <> 'admin' THEN
        RAISE EXCEPTION 'no autorizado' USING ERRCODE = '42501';
    END IF;
    RETURN QUERY
    SELECT p.id, p.first_name, p.last_name, p.phone_number, p.email, p.role, p.is_active, p.created_at, p.last_login_at
      FROM public.profiles p
     WHERE p.role IN ('admin', 'coordinador', 'despachador')
     ORDER BY CASE p.role WHEN 'admin' THEN 1 ELSE 2 END, p.created_at DESC;
END $$;
GRANT EXECUTE ON FUNCTION public.listar_equipo_panel() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.crear_cuenta_panel(
    p_nombre text,
    p_apellido text,
    p_celular text,
    p_correo text,
    p_clave text,
    p_rol text DEFAULT 'coordinador'
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_rol text := lower(trim(coalesce(p_rol, 'coordinador')));
    v_cel text := regexp_replace(coalesce(p_celular, ''), '\D', '', 'g');
    v_mail text := NULLIF(lower(trim(coalesce(p_correo, ''))), '');
    v_id uuid;
BEGIN
    IF public.domix_rol() <> 'admin' THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Solo un administrador puede crear cuentas del panel.');
    END IF;
    IF v_rol NOT IN ('admin', 'coordinador') THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Rol inválido.');
    END IF;
    IF length(trim(coalesce(p_nombre, ''))) < 2 THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Escribe un nombre válido.');
    END IF;
    IF length(coalesce(p_clave, '')) < 6 THEN
        RETURN jsonb_build_object('ok', false, 'error', 'La clave debe tener al menos 6 caracteres.');
    END IF;
    IF v_cel = '' AND v_mail IS NULL THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Ingresa celular o correo electrónico.');
    END IF;

    IF v_cel <> '' AND EXISTS (SELECT 1 FROM public.profiles WHERE phone_number = v_cel) THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Ya existe una cuenta registrada con ese celular.');
    END IF;
    IF v_mail IS NOT NULL AND EXISTS (SELECT 1 FROM public.profiles WHERE lower(email) = v_mail) THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Ya existe una cuenta registrada con ese correo.');
    END IF;

    INSERT INTO public.profiles (
        first_name, last_name, phone_number, email, role, is_active, password_hash
    ) VALUES (
        trim(p_nombre),
        NULLIF(trim(coalesce(p_apellido, '')), ''),
        CASE WHEN v_cel <> '' THEN v_cel ELSE 'coord_' || substr(replace(uuid_generate_v4()::text, '-', ''), 1, 8) END,
        v_mail,
        v_rol,
        true,
        crypt(p_clave, gen_salt('bf', 10))
    )
    RETURNING id INTO v_id;

    RETURN jsonb_build_object('ok', true, 'id', v_id, 'role', v_rol);
END $$;
GRANT EXECUTE ON FUNCTION public.crear_cuenta_panel(text, text, text, text, text, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.toggle_usuario_panel(p_profile_id uuid, p_activo boolean)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF public.domix_rol() <> 'admin' THEN
        RAISE EXCEPTION 'no autorizado' USING ERRCODE = '42501';
    END IF;
    IF p_profile_id = public.domix_uid() THEN
        RETURN false;
    END IF;
    UPDATE public.profiles
       SET is_active = coalesce(p_activo, true)
     WHERE id = p_profile_id AND role IN ('admin', 'coordinador', 'despachador');
    IF NOT coalesce(p_activo, true) THEN
        DELETE FROM public.sessions WHERE profile_id = p_profile_id;
    END IF;
    RETURN true;
END $$;
GRANT EXECUTE ON FUNCTION public.toggle_usuario_panel(uuid, boolean) TO anon, authenticated;

-- 5) Entrega Masiva B2B (Empresas Aliadas y Lotes Programados)
CREATE TABLE IF NOT EXISTS public.cuentas_empresa (
    id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
    nombre_comercio text NOT NULL,
    nit_o_doc text,
    contacto_nombre text NOT NULL,
    telefono text NOT NULL,
    correo text,
    direccion_recogida text NOT NULL,
    tarifa_acordada_unidad numeric,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.entregas_masivas (
    id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
    codigo text NOT NULL UNIQUE,
    empresa_id uuid REFERENCES public.cuentas_empresa(id) ON DELETE SET NULL,
    nombre_comercio text NOT NULL,
    contacto_nombre text NOT NULL,
    telefono text NOT NULL,
    fecha_programada date NOT NULL,
    franja_horaria text NOT NULL DEFAULT 'manana' CHECK (franja_horaria IN ('manana', 'tarde', 'todo_el_dia')),
    direccion_recogida text NOT NULL,
    cantidad_unidades integer NOT NULL CHECK (cantidad_unidades >= 1 AND cantidad_unidades <= 500),
    descripcion_carga text NOT NULL,
    destinos jsonb NOT NULL DEFAULT '[]'::jsonb,
    precio_unitario_estimado numeric NOT NULL DEFAULT 5000,
    total_estimado numeric NOT NULL DEFAULT 0,
    payment_method text NOT NULL DEFAULT 'cash',
    estado text NOT NULL DEFAULT 'programada' CHECK (estado IN ('programada', 'confirmada', 'en_ruta', 'completada', 'cancelada')),
    notas_admin text,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS entregas_masivas_fecha_idx ON public.entregas_masivas(fecha_programada DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS entregas_masivas_tel_idx ON public.entregas_masivas(telefono);

ALTER TABLE public.cuentas_empresa ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entregas_masivas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ce_panel ON public.cuentas_empresa;
CREATE POLICY ce_panel ON public.cuentas_empresa FOR ALL
    USING (public.domix_rol() IN ('admin', 'coordinador', 'despachador'))
    WITH CHECK (public.domix_rol() IN ('admin', 'coordinador', 'despachador'));

DROP POLICY IF EXISTS em_panel ON public.entregas_masivas;
CREATE POLICY em_panel ON public.entregas_masivas FOR ALL
    USING (public.domix_rol() IN ('admin', 'coordinador', 'despachador'))
    WITH CHECK (public.domix_rol() IN ('admin', 'coordinador', 'despachador'));

-- RPC público para que comercios o negocios programen su entrega masiva (hoy o mañana)
CREATE OR REPLACE FUNCTION public.crear_entrega_masiva(p jsonb)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_comercio text := trim(coalesce(p->>'nombre_comercio', ''));
    v_contacto text := trim(coalesce(p->>'contacto_nombre', ''));
    v_tel text := right(regexp_replace(coalesce(p->>'telefono', ''), '\D', '', 'g'), 10);
    v_correo text := NULLIF(trim(coalesce(p->>'correo', '')), '');
    v_nit text := NULLIF(trim(coalesce(p->>'nit_o_doc', '')), '');
    v_dir text := trim(coalesce(p->>'direccion_recogida', ''));
    v_desc text := trim(coalesce(p->>'descripcion_carga', ''));
    v_franja text := lower(coalesce(p->>'franja_horaria', 'manana'));
    v_fecha date := coalesce((p->>'fecha_programada')::date, current_date);
    v_cant integer := greatest(1, least(500, coalesce((p->>'cantidad_unidades')::integer, 1)));
    v_destinos jsonb := coalesce(p->'destinos', '[]'::jsonb);
    v_pago text := coalesce(NULLIF(p->>'payment_method', ''), 'cash');
    v_unit numeric;
    v_total numeric;
    v_empresa_id uuid;
    v_codigo text;
    v_id uuid;
BEGIN
    IF length(v_comercio) < 2 OR length(v_tel) < 7 OR length(v_dir) < 4 OR length(v_desc) < 3 THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Completa comercio, celular, dirección de recogida y detalle del lote.');
    END IF;
    IF v_franja NOT IN ('manana', 'tarde', 'todo_el_dia') THEN
        v_franja := 'manana';
    END IF;
    IF v_fecha < current_date - 1 OR v_fecha > current_date + 30 THEN
        RETURN jsonb_build_object('ok', false, 'error', 'La fecha debe ser entre hoy y los próximos 30 días.');
    END IF;

    -- Buscar o registrar la cuenta empresa asociada al celular del comercio
    SELECT id, tarifa_acordada_unidad INTO v_empresa_id, v_unit
      FROM public.cuentas_empresa
     WHERE right(regexp_replace(telefono, '\D', '', 'g'), 10) = v_tel
     LIMIT 1;

    IF v_empresa_id IS NULL THEN
        INSERT INTO public.cuentas_empresa (
            nombre_comercio, nit_o_doc, contacto_nombre, telefono, correo, direccion_recogida
        ) VALUES (
            v_comercio, v_nit, coalesce(NULLIF(v_contacto, ''), v_comercio), v_tel, v_correo, v_dir
        )
        RETURNING id INTO v_empresa_id;
    END IF;

    -- Tarifa escalonada por volumen (si no tiene convenio fijo)
    IF coalesce(v_unit, 0) <= 0 THEN
        v_unit := CASE
            WHEN v_cant >= 20 THEN 4000
            WHEN v_cant >= 10 THEN 4500
            WHEN v_cant >= 5 THEN 5000
            ELSE 6000
        END;
    END IF;

    v_total := round(v_unit * v_cant);
    v_codigo := 'MAS-' || upper(substr(replace(uuid_generate_v4()::text, '-', ''), 1, 6));

    INSERT INTO public.entregas_masivas (
        codigo, empresa_id, nombre_comercio, contacto_nombre, telefono, fecha_programada,
        franja_horaria, direccion_recogida, cantidad_unidades, descripcion_carga,
        destinos, precio_unitario_estimado, total_estimado, payment_method
    ) VALUES (
        v_codigo, v_empresa_id, v_comercio, coalesce(NULLIF(v_contacto, ''), v_comercio), v_tel,
        v_fecha, v_franja, v_dir, v_cant, v_desc, v_destinos, v_unit, v_total, v_pago
    )
    RETURNING id INTO v_id;

    RETURN jsonb_build_object(
        'ok', true,
        'id', v_id,
        'codigo', v_codigo,
        'precio_unitario', v_unit,
        'total_estimado', v_total
    );
END $$;
GRANT EXECUTE ON FUNCTION public.crear_entrega_masiva(jsonb) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.mis_entregas_masivas(p_telefono text)
RETURNS SETOF public.entregas_masivas
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT * FROM public.entregas_masivas
     WHERE right(regexp_replace(telefono, '\D', '', 'g'), 10) = right(regexp_replace(coalesce(p_telefono, ''), '\D', '', 'g'), 10)
       AND length(regexp_replace(coalesce(p_telefono, ''), '\D', '', 'g')) >= 7
     ORDER BY created_at DESC
     LIMIT 20;
$$;
GRANT EXECUTE ON FUNCTION public.mis_entregas_masivas(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.panel_actualizar_entrega_masiva(p_id uuid, p_estado text, p_notas text DEFAULT NULL)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF public.domix_rol() NOT IN ('admin', 'coordinador', 'despachador') THEN
        RAISE EXCEPTION 'no autorizado' USING ERRCODE = '42501';
    END IF;
    UPDATE public.entregas_masivas
       SET estado = p_estado,
           notas_admin = coalesce(p_notas, notas_admin)
     WHERE id = p_id;
    RETURN found;
END $$;
GRANT EXECUTE ON FUNCTION public.panel_actualizar_entrega_masiva(uuid, text, text) TO anon, authenticated;
