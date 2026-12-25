-- ==============================================================================
-- MIGRACIÓN 38: INSCRIPCIÓN Y ENTRADA DE CONDUCTORES CON CÓDIGO (SMS O CORREO)
--
-- Antes: el conductor creaba una contraseña al inscribirse y entraba con ella.
-- Ahora: se verifica con un código (SMS a su celular, o correo con Resend) y, una vez
-- aprobado, entra con un código SMS. La contraseña queda como opción para quien ya la tiene.
--
--  * codigos_registro: códigos de 6 dígitos enviados por correo antes de existir la cuenta.
--  * iniciar_sesion_verificada(celular, token): crea la sesión de un CONDUCTOR (nunca admin ni
--    staff) a partir del token de dispositivo que entrega verificar-telefono tras el SMS.
--  * 'extracto_contrato' (planilla de placa blanca) pasa a ser un documento válido.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.codigos_registro (
    id           bigserial PRIMARY KEY,
    destino      text NOT NULL,                 -- correo en minúsculas
    code_hash    text NOT NULL,
    intentos     integer NOT NULL DEFAULT 0,
    expires_at   timestamptz NOT NULL,
    token_hash   text,                          -- prueba de que el código se comprobó (se usa una sola vez)
    verificado_at timestamptz,
    usado_at     timestamptz,
    created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS codigos_registro_destino_idx ON public.codigos_registro (destino, created_at DESC);
ALTER TABLE public.codigos_registro ENABLE ROW LEVEL SECURITY;   -- sin políticas: solo Edge Functions

-- Sesión de conductor con el token que dejó el SMS verificado
CREATE OR REPLACE FUNCTION public.iniciar_sesion_verificada(p_usuario text, p_token text)
RETURNS TABLE(ok boolean, motivo text, token text, profile_id uuid, nombre text, rol text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v public.profiles%rowtype;
    v_tel text := public.norm_tel(p_usuario);
    v_token text;
BEGIN
    IF length(v_tel) <> 10 OR coalesce(p_token, '') = '' THEN
        RETURN QUERY SELECT false, 'datos_invalidos', null::text, null::uuid, null::text, null::text; RETURN;
    END IF;

    SELECT * INTO v FROM public.profiles WHERE public.norm_tel(phone_number) = v_tel ORDER BY created_at LIMIT 1;
    IF v.id IS NULL THEN
        RETURN QUERY SELECT false, 'usuario_no_existe', null::text, null::uuid, null::text, null::text; RETURN;
    END IF;
    -- Solo conductores: admin y staff siguen entrando con contraseña
    IF v.role <> 'courier' THEN
        RETURN QUERY SELECT false, 'solo_conductores', null::text, null::uuid, null::text, null::text; RETURN;
    END IF;
    IF NOT v.is_active THEN
        RETURN QUERY SELECT false, 'inactivo', null::text, null::uuid, null::text, null::text; RETURN;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM public.telefonos_verificados t
         WHERE t.phone10 = v_tel AND t.token_hash = public.sha256_hex(p_token)
           AND t.revoked_at IS NULL AND t.expires_at > now()
    ) THEN
        RETURN QUERY SELECT false, 'codigo_invalido', null::text, null::uuid, null::text, null::text; RETURN;
    END IF;

    v_token := encode(gen_random_bytes(32), 'hex');
    INSERT INTO public.sessions (token, profile_id, expires_at) VALUES (v_token, v.id, now() + interval '30 days');
    UPDATE public.profiles SET last_login_at = now() WHERE id = v.id;
    UPDATE public.telefonos_verificados SET last_used_at = now() WHERE phone10 = v_tel AND token_hash = public.sha256_hex(p_token);

    RETURN QUERY SELECT true, 'ok', v_token, v.id,
                        trim(coalesce(v.first_name, '') || ' ' || coalesce(v.last_name, '')), v.role;
END;
$$;
GRANT EXECUTE ON FUNCTION public.iniciar_sesion_verificada(text, text) TO anon, authenticated;

-- Planilla / extracto de contrato de la placa blanca (lo pide Turapp en su onboarding)
ALTER TABLE public.courier_documents DROP CONSTRAINT IF EXISTS courier_documents_doc_type_check;
ALTER TABLE public.courier_documents ADD CONSTRAINT courier_documents_doc_type_check
    CHECK (doc_type = ANY (ARRAY['cedula','licencia','soat','tarjeta_propiedad','tecnomecanica','tarjeta_operacion','selfie','extracto_contrato']));
