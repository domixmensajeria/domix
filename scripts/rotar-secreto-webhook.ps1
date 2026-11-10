# Rota el secreto interno de los webhooks de Domix (funciones, base de datos y reloj de correos).
# Se ejecuta UNA vez, desde la carpeta raíz del proyecto:  powershell -File scripts\rotar-secreto-webhook.ps1
# No guarda el secreto en ningún archivo: lo genera al vuelo y lo reparte.
$ErrorActionPreference = 'Stop'
$ref = 'pwgofasontumxgzahuph'

$bytes = New-Object byte[] 32
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$ns = -join ($bytes | ForEach-Object { $_.ToString('x2') })

Write-Host '1/3 Secreto de las funciones...'
supabase secrets set "WEBHOOK_SECRET=$ns" --project-ref $ref --workdir .

Write-Host '2/3 Base de datos y reloj de correos...'
$sql = @"
update app_config set value = '$ns' where key = 'webhook_secret';
select cron.unschedule(jobid) from cron.job where jobname = 'procesar_secuencias';
select cron.schedule('procesar_secuencias', '7 * * * *', format(`$c`$select net.http_post(url := 'https://$ref.supabase.co/functions/v1/procesar-secuencias', headers := jsonb_build_object('Content-Type','application/json','x-domix-secret', %L), body := '{}'::jsonb, timeout_milliseconds := 20000)`$c`$, '$ns'));
"@
$tmp = Join-Path $env:TEMP 'rotar-secreto.sql'
Set-Content -Path $tmp -Value $sql -Encoding utf8
try { supabase db query --linked --workdir . -f $tmp } finally { Remove-Item $tmp -Force -ErrorAction SilentlyContinue }

Write-Host '3/3 Listo. Secreto rotado.'
Remove-Variable ns
