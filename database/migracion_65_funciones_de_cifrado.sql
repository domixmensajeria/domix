-- En Supabase, crypt(), gen_random_bytes() y uuid_generate_v4() viven en el esquema "extensions".
-- Las funciones que las usan deben buscarlas ahí; sin esto fallan las claves, los ingresos y las guías.
DO $mig$
DECLARE f record;
BEGIN
  FOR f IN SELECT p.oid::regprocedure AS firma FROM pg_proc p JOIN pg_language l ON l.oid = p.prolang
            WHERE p.pronamespace = 'public'::regnamespace AND l.lanname IN ('sql', 'plpgsql')
              AND p.prosrc ~* '\m(crypt|gen_salt|gen_random_bytes|digest|hmac|uuid_generate_v4)\s*\('
              AND coalesce(array_to_string(p.proconfig, ','), '') !~ 'extensions'
  LOOP
    EXECUTE format('ALTER FUNCTION %s SET search_path = public, extensions', f.firma);
    RAISE NOTICE 'ok: %', f.firma;
  END LOOP;
END $mig$;
NOTIFY pgrst, 'reload schema';
