# Auditoría Integral y Despliegue — Domix Platform

Fecha: 2026-12-18  
Cuenta Cloudflare propietaria: `Domixmensajeriasas@gmail.com's Account` (`dd6bee4786410732e8620142a2e35494`)  
Zona DNS activa: `domixmensajeria.com` (`e692c052f9828c93062b34eccde1def6`)  
Supabase Self-Hosted (EasyPanel): proyecto `domix` / servicio `supabase` en `77.216.203.160` (`https://supabase.domixmensajeria.com`), expuesto públicamente a través del gateway `https://api.domixmensajeria.com`

---

## 1. Despliegue en Vivo (Cloudflare Workers + Custom Domains)

| Servicio           | Worker             | URL en Producción                    | Version ID                             | Verificación HTTP / TLS                                                            |
| ------------------ | ------------------ | ------------------------------------ | -------------------------------------- | ---------------------------------------------------------------------------------- |
| Cliente PWA        | `domix-cliente`    | https://domixmensajeria.com          | `d4ffc8f7-3a0c-4f07-a60e-f043be892461` | HTTP 200, SPA fallback, PWA, SEO + JSON-LD                                         |
| Landing B2B        | `domix-negocios`   | https://negocios.domixmensajeria.com | `6b49ddf0-b58f-4874-bd27-39a22912e820` | HTTP 200, SEO + JSON-LD + `sitemap.xml`                                            |
| Operadores PWA     | `domix-operadores` | https://app.domixmensajeria.com      | `37c9fa6e-a67f-4ee8-ae7a-07bb394c85b3` | HTTP 200, PWA, `PlacaBlancaGate`                                                   |
| Panel Operaciones  | `domix-panel`      | https://panel.domixmensajeria.com    | `eb6293e7-54bf-465d-b983-6a219faac91c` | HTTP 200, `X-Robots-Tag: noindex, nofollow`                                        |
| API & Auth Gateway | `domix-api`        | https://api.domixmensajeria.com      | `9bc91f34-565c-4e49-8be5-9702f49ff7b0` | HTTP 200, `/api/*`, `/rest/v1/*`, `/auth/v1/*`, `/storage/v1/*`, `/functions/v1/*` |

---

## 2. Arquitectura Supabase Self-Hosted (EasyPanel) + Gateway `api.domixmensajeria.com`

- Instancia dedicada y aislada en `https://server.dynamicholdingcompany.com` (`77.216.203.160`, proyecto `domix`, stack Compose `supabase` con PostgreSQL 15.8 + PostGIS 3.3.7 + `pg_cron` + `pg_net` + PostgREST 14.8 + GoTrue `v2.186.0` + Storage + Realtime + Kong).
- Registro DNS A `supabase.domixmensajeria.com -> 77.216.203.160` en Cloudflare con TLS activo y enrutamiento Kong.
- Esquema completo aplicado (`schema.sql`, `migracion_02` a `migracion_53`, `activar_wallet.sql` y `0054_mandado_espera_y_google_auth.sql`): `39` tablas, `3` vistas, `141` funciones personalizadas en `public`, bucket privado `documentos` (`12` objetos) y sincronización de las `22` tablas activas.
- `workers/api` (`api.domixmensajeria.com`) enruta de forma unificada:
  - `/rest/*`, `/auth/*`, `/storage/*`, `/realtime/*` (WebSocket), `/graphql/*` → `SUPABASE_URL` (`https://supabase.domixmensajeria.com`) con CORS completo (`x-domix-token`, `apikey`, `authorization`, etc.).
  - `/functions/v1/*` (`verificar-telefono`, `registro-conductor`, `wompi-firma`, `wompi-webhook`, `notificar-conductor`, `notificar-viaje`, `procesar-secuencias`) ejecutadas de forma nativa contra el Postgres/Storage self-hosted.
  - `/pg` y `/pg/*` bloqueados con `HTTP 403` en el gateway público.

---

## 3. Fórmula Mandado Integrada (Base 15 min + Km + Min Extra)

Fórmula aplicada de forma unificada en `@domix/core`, `workers/api` (`/api/mandado/cotizar`) y PostgreSQL self-hosted (`0054_mandado_espera_y_google_auth.sql`):

$$\text{Valor Mandado} = \text{Base (15 min)} + (\text{Km} \times \text{Tarifa Km}) + (\max(0, \text{Min Espera} - 15) \times \text{Tarifa Espera})$$

