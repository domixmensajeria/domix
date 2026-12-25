-- 32. Chat del pedido: mensajes y notas de voz entre el cliente y su conductor o repartidor
--
-- La tabla no tiene políticas: nadie la toca directo. Todo pasa por funciones que verifican quién
-- escribe:
--   · conductor/repartidor: su sesión (domix_rol() = 'courier') y que el pedido sea suyo
--   · admin: su sesión
--   · cliente: el código de seguimiento + su celular (y el dispositivo verificado si la verificación está activa)
-- El chat se abre cuando el pedido tiene conductor y se cierra 2 horas después de entregado.

CREATE TABLE IF NOT EXISTS public.pedido_mensajes (
    id         bigserial PRIMARY KEY,
    pedido_id  uuid NOT NULL REFERENCES public.service_requests(id) ON DELETE CASCADE,
    rol        text NOT NULL CHECK (rol IN ('cliente', 'conductor', 'admin')),
    texto      text,
    audio_b64  text,
    audio_mime text,
    audio_seg  integer,
    creado_at  timestamptz NOT NULL DEFAULT now(),
    leido_at   timestamptz,
    CONSTRAINT pedido_mensajes_contenido CHECK (texto IS NOT NULL OR audio_b64 IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS pedido_mensajes_pedido_idx ON public.pedido_mensajes (pedido_id, id);
ALTER TABLE public.pedido_mensajes ENABLE ROW LEVEL SECURITY;

-- Quién es quien llama y si el chat está abierto: devuelve el pedido y el rol, o nada
CREATE OR REPLACE FUNCTION public.chat_contexto(p_codigo text, p_phone text, p_token text)
RETURNS TABLE (pedido_id uuid, rol text, abierto boolean)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    r public.service_requests;
    v_rol text := NULL;
BEGIN
    SELECT * INTO r FROM public.service_requests WHERE tracking_code = lower(trim(p_codigo));
    IF NOT FOUND THEN RETURN; END IF;

    IF public.domix_rol() = 'courier' AND r.courier_id IS NOT NULL AND r.courier_id = public.domix_uid() THEN
        v_rol := 'conductor';
    ELSIF public.domix_rol() = 'admin' THEN
        v_rol := 'admin';
    ELSIF length(public.norm_tel(p_phone)) >= 10 AND public.norm_tel(p_phone) = public.norm_tel(r.contact_phone)
          AND (NOT public.verificacion_aplica(p_phone) OR public.dispositivo_verificado(p_phone, p_token)) THEN
        v_rol := 'cliente';
    END IF;
    IF v_rol IS NULL THEN RETURN; END IF;

    pedido_id := r.id;
    rol := v_rol;
    abierto := r.courier_id IS NOT NULL AND r.status <> 'cancelled' AND r.status <> 'pending_verification'
               AND (r.status <> 'delivered' OR coalesce(r.delivered_at, now()) > now() - interval '2 hours');
    RETURN NEXT;
END;
$$;

CREATE OR REPLACE FUNCTION public.chat_enviar(
    p_codigo text, p_phone text DEFAULT NULL, p_token text DEFAULT NULL,
    p_texto text DEFAULT NULL, p_audio text DEFAULT NULL, p_mime text DEFAULT NULL, p_seg integer DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    c record;
    v_texto text := nullif(left(trim(coalesce(p_texto, '')), 600), '');
    v_id bigint;
BEGIN
    SELECT * INTO c FROM public.chat_contexto(p_codigo, p_phone, p_token);
    IF c.pedido_id IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'no_autorizado'); END IF;
    IF NOT c.abierto THEN RETURN jsonb_build_object('ok', false, 'error', 'chat_cerrado'); END IF;
    IF v_texto IS NULL AND (p_audio IS NULL OR length(p_audio) = 0) THEN RETURN jsonb_build_object('ok', false, 'error', 'vacio'); END IF;
    IF p_audio IS NOT NULL AND length(p_audio) > 260000 THEN RETURN jsonb_build_object('ok', false, 'error', 'audio_largo'); END IF;
    IF (SELECT count(*) FROM public.pedido_mensajes WHERE pedido_id = c.pedido_id AND creado_at > now() - interval '1 minute') >= 30 THEN
        RETURN jsonb_build_object('ok', false, 'error', 'demasiados');
    END IF;

    INSERT INTO public.pedido_mensajes (pedido_id, rol, texto, audio_b64, audio_mime, audio_seg)
    VALUES (c.pedido_id, c.rol, v_texto, nullif(p_audio, ''), CASE WHEN p_audio IS NULL OR p_audio = '' THEN NULL ELSE left(coalesce(p_mime, 'audio/webm'), 40) END,
            CASE WHEN p_audio IS NULL OR p_audio = '' THEN NULL ELSE least(greatest(coalesce(p_seg, 0), 0), 120) END)
    RETURNING id INTO v_id;
    RETURN jsonb_build_object('ok', true, 'id', v_id);
END;
$$;

-- Mensajes nuevos desde p_desde. Al listar, los del otro lado quedan leídos.
CREATE OR REPLACE FUNCTION public.chat_listar(p_codigo text, p_phone text DEFAULT NULL, p_token text DEFAULT NULL, p_desde bigint DEFAULT 0)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    c record;
BEGIN
    SELECT * INTO c FROM public.chat_contexto(p_codigo, p_phone, p_token);
    IF c.pedido_id IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'no_autorizado'); END IF;

    UPDATE public.pedido_mensajes SET leido_at = now()
     WHERE pedido_id = c.pedido_id AND rol <> c.rol AND leido_at IS NULL AND c.rol <> 'admin';

    RETURN jsonb_build_object(
        'ok', true, 'rol', c.rol, 'abierto', c.abierto,
        'mensajes', coalesce((
            SELECT jsonb_agg(jsonb_build_object(
                'id', m.id, 'rol', m.rol, 'texto', m.texto, 'audio', m.audio_b64 IS NOT NULL,
                'mime', m.audio_mime, 'seg', m.audio_seg, 'creado_at', m.creado_at, 'leido', m.leido_at IS NOT NULL
            ) ORDER BY m.id)
            FROM public.pedido_mensajes m WHERE m.pedido_id = c.pedido_id AND m.id > coalesce(p_desde, 0)
        ), '[]'::jsonb)
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.chat_audio(p_codigo text, p_phone text DEFAULT NULL, p_token text DEFAULT NULL, p_id bigint DEFAULT 0)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    c record;
    m record;
BEGIN
    SELECT * INTO c FROM public.chat_contexto(p_codigo, p_phone, p_token);
    IF c.pedido_id IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'no_autorizado'); END IF;
    SELECT audio_b64, audio_mime INTO m FROM public.pedido_mensajes WHERE id = p_id AND pedido_id = c.pedido_id AND audio_b64 IS NOT NULL;
    IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'no_existe'); END IF;
    RETURN jsonb_build_object('ok', true, 'mime', m.audio_mime, 'b64', m.audio_b64);
END;
$$;

-- Cuántos mensajes del otro lado no ha leído quien pregunta (para la insignia del botón de chat)
CREATE OR REPLACE FUNCTION public.chat_no_leidos(p_codigo text, p_phone text DEFAULT NULL, p_token text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    c record;
BEGIN
    SELECT * INTO c FROM public.chat_contexto(p_codigo, p_phone, p_token);
    IF c.pedido_id IS NULL THEN RETURN jsonb_build_object('ok', false); END IF;
    RETURN jsonb_build_object(
        'ok', true, 'abierto', c.abierto,
        'no_leidos', (SELECT count(*) FROM public.pedido_mensajes WHERE pedido_id = c.pedido_id AND rol <> c.rol AND leido_at IS NULL)
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.chat_enviar(text, text, text, text, text, text, integer) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.chat_listar(text, text, text, bigint) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.chat_audio(text, text, text, bigint) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.chat_no_leidos(text, text, text) TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.chat_contexto(text, text, text) FROM anon, authenticated;
