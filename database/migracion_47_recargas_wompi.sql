-- Recargas del wallet con Wompi (Nequi, tarjeta, PSE). El saldo se acredita solo cuando Wompi confirma.
CREATE TABLE IF NOT EXISTS public.recargas_wompi (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    reference   text NOT NULL UNIQUE DEFAULT ('DX-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 16))),
    courier_id  uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    monto       numeric NOT NULL CHECK (monto >= 10000 AND monto <= 2000000),
    estado      text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'aprobada', 'rechazada')),
    wompi_tx    text UNIQUE,
    created_at  timestamptz NOT NULL DEFAULT now(),
    resuelta_at timestamptz
);
CREATE INDEX IF NOT EXISTS recargas_wompi_courier_idx ON public.recargas_wompi (courier_id, created_at DESC);
ALTER TABLE public.recargas_wompi ENABLE ROW LEVEL SECURITY;   -- solo funciones

-- El conductor inicia una recarga: devuelve la referencia a cobrar
CREATE OR REPLACE FUNCTION public.wompi_crear_recarga(p_courier_id uuid, p_monto numeric)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_ref text;
BEGIN
    IF public.domix_rol() <> 'courier' OR public.domix_uid() <> p_courier_id THEN
        RAISE EXCEPTION 'no autorizado' USING errcode = '42501';
    END IF;
    IF p_monto < 10000 OR p_monto > 2000000 THEN RAISE EXCEPTION 'monto_invalido'; END IF;
    IF (SELECT count(*) FROM public.recargas_wompi WHERE courier_id = p_courier_id AND estado = 'pendiente' AND created_at > now() - interval '1 hour') >= 10 THEN
        RAISE EXCEPTION 'demasiados_intentos';
    END IF;
    INSERT INTO public.recargas_wompi (courier_id, monto) VALUES (p_courier_id, round(p_monto)) RETURNING reference INTO v_ref;
    RETURN v_ref;
END $$;

-- El conductor consulta el estado de SU recarga (al volver de Wompi)
CREATE OR REPLACE FUNCTION public.wompi_estado(p_reference text)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.recargas_wompi;
BEGIN
    SELECT * INTO r FROM public.recargas_wompi WHERE reference = p_reference;
    IF NOT FOUND OR NOT (public.domix_rol() = 'admin' OR (public.domix_rol() = 'courier' AND public.domix_uid() = r.courier_id)) THEN
        RETURN jsonb_build_object('ok', false);
    END IF;
    RETURN jsonb_build_object('ok', true, 'estado', r.estado, 'monto', r.monto);
END $$;

-- Acreditar (solo el service role, desde la función que valida a Wompi). Idempotente.
CREATE OR REPLACE FUNCTION public.wompi_acreditar(p_reference text, p_tx text, p_centavos bigint, p_aprobada boolean)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.recargas_wompi;
BEGIN
    SELECT * INTO r FROM public.recargas_wompi WHERE reference = p_reference FOR UPDATE;
    IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'referencia_desconocida'); END IF;
    IF r.estado <> 'pendiente' THEN RETURN jsonb_build_object('ok', true, 'omitido', 'ya_resuelta'); END IF;
    IF NOT p_aprobada THEN
        UPDATE public.recargas_wompi SET estado = 'rechazada', wompi_tx = p_tx, resuelta_at = now() WHERE id = r.id;
        RETURN jsonb_build_object('ok', true, 'estado', 'rechazada');
    END IF;
    IF p_centavos <> (r.monto * 100)::bigint THEN
        RETURN jsonb_build_object('ok', false, 'error', 'monto_no_coincide');
    END IF;
    UPDATE public.recargas_wompi SET estado = 'aprobada', wompi_tx = p_tx, resuelta_at = now() WHERE id = r.id;
    INSERT INTO public.wallet_movimientos (courier_id, tipo, monto, referencia)
    VALUES (r.courier_id, 'recarga', r.monto, 'Recarga Wompi ' || p_tx);
    RETURN jsonb_build_object('ok', true, 'estado', 'aprobada');
END $$;

REVOKE EXECUTE ON FUNCTION public.wompi_acreditar(text, text, bigint, boolean) FROM PUBLIC, anon, authenticated;
GRANT  EXECUTE ON FUNCTION public.wompi_acreditar(text, text, bigint, boolean) TO service_role;
GRANT  EXECUTE ON FUNCTION public.wompi_crear_recarga(uuid, numeric), public.wompi_estado(text) TO anon, authenticated;
