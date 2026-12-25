-- MIGRACIÓN 23: el inicio de sesión reconoce el celular escrito de cualquier forma
-- ("315 792 4906", "+57 315 792 4906", "3157924906"). Antes comparaba el texto exacto,
-- así que quien se inscribía con 10 dígitos no podía entrar escribiéndolo con espacios.

CREATE OR REPLACE FUNCTION public.iniciar_sesion(p_usuario text, p_clave text)
 RETURNS TABLE(ok boolean, motivo text, token text, profile_id uuid, nombre text, rol text)
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
declare
    v public.profiles%rowtype;
    c public.auth_credentials%rowtype;
    v_token text;
    v_tel text := public.norm_tel(p_usuario);
begin
    select * into v from public.profiles
     where phone_number = trim(p_usuario)
        or lower(email) = lower(trim(p_usuario))
        or (length(v_tel) = 10 and public.norm_tel(phone_number) = v_tel)
     order by (phone_number = trim(p_usuario)) desc
     limit 1;

    if v.id is null then
        return query select false, 'usuario_no_existe', null::text, null::uuid, null::text, null::text;
        return;
    end if;

    if not v.is_active then
        return query select false, 'inactivo', null::text, null::uuid, null::text, null::text;
        return;
    end if;

    select * into c from public.auth_credentials ac where ac.profile_id = v.id;

    if c.profile_id is null then
        return query select false, 'sin_clave', null::text, null::uuid, null::text, null::text;
        return;
    end if;

    if c.locked_until is not null and c.locked_until > now() then
        return query select false, 'bloqueado', null::text, null::uuid, null::text, null::text;
        return;
    end if;

    if c.password_hash <> crypt(p_clave, c.password_hash) then
        update public.auth_credentials
           set failed_attempts = failed_attempts + 1,
               locked_until = case when failed_attempts + 1 >= 5
                                   then now() + interval '15 minutes' else null end
         where auth_credentials.profile_id = v.id;
        return query select false, 'clave_incorrecta', null::text, null::uuid, null::text, null::text;
        return;
    end if;

    v_token := encode(gen_random_bytes(32), 'hex');
    insert into public.sessions (token, profile_id, expires_at)
    values (v_token, v.id, now() + interval '30 days');

    update public.auth_credentials set failed_attempts = 0, locked_until = null where auth_credentials.profile_id = v.id;
    update public.profiles set last_login_at = now() where id = v.id;

    return query select true, 'ok', v_token, v.id,
                        trim(coalesce(v.first_name,'') || ' ' || coalesce(v.last_name,'')), v.role;
end;
$function$;
