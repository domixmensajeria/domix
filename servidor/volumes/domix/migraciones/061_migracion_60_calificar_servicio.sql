-- El cliente califica la entrega con su código. Una sola calificación por servicio entregado.
BEGIN;
CREATE TABLE IF NOT EXISTS public.calificaciones_servicio (
    request_id  uuid PRIMARY KEY REFERENCES public.service_requests(id) ON DELETE CASCADE,
    courier_id  uuid,
    estrellas   int NOT NULL CHECK (estrellas BETWEEN 1 AND 5),
    comentario  text,
    created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS calificaciones_courier_idx ON public.calificaciones_servicio (courier_id);
ALTER TABLE public.calificaciones_servicio ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.calificaciones_servicio FROM anon, authenticated;
GRANT ALL ON TABLE public.calificaciones_servicio TO service_role;

CREATE OR REPLACE FUNCTION public.calificar_servicio(p_codigo text, p_estrellas int, p_comentario text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    s public.service_requests;
BEGIN
    SELECT * INTO s FROM public.service_requests WHERE tracking_code = p_codigo;
    IF NOT FOUND OR s.status <> 'delivered' THEN
        RAISE EXCEPTION 'Podrás calificar cuando el servicio esté entregado' USING errcode = '22023';
    END IF;
    IF p_estrellas IS NULL OR p_estrellas NOT BETWEEN 1 AND 5 THEN
        RAISE EXCEPTION 'Elige de 1 a 5 estrellas' USING errcode = '22023';
    END IF;
    INSERT INTO public.calificaciones_servicio (request_id, courier_id, estrellas, comentario)
    VALUES (s.id, s.courier_id, p_estrellas, nullif(left(trim(coalesce(p_comentario, '')), 280), ''))
    ON CONFLICT (request_id) DO NOTHING;
    IF NOT FOUND THEN RETURN jsonb_build_object('ok', true, 'repetida', true); END IF;
    IF s.courier_id IS NOT NULL THEN
        UPDATE public.courier_profiles
           SET rating = (SELECT round(avg(estrellas)::numeric, 1) FROM public.calificaciones_servicio WHERE courier_id = s.courier_id)
         WHERE id = s.courier_id;
    END IF;
    RETURN jsonb_build_object('ok', true);
END $$;
REVOKE ALL ON FUNCTION public.calificar_servicio(text, int, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.calificar_servicio(text, int, text) TO anon, authenticated;
COMMIT;
