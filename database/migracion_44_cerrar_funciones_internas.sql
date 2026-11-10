-- Cierra funciones INTERNAS que quedaron ejecutables sin sesión (anon/authenticated).
-- Solo las llaman otras funciones SECURITY DEFINER, disparadores o el service role.
--   wallet_cfg            -> leía cualquier clave de app_config (incluido webhook_secret)
--   wallet_saldo_impl,
--   saldo_repartidor_impl -> saldo de cualquier conductor sin autenticarse
--   programar_secuencia   -> permitía encolar correos a cualquier dirección
REVOKE EXECUTE ON FUNCTION public.wallet_cfg(text)                      FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.wallet_aplica(text)                   FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.wallet_saldo_impl(uuid)               FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.saldo_repartidor_impl(uuid)           FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.programar_secuencia(text, text, text, uuid, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.rol_secuencia(text)                   FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.wallet_cobrar_comision()              FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.wallet_exigir_saldo()                 FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.trg_secuencia_conductor()             FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.trg_secuencia_cliente()               FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.trg_aviso_fin_cali()                  FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notificar_conductor_aprobado()        FROM PUBLIC, anon, authenticated;
