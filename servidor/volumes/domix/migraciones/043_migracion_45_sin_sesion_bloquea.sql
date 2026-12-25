-- ==============================================================================
-- MIGRACIÓN 45: SIN SESIÓN = BLOQUEADO
--
-- domix_rol() y domix_uid() devolvían NULL cuando no había sesión. En SQL, NOT (NULL OR NULL) es
-- NULL, y un IF con NULL no entra: los controles "if not (domix_rol() = 'admin' or ...)" dejaban
-- PASAR a quien no tenía sesión (solicitar_retiro, guardar_cuenta_retiro, confirm_delivery,
-- guardar_vehiculo, registrar_documento, guardar_preferencias, wallet_estado, solicitar_recarga).
--
-- Ahora, sin sesión, el rol es '' y el uid es el uuid nulo: toda comparación da FALSE y el control
-- bloquea. Sirve también para cualquier función futura con el mismo patrón.
-- ==============================================================================
create or replace function public.domix_uid() returns uuid
language sql stable security definer set search_path = public as $$
  select coalesce((
    select s.profile_id
      from public.sessions s join public.profiles p on p.id = s.profile_id
     where s.token = nullif(current_setting('request.headers', true)::json ->> 'x-domix-token', '')
       and s.expires_at > now() and p.is_active
     limit 1
  ), '00000000-0000-0000-0000-000000000000'::uuid);
$$;

create or replace function public.domix_rol() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((
    select p.role
      from public.sessions s join public.profiles p on p.id = s.profile_id
     where s.token = nullif(current_setting('request.headers', true)::json ->> 'x-domix-token', '')
       and s.expires_at > now() and p.is_active
     limit 1
  ), '');
$$;

grant execute on function public.domix_uid(), public.domix_rol() to anon, authenticated;
