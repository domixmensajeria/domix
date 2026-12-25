-- Códigos SMS propios (envío por Inalambria): solo se guarda el hash, vencen en 10 minutos.
CREATE TABLE IF NOT EXISTS public.codigos_sms (
    id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    phone10    text NOT NULL,
    code_hash  text NOT NULL,
    intentos   integer NOT NULL DEFAULT 0,
    usado      boolean NOT NULL DEFAULT false,
    expires_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS codigos_sms_phone_idx ON public.codigos_sms (phone10, created_at DESC);
ALTER TABLE public.codigos_sms ENABLE ROW LEVEL SECURITY;  -- sin políticas: solo la función (service role)
