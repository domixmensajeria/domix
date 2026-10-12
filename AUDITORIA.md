# Auditoría Domix — 1 de octubre de 2026

Estado: las tres apps en producción (domixmensajeria.com, app.…, admin.…) sobre Supabase propio `pwgofasontumxgzahuph`.

## Hecho y verificado
- **Seguridad por rol (migración 11)**: la base identifica al que llama por el token de sesión (`x-domix-token`). Sin sesión: no se lee ninguna tabla; solo se puede crear un pedido (`crear_solicitud`), seguirlo por código y ver "mis pedidos" por teléfono.
- Probado contra producción: anónimo no ve nada; repartidor solo ve pedidos abiertos y los suyos; no puede quitar a otro un pedido, cambiar precio, marcarse `delivered` sin PIN, desactivarse ni subirse el rol; saldo/retiros ajenos rechazados; PIN visible solo a admin; flujo completo cliente → repartidor → PIN → entregado → seguimiento OK.
- Funciones internas (`asignar_clave`, mantenimiento) cerradas (migración 10).
- Archivos de documentos: solo con sesión admin/repartidor.
- Panel con sondeo cada 8 s (el canal en vivo no lleva sesión).

## Pendiente / riesgos conocidos
1. **Rotar credenciales**: los tokens de Supabase y Cloudflare pegados en el chat deben revocarse; la clave de prueba que estuvo publicada ya fue rotada (12-oct-2026).
2. **WhatsApp**: sin credenciales de Meta/Anthropic. Con RLS cerrada, la ruta `/api/whatsapp` necesita el secreto `SUPABASE_SERVICE_ROLE_KEY` en el Worker admin. La bandeja se refresca por sondeo cada 8 s.
4. `mis_pedidos` se consulta solo con el teléfono (igual que antes); quien conozca un teléfono ve sus pedidos.
6. GPS nunca probado en un teléfono real.
7. DESPLIEGUE.md (EasyPanel) quedó obsoleto; CLOUDFLARE.md menciona nombres de Workers antiguos.

## Migración 12
Documentos: cada repartidor solo sube/lee su carpeta (probado). `crear_solicitud` rechaza precios por debajo del piso por distancia. Docs de despliegue actualizados.

## GPS (migración 13)
App del repartidor: descarta posiciones con precisión peor a 150 m, publica si pasaron 5 s y se movió >8 m (o cada 20 s), mantiene la pantalla activa (Wake Lock) y avisa si el permiso está denegado, sin señal o es impreciso (verificado en producción: el aviso aparece). Política lista para guardar historial de ruta (`tracking_points`), aún sin escribir desde la app. Sigue faltando probarlo en un teléfono real en movimiento.

## Migración 14 — Producción y Finanzas (6 de octubre de 2026)
- **Finanzas / Saldo:** `saldo_repartidor` reformulado para retener la comisión de Domix (80% repartidor / 20% empresa) y discriminar pagos en efectivo (`cash`): el dinero cobrado en mano no infla el saldo digital a retirar, y se descuenta el 20% adeudado a la empresa.
- **Seguridad en entrega:** `confirm_delivery` exige que quien confirme sea el repartidor asignado (`courier_id = domix_uid()`) o el admin.
- **Gestión de claves:** `admin_asignar_clave` creada y habilitada en el panel para crear repartidores con contraseña o cambiarla interactivamente.
- **Sincronización de tarifas:** las reglas de despacho del panel se guardan en la base (`branches.pricing_rules`) y la app de cliente las lee en vivo.
- **Seguridad de APIs:** `/api/responder` y `/api/leer-chat` protegidos con validación de rol `admin`/`despachador`. Modelo de Anthropic actualizado a `claude-3-5-sonnet-20241022`.
- **Notificaciones del panel:** sondeo con detección de pedidos entrantes (`pushNotify` sonoro/visual activo).

## Marcha atrás
`database/migracion_11_rollback.sql` restaura el acceso abierto.

## Auditoría end-to-end — 12 de octubre de 2026
**Conexiones:** GitHub (`domixmensajeria`, ADMIN), Cloudflare (token activo, zona `domixmensajeria.com`, Workers `admin` / `cliente` / `repartidor`) y Supabase (CLI logueado con la cuenta Domix, proyecto enlazado).

**Corregido en código**
- `/api/rpc/[name]` y `/api/data/[table]` del panel usaban la llave `service_role` sin pedir sesión: con esa llave en el entorno cualquiera podía leer todo y ejecutar cualquier función. Ahora usan la llave pública + el `x-domix-token` de quien llama (probado: `admin_asignar_clave` sin sesión responde "no autorizado").
- `wrangler.jsonc` de las tres apps apuntaba a nombres `domix-*` y a dominios `*.turafood.com`; ahora coincide con los Workers reales y los dominios de Domix.
- Plantillas de correo del panel: marca y enlaces de TuraFood → Domix.
- Detalle del servicio visible en Entregas (tarjeta tocable) y aviso cuando el cliente no dejó instrucciones.

**Nuevo (migración 19 + Edge Functions `verificar-telefono` y `notificar-viaje`)**
- Pedido guardado como `pending_verification` hasta verificar el celular por SMS (Twilio Verify); dispositivo recordado 365 días; historial ligado al celular (`mis_viajes`).
- Recibo del viaje por correo (o SMS corto si no hay correo) al pasar a `delivered`.
- La verificación arranca apagada: `update app_config set value='on' where key='verificacion_sms'` cuando Twilio esté configurado.

**Pendiente**
- Aplicar `database/migracion_19_verificacion_telefono.sql` en producción; después desplegar la app de cliente y correr `migracion_19b_cerrar_mis_pedidos.sql`.
- Secretos de las funciones: `WEBHOOK_SECRET`, `RESEND_API_KEY`, `RESEND_FROM`, y los de Twilio (`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` o API key, `TWILIO_VERIFY_SERVICE_SID`, `TWILIO_SMS_FROM` o `TWILIO_MESSAGING_SERVICE_SID`).
- Verificar el dominio `domixmensajeria.com` en Resend (la llave actual solo envía; el remitente sigue siendo `onboarding@resend.dev`).
- El repo `domixmensajeria/domix` es **público** y los docs trajeron claves de prueba (ya rotadas y retiradas de los documentos): conviene hacerlo privado.
- Workers de producción sin secretos (service-role, Resend, WhatsApp, Anthropic).
- Los puertos 3000–3002 los usa otro proyecto en este equipo; Domix corre en 4000–4002 (`.claude/launch.json`).

## Auditoría de estabilidad — 12 de octubre de 2026 (segunda parte)
- **Cali reconstruido:** las tablas `cali_*` tenían políticas abiertas (`USING true`): cualquiera con la llave pública podía leer teléfonos de pasajeros o cambiar precios, y la página mostraba salidas simuladas. Ahora todo pasa por funciones (`cali_*`), con ticket, QR y puestos reales.
- **Registro de conductores:** estaba roto en producción (llamaba a una ruta que no existe en esa app y la base no deja crear perfiles a un anónimo). Reemplazado por la Edge Function `registro-conductor`.
- **Relé de correo abierto:** `/api/notificaciones/email` enviaba correo con destinatario y contenido arbitrarios sin sesión. Desactivada junto con `/api/auth/registro` y `/api/auth/confirmar` (HTTP 410).
- **Textos crudos en el inicio** (`servicios.taxi`, `servicios.placa_blanca`): corregidos.
- **Pendiente para el lanzamiento:** verificar el dominio en Resend, aprobación del perfil de Twilio, hacer privado el repositorio, rotar credenciales pegadas en chats, cargar los secretos del panel en el Worker.