- Valores de referencia Buenaventura: Base `$5.000` (incluye primeros 15 min gratis), Km `$1.200`, Minuto extra de espera `$250`.
- Validación en vivo contra `https://api.domixmensajeria.com/api/mandado/cotizar` y `https://api.domixmensajeria.com/rest/v1/rpc/calcular_tarifa_mandado` (`3 km`, `35 min`):
  - `baseFare: 5000`, `distanceFee: 3600`, `extraWaitMinutes: 20`, `waitFee: 5000`, `total: 13600`.

---

## 4. Estado de Integraciones Externas

Verificado mediante `GET https://api.domixmensajeria.com/api/status`:

| Integración                        | Estado actual               | Notas técnicas                                                                                                                                                                                           |
| ---------------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Supabase EasyPanel (`domix`)**   | Conectado y operativo       | `self_hosted_easypanel: true`, `gateway_proxy: true`, `reachable: true`, `mandado_formula_live: true`.                                                                                                   |
| **Resend (Email)**                 | Conectado                   | `RESEND_API_KEY` configurada en `domix-api` y SMTP GoTrue en EasyPanel (`smtp.resend.com`), `REPLY_TO: domixmensajeriasas@gmail.com`.                                                                    |
| **Wompi (Checkout)**               | Clave pública configurada   | Endpoints `/api/wompi/checkout` y `/functions/v1/wompi-firma` listos; agregar `WOMPI_INTEGRITY_SECRET` y `WOMPI_EVENTS_SECRET` vía `wrangler secret put` al activar firma en Worker.                     |
| **Inalambría SMS / OTP**           | Enrutado en gateway         | `/api/sms/enviar`, `/api/sms/verificar` y `/functions/v1/verificar-telefono` implementados en `domix-api`; cargar `INALAMBRIA_API_KEY` vía `wrangler secret put` para envío SMS directo desde el Worker. |
| **Google Auth**                    | Listo en DB, API y frontend | `POST /api/auth/google` y `/auth/v1/*` proxeadas en `api.domixmensajeria.com`; configurar credenciales Google OAuth en EasyPanel y `GOOGLE_CLIENT_ID` al habilitar One-Tap.                              |
| **WhatsApp Cloud API / Claude IA** | Parcial                     | `WHATSAPP_VERIFY_TOKEN` activo en `domix-api`; cargar `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_APP_SECRET` y `ANTHROPIC_API_KEY` cuando se active Meta Cloud API.                                              |
| **WEBHOOK_SECRET (pg_net / cron)** | Activo                      | Sincronizado entre `app_config.webhook_secret` en EasyPanel Postgres y secreto `WEBHOOK_SECRET` en `domix-api`.                                                                                          |

---

## 5. Resultados de Verificación Observados

1. **ESLint (`pnpm lint`) y TypeScript (`pnpm -r --workspace-concurrency=1 typecheck`)**: `0` errores y `0` advertencias.
2. **Tests unitarios Vitest (`51/51`)**:
   - `@domix/core`: `32/32`.
   - `@domix/api`: `2/2`.
   - `@domix/api-worker`: `13/13` (incluye bloqueo `/pg/*`, CORS en proxy Supabase, validación de secretos en `/functions/v1/*`, `/api/mandado/cotizar`).
   - `@domix/ui`: `1/1`.
   - `@domix/panel`: `3/3`.
3. **Auditoría funcional local (`tools/audit/run.mjs` sobre `127.0.0.1:3000–3003` y `:8787`)**:
   - `50/50` pantallas hidratadas (`failures: []`), SEO (`robots.txt`, `sitemap.xml`, JSON-LD y `noindex, nofollow` en panel) y RBAC verificados.
4. **Auditoría móvil PRO (`mobile-pro-audit.mjs` a `390x640`)**:
   - `50/50` pantallas con scroll vertical correcto (`failures: []`), y `9/9` flujos interactivos aprobados (incluye Mandado 35 min = `$13.600`, recargo Turbo = `$17.100`, respuestas en Chat y Bandeja, creación de pedido en Panel, dispersión de saldos y cambio de estado en Placa Blanca).
5. **Auditoría en vivo sobre Cloudflare HTTPS (`verify-prod-easypanel.mjs`)**:
   - `14/14` verificaciones en Chrome real (`390x640` móvil y `1280x800` escritorio) sobre `domixmensajeria.com`, `negocios.domixmensajeria.com`, `app.domixmensajeria.com`, `panel.domixmensajeria.com` y `GET https://api.domixmensajeria.com/auth/v1/health` (`HTTP 200`, GoTrue `v2.186.0`): `0` errores de consola/página, `0` imágenes rotas, `0` desbordamientos horizontales y `0` llamadas residuales a `pwgofasontumxgzahuph`.
