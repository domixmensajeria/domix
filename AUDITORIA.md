# Auditoría Integral y Despliegue — Domix Platform

Fecha: 2026-12-17  
Cuenta Cloudflare propietaria: `Domixmensajeriasas@gmail.com's Account` (`dd6bee4786410732e8620142a2e35494`)  
Zona DNS activa: `domixmensajeria.com` (`e692c052f9828c93062b34eccde1def6`)  
Proyecto Supabase Cloud: `pwgofasontumxgzahuph` (`sa-east-1`)

---

## 1. Despliegue en Vivo (Cloudflare Workers + Custom Domains)

| Servicio           | Worker             | URL en Producción                    | Version ID                             | Verificación HTTP / TLS                                        |
| ------------------ | ------------------ | ------------------------------------ | -------------------------------------- | -------------------------------------------------------------- |
| Cliente PWA        | `domix-cliente`    | https://domixmensajeria.com          | `9431c7a8-950c-4268-bdfe-00a83b5e2a62` | HTTP 200, SPA fallback, PWA, SEO + JSON-LD                     |
| Landing B2B        | `domix-negocios`   | https://negocios.domixmensajeria.com | `83d6600d-075b-4a19-9723-ddf53235466f` | HTTP 200, SEO + JSON-LD + `sitemap.xml`                        |
| Operadores PWA     | `domix-operadores` | https://app.domixmensajeria.com      | `0805bf64-6300-43c9-8182-0c240d8c728c` | HTTP 200, PWA, `PlacaBlancaGate`                               |
| Panel Operaciones  | `domix-panel`      | https://panel.domixmensajeria.com    | `97573a08-5ac2-4347-8844-62ba9ee2f8f7` | HTTP 200, `X-Robots-Tag: noindex, nofollow`                    |
| API Gateway (Hono) | `domix-api`        | https://api.domixmensajeria.com      | `e4a16c76-6a94-4fd8-bdda-7d1826e55332` | HTTP 200, `/api/health`, `/api/status`, `/api/mandado/cotizar` |

---

## 2. Fórmula Mandado Integrada (Base 15 min + Km + Min Extra)

Fórmula aplicada de forma unificada en `@domix/core`, `workers/api` (`/api/mandado/cotizar`) y PostgreSQL/Supabase (`0054_mandado_espera_y_google_auth.sql`):

$$\text{Valor Mandado} = \text{Base (15 min)} + (\text{Km} \times \text{Tarifa Km}) + (\max(0, \text{Min Espera} - 15) \times \text{Tarifa Espera})$$

- Valores de referencia Buenaventura: Base `$5.000` (incluye primeros 15 min gratis), Km `$1.200`, Minuto extra de espera `$250`.
- Validación en vivo contra `https://api.domixmensajeria.com/api/mandado/cotizar` (`3 km`, `35 min` / `20 min extra`):
  - `baseFare: 5000`, `distanceFee: 3600`, `extraWaitMinutes: 20`, `waitFee: 5000`, `total: 13600`.
- Validación en SQL vivo (`public.calcular_tarifa_mandado(3, 35)` en `pwgofasontumxgzahuph`): `total: 13600` (`wait_fee: 5000`); `calcular_tarifa_mandado(3, 15)`: `total: 8600` (`wait_fee: 0`).

---

## 3. Google Auth y Supabase Self-Hosted (Easypanel)

- Migración `supabase/migrations/0054_mandado_espera_y_google_auth.sql` y script idempotente `supabase/aplicar_selfhosted.sh` listos para ejecutar sobre PostgreSQL/Supabase self-hosted en Easypanel.
- Doble flujo implementado:
  - **OAuth GoTrue (`signInWithGoogleOAuth` + `onAuthStateChange` → `vincular_google_sesion`)** en `ClientSessionProvider.tsx` y `packages/api`, con `persistSession` y `detectSessionInUrl` habilitados automáticamente cuando `VITE_SUPABASE_ANON_KEY` está configurada.
  - **Google One-Tap / ID Token (`POST /api/auth/google` → `vincular_google_auth`)** en `workers/api/src/integrations.ts`.

---

## 4. Estado de Integraciones Externas

Verificado mediante `GET https://api.domixmensajeria.com/api/status`:

