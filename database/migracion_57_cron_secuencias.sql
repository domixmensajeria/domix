-- La tarea horaria tenía una clave vieja escrita en el comando: ahora la lee de app_config al ejecutarse.
SELECT cron.schedule('procesar_secuencias', '7 * * * *', $c$SELECT net.http_post(
    url := 'https://api.domixmensajeria.com/functions/v1/procesar-secuencias',
    headers := jsonb_build_object('Content-Type','application/json','x-domix-secret',
        (SELECT value FROM public.app_config WHERE key='webhook_secret')),
    body := '{}'::jsonb, timeout_milliseconds := 20000)$c$);
