-- El saldo de billetera solo se gasta desde un dispositivo que verificó ese celular.
-- Parcha la función tal como está en la base (sin reemplazarla por la copia del repositorio).
DO $m$
DECLARE
    d text := pg_get_functiondef('public.crear_solicitud(jsonb)'::regprocedure);
    marca text := 'SELECT saldo INTO v_saldo';
    guarda text := $g$IF NOT coalesce(public.dispositivo_verificado(v_tel, p->>'device_token'), false) THEN
            RAISE EXCEPTION 'Verifica tu celular para pagar con saldo' USING errcode = '42501';
        END IF;
        $g$;
BEGIN
    IF d LIKE '%dispositivo_verificado%' THEN RETURN; END IF;
    IF position(marca IN d) = 0 THEN RAISE EXCEPTION 'no se encontro el bloque de billetera'; END IF;
    EXECUTE replace(d, marca, guarda || marca);
END $m$;
