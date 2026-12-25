-- ==============================================================================
-- MIGRACIÓN 27: TARIFA DE ENCOMIENDAS POR TAMAÑO, EDITABLE DESDE EL PANEL
--
-- La tarifa era un $25.000 fijo escrito en el código. Ahora cada tamaño tiene su
-- precio en app_config y el administrador lo cambia desde el panel (Cali → Encomiendas).
-- Los valores iniciales son SUGERIDOS: ajústalos antes de abrir al público.
-- ==============================================================================

INSERT INTO public.app_config (key, value) VALUES
    ('encomienda_precio_pequeno', '25000'),
    ('encomienda_precio_mediano', '35000'),
    ('encomienda_precio_grande',  '50000'),
    ('encomienda_precio_platon',  '80000')
ON CONFLICT (key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.cali_tarifas_encomienda()
RETURNS jsonb
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
    SELECT jsonb_build_object(
        'pequeno', coalesce((SELECT value::numeric FROM public.app_config WHERE key = 'encomienda_precio_pequeno'), 25000),
        'mediano', coalesce((SELECT value::numeric FROM public.app_config WHERE key = 'encomienda_precio_mediano'), 35000),
        'grande',  coalesce((SELECT value::numeric FROM public.app_config WHERE key = 'encomienda_precio_grande'), 50000),
        'platon',  coalesce((SELECT value::numeric FROM public.app_config WHERE key = 'encomienda_precio_platon'), 80000)
    );
$$;
GRANT EXECUTE ON FUNCTION public.cali_tarifas_encomienda() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.cali_guardar_tarifas_encomienda(p jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    t text;
    v numeric;
BEGIN
    IF coalesce(public.domix_rol(), '') <> 'admin' THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;
    FOREACH t IN ARRAY ARRAY['pequeno', 'mediano', 'grande', 'platon'] LOOP
        v := nullif(p->>t, '')::numeric;
        IF v IS NULL OR v < 5000 OR v > 500000 THEN
            RAISE EXCEPTION 'La tarifa "%" debe estar entre $5.000 y $500.000', t USING errcode = '22023';
        END IF;
        UPDATE public.app_config SET value = round(v / 500) * 500 || '' WHERE key = 'encomienda_precio_' || t;
    END LOOP;
    RETURN public.cali_tarifas_encomienda();
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_guardar_tarifas_encomienda(jsonb) TO anon, authenticated;

-- La encomienda toma la tarifa de su tamaño (el cliente ya no puede influir en el precio)
CREATE OR REPLACE FUNCTION public.cali_crear_encomienda(p jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_id bigint;
    v_codigo text;
    v_tamano text := coalesce(nullif(p->>'tamano', ''), 'mediano');
    v_tarifa numeric;
BEGIN
    IF v_tamano NOT IN ('pequeno', 'mediano', 'grande', 'platon') THEN v_tamano := 'mediano'; END IF;
    v_tarifa := (public.cali_tarifas_encomienda()->>v_tamano)::numeric;

    IF length(trim(coalesce(p->>'remitente_nombre', ''))) < 2
       OR length(trim(coalesce(p->>'destinatario_nombre', ''))) < 2 THEN
        RAISE EXCEPTION 'Escribe quién envía y quién recibe' USING errcode = '22023';
    END IF;
    IF length(trim(coalesce(p->>'direccion_recogida', ''))) < 8 THEN
        RAISE EXCEPTION 'Indica el lugar exacto donde recogemos en Cali (dirección completa)' USING errcode = '22023';
    END IF;
    IF length(trim(coalesce(p->>'direccion_entrega', ''))) < 8 THEN
        RAISE EXCEPTION 'Indica la dirección exacta de entrega en Buenaventura (barrio, calle y número)' USING errcode = '22023';
    END IF;
    IF length(trim(coalesce(p->>'descripcion_paquete', ''))) < 8 THEN
        RAISE EXCEPTION 'Describe exactamente qué artículo vas a enviar' USING errcode = '22023';
    END IF;
    IF length(public.norm_tel(p->>'remitente_telefono')) < 10 OR length(public.norm_tel(p->>'destinatario_telefono')) < 10 THEN
        RAISE EXCEPTION 'Revisa los celulares' USING errcode = '22023';
    END IF;

    INSERT INTO public.cali_encomiendas (tipo_ruta, remitente_nombre, remitente_telefono, remitente_email,
        destinatario_nombre, destinatario_telefono, direccion_recogida, direccion_entrega,
        descripcion_paquete, declarado_valor, tarifa_envio, tamano, vehiculo, referencia_recogida, referencia_entrega)
    VALUES ('traer_de_cali', trim(p->>'remitente_nombre'), p->>'remitente_telefono',
        nullif(trim(coalesce(p->>'remitente_email', '')), ''),
        trim(p->>'destinatario_nombre'), p->>'destinatario_telefono',
        trim(p->>'direccion_recogida'), trim(p->>'direccion_entrega'),
        trim(p->>'descripcion_paquete'),
        least(coalesce(nullif(p->>'declarado_valor', '')::numeric, 0), 5000000), v_tarifa, v_tamano, 'camioneta_platon',
        nullif(trim(coalesce(p->>'referencia_recogida', '')), ''), nullif(trim(coalesce(p->>'referencia_entrega', '')), ''))
    RETURNING id, codigo_entrega INTO v_id, v_codigo;

    RETURN jsonb_build_object('id', v_id, 'codigo_entrega', v_codigo, 'tarifa', v_tarifa, 'tamano', v_tamano);
END;
$$;
GRANT EXECUTE ON FUNCTION public.cali_crear_encomienda(jsonb) TO anon, authenticated;
