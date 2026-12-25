-- ==============================================================================
-- MIGRACIÓN 35: CUENTA DEL CLIENTE CREADA CON SU CELULAR
--
-- Al pedir, la cuenta del cliente ya existe: se crea con el número que escribió
-- (sin contraseña ni correo). Su nombre y correo se completan después, cuando quiera.
--
--  * `clientes` guarda una fila por celular (últimos 10 dígitos).
--  * Un disparador crea o actualiza la cuenta con cada pedido.
--  * Otro disparador marca `verificado_at` cuando el celular confirma su código
--    (telefonos_verificados). Así se distingue una cuenta creada de una verificada.
--
-- La tabla no tiene políticas RLS: solo la leen y escriben funciones definer.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.clientes (
    phone10          text PRIMARY KEY,
    nombre           text,
    email            text,
    created_at       timestamptz NOT NULL DEFAULT now(),
    verificado_at    timestamptz,
    ultimo_pedido_at timestamptz,
    bienvenida_at    timestamptz,   -- correo de bienvenida enviado
    primer_servicio_at timestamptz  -- correo del primer servicio terminado enviado
);
ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;

-- Cada pedido crea o refresca la cuenta de su celular. No pisa un nombre o correo ya guardado.
CREATE OR REPLACE FUNCTION public.cliente_al_pedir()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_tel text := public.norm_tel(NEW.contact_phone);
BEGIN
    IF length(v_tel) = 10 THEN
        INSERT INTO public.clientes (phone10, nombre, email, ultimo_pedido_at)
        VALUES (
            v_tel,
            nullif(split_part(btrim(coalesce(NEW.contact_name, '')), ' ', 1), ''),
            nullif(lower(btrim(coalesce(NEW.cliente_email, ''))), ''),
            now()
        )
        ON CONFLICT (phone10) DO UPDATE SET
            nombre           = coalesce(public.clientes.nombre, excluded.nombre),
            email            = coalesce(public.clientes.email, excluded.email),
            ultimo_pedido_at = excluded.ultimo_pedido_at;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_cliente_al_pedir ON public.service_requests;
CREATE TRIGGER trg_cliente_al_pedir
    AFTER INSERT ON public.service_requests
    FOR EACH ROW EXECUTE FUNCTION public.cliente_al_pedir();

-- Cuando el celular confirma su código, la cuenta queda verificada.
CREATE OR REPLACE FUNCTION public.cliente_al_verificar()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.clientes (phone10, verificado_at)
    VALUES (NEW.phone10, now())
    ON CONFLICT (phone10) DO UPDATE SET
        verificado_at = coalesce(public.clientes.verificado_at, excluded.verificado_at);
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_cliente_al_verificar ON public.telefonos_verificados;
CREATE TRIGGER trg_cliente_al_verificar
    AFTER INSERT ON public.telefonos_verificados
    FOR EACH ROW EXECUTE FUNCTION public.cliente_al_verificar();

-- Clientes que ya pidieron antes: una cuenta por celular, con su último pedido.
INSERT INTO public.clientes (phone10, nombre, ultimo_pedido_at, created_at)
SELECT DISTINCT ON (public.norm_tel(sr.contact_phone))
       public.norm_tel(sr.contact_phone),
       nullif(split_part(btrim(coalesce(sr.contact_name, '')), ' ', 1), ''),
       sr.created_at,
       sr.created_at
FROM public.service_requests sr
WHERE length(public.norm_tel(sr.contact_phone)) = 10
ORDER BY public.norm_tel(sr.contact_phone), sr.created_at DESC
ON CONFLICT (phone10) DO NOTHING;

-- Los celulares que ya verificaron quedan marcados.
UPDATE public.clientes c
   SET verificado_at = t.primera
  FROM (SELECT phone10, min(created_at) AS primera FROM public.telefonos_verificados GROUP BY phone10) t
 WHERE c.phone10 = t.phone10 AND c.verificado_at IS NULL;
