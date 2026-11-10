# Domix — Estado real y acuerdos (fuente única)

Actualizado: 2026-11-10. Producción: domixmensajeria.com (cliente), app.domixmensajeria.com (conductores), admin.domixmensajeria.com. Despliegue: cada push a `master` construye y publica las tres apps (GitHub Actions → Cloudflare). Base de datos y funciones: Supabase `pwgofasontumxgzahuph`.

## Lo acordado y dónde vive
| Acuerdo | Estado | Dónde |
|---|---|---|
| El cliente verifica su celular por SMS antes de confirmar el pedido; la cuenta se crea con ese número | **En producción** | `cliente-app/src/components/VerificarTelefono.js`, función `verificar-telefono`, tabla `clientes` |
| SMS por Inalambria, código de 6 dígitos propio (vence a 10 min, 5 intentos), tope global 150/hora y 600/día | **En producción** | `verificar-telefono`, tabla `codigos_sms`, secreto `INALAMBRIA_API_KEY`; Twilio queda de respaldo |
| Correo del cliente (si lo dejó): bienvenida, recibo al terminar, primer servicio, encomienda entregada, viaje a Cali terminado, y consejos a los 3 y 10 días | **En producción** (campo de correo agregado al pedido) | `_shared/secuencias.ts`, `notificar-viaje`, `procesar-secuencias` |
| Secuencias de correo por rol (taxi, placa blanca, repartidor) con baja de suscripción | **En producción** | migración 42, reloj `pg_cron` cada hora |
| Diseño de correo fino (tipo Notion + cristal Apple), sin emojis | **En producción** | `_shared/fino.ts` |
| Inscripción de conductores sin contraseña (SMS o correo), entrada por SMS | **En producción** | `repartidor-app/src/app/registro`, `registro-conductor` |
| Placa blanca: puestos y encomiendas Buenaventura ⇄ Cali en los dos sentidos | **En producción** | migración 37, `cliente-app/src/app/cali` |
| Direcciones por ciudad (Cali con su buscador y mapa) | **En producción** | `cliente-app/src/lib/geo.js` (`CIUDADES`) |
| Sedes: selector global en el admin, tarifas y servicios por sede, Palmira se abre a mano | **En producción** | `admin-app/src/context/OpsProvider.js`, pantalla Sedes |
| Porcentaje del conductor por servicio y ajustes de saldo | **En producción** | migración 36, Pagos → Porcentajes y saldo; el admin ya lo usa en todos sus cálculos |
| Wallet prepago de taxi y placa blanca: comisión 12 % (conductor 88 %), saldo mínimo $960, $30.000 de saldo inicial, **encendido** | **En producción** | migración 39, Pagos → Wallet conductores, tarjeta "Tu saldo" y aviso en el inicio del conductor |
| **Todos los pagos por Wompi.** Recargas del wallet de conductores: pago en Wompi (Nequi, tarjeta, PSE) con acreditación automática | **En producción** (falta registrar la URL de eventos en el panel de Wompi) | migración 47, funciones `wompi-firma` y `wompi-webhook`, `WalletCard.js` |
| Chat con aviso al cliente | **En producción** | `ChatPedido.js` |
| Seguridad: sin sesión = bloqueado | **En producción** | migraciones 44–46 |

## Operación (comandos)
- Aplicar una migración: `supabase db query --linked --workdir . -f database/migracion_XX.sql`
- Desplegar una función: `supabase functions deploy <nombre> --project-ref pwgofasontumxgzahuph --workdir .` (con `--no-verify-jwt` las que llama la base: `notificar-viaje`, `notificar-conductor`, `procesar-secuencias`)
- Apagar o encender el wallet: Pagos → Wallet conductores.
- Modo SMS: `update app_config set value='on' where key='verificacion_sms'` (`provisional` = código fijo 1234, solo para pruebas).
- Rotar el secreto interno de webhooks: `powershell -File scripts\rotar-secreto-webhook.ps1`

## Pendiente (y de quién depende)
| Pendiente | Depende de |
|---|---|
| Rotar el secreto de webhooks (estuvo expuesto unas horas) | Dueño: ejecutar el script |
| Revocar tokens de Cloudflare y la llave de Inalambria pegados en el chat | Dueño |
| Recargar saldo de SMS en Inalambria (≈ $39 por SMS) | Dueño |
| Google: el botón ya está construido; se activa al poner el ID de cliente en `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (`cliente-app/.env.production`). Google rellena nombre y correo; el celular sigue siendo la cuenta | Dueño: crear el ID en Google Cloud (aplicación web, origen `https://domixmensajeria.com`) |
| Contra entrega, bodegaje e inventario (diseño en `EMPRESAS_BODEGAJE_B2B.md`) | Dueño: ¿solo B2B?, tope de efectivo por conductor, ¿bodega en Buenaventura o Cali? |
| Precisión tipo Google Maps en Cali (números de casa) | API de Google Maps (de pago) |
| Verificar dominio de Resend (si no está, los correos a clientes no salen) | Dueño |
| Notificaciones push al cliente con la app cerrada | Pendiente de diseño |