| Integración                           | Estado actual                   | Notas técnicas                                                                                                                                                                                                          |
| ------------------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Supabase (`pwgofasontumxgzahuph`)** | Conectado y operativo           | `reachable: true`, `mandado_formula_live: true`. Migración `0054` aplicada en vivo.                                                                                                                                     |
| **Resend (Email)**                    | Conectado                       | `RESEND_API_KEY` configurada como secreto en `domix-api`, `REPLY_TO: domixmensajeriasas@gmail.com`.                                                                                                                     |
| **Wompi (Checkout)**                  | Clave pública configurada       | `/api/wompi/checkout` proxya hacia la Edge Function firmada `wompi-firma` en Supabase (donde residen `WOMPI_INTEGRITY_SECRET` y `WOMPI_EVENTS_SECRET`).                                                                 |
| **Inalambría SMS / OTP**              | Operativo vía proxy Supabase    | `/api/sms/enviar` y `/api/sms/verificar` envían al endpoint Supabase `verificar-telefono` (donde reside `INALAMBRIA_API_KEY`). Para verificación directa sin Edge Function, cargar `INALAMBRIA_API_KEY` en `domix-api`. |
| **Google Auth**                       | Listo en DB, API y frontend     | Activar proveedor Google en Supabase Auth (Cloud o Easypanel) y opcionalmente `VITE_GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_ID` para One-Tap.                                                                                |
| **WhatsApp Cloud API / Claude IA**    | Pendiente de secretos en Worker | `WHATSAPP_VERIFY_TOKEN` cargado en `domix-api`; falta cargar `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_APP_SECRET` y `ANTHROPIC_API_KEY` vía `wrangler secret put` cuando se active el webhook de Meta.                        |
| **GitHub (`domixmensajeria/domix`)**  | Autenticado                     | CLI `gh` activa como `domixmensajeria`. Configurar secretos `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` y variables `VITE_SUPABASE_*` en Settings del repo para habilitar `.github/workflows/deploy.yml`.           |

---

## 5. Resultados de Verificación Observados

1. **ESLint (`pnpm lint`)**: `0` errores y `0` advertencias en todo el monorepo tras el último cambio.
2. **TypeScript (`pnpm -r typecheck` + `@domix/api-worker typecheck`)**: `0` errores.
3. **Tests unitarios Vitest (`48/48`)**:
   - `@domix/core`: `32/32` (incluye fórmulas Mandado `$13.600` y `$8.600`, Encomiendas, Placa Blanca 90/10, auto-surge).
   - `@domix/api`: `2/2`.
   - `@domix/api-worker`: `10/10` (incluye `/api/mandado/cotizar`, HMAC webhook Wompi, CORS).
   - `@domix/ui`: `1/1`.
   - `@domix/panel`: `3/3` (`PanelAuthProvider`).
4. **Auditoría funcional local (`tools/audit/run.mjs` sobre `127.0.0.1:3000–3003` y `:8787`)**:
   - `50/50` pantallas hidratadas sin errores de consola, errores de página, imágenes rotas ni desbordamiento horizontal.
   - RBAC validado (`coordinador` bloqueado en `/pagos`; `placa_blanca` redirigido desde `/home` hacia `/cali`).
   - SEO (`robots.txt`, `sitemap.xml`, `canonical`, Open Graph, JSON-LD en `cliente`/`negocios`; `noindex, nofollow` en `panel`) y cabeceras de seguridad `_headers` verificados.
5. **Auditoría en vivo sobre Cloudflare HTTPS (`verify-prod-browser.mjs`)**:
   - Rutas principales y profundas (`/pedir`, `/cali/encomienda`, `/cali`, `/pedidos`), `robots.txt`, `sitemap.xml` y `manifest.webmanifest` respondieron HTTP `200`, con `0` errores de consola/página, `0` imágenes rotas y `0 px` de desbordamiento.
6. **Correcciones críticas detectadas y resueltas durante auditoría**:
   - Reemplazo estático de `import.meta.env.VITE_*` en `@domix/api` (`client.ts` y `functions.ts`) para evitar que Vite/Rolldown omitiera `VITE_SUPABASE_ANON_KEY` y `VITE_API_URL` en producción.
   - Adaptación en `CourierSessionProvider.tsx`, `integrations.ts` y `whatsapp.ts` para el retorno tabular de `public.validar_sesion` (`rol` en arreglo) y consulta RLS a `vehicles.vehicle_type` y `taxi_piloto_config`.
