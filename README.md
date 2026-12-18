# Domix Platform

Plataforma frontend React 19 + Vite + Worker API (Hono) para el ecosistema **Domix Mensajería & Logística**, replicando 1:1 el diseño de `/design` sobre el backend existente en Supabase + Wompi + Meta WhatsApp Cloud + Inalambria SMS + Resend.

## Dominios y aplicaciones

| Dominio                        | Paquete                                      | Rol / Contenido                                                                                                            |
| ------------------------------ | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `domixmensajeria.com`          | `apps/cliente` (`@domix/cliente`, PWA)       | App de clientes, web pedir/pagar, Cali, masiva B2B, billetera Wompi                                                        |
| `negocios.domixmensajeria.com` | `apps/negocios` (`@domix/negocios`)          | Landing comercial con vistas previas embebidas                                                                             |
| `app.domixmensajeria.com`      | `apps/operadores` (`@domix/operadores`, PWA) | Repartidores (taxi / moto) y Placas Blancas (`/repartidor/*`, `/cali/*`)                                                   |
| `panel.domixmensajeria.com`    | `apps/panel` (`@domix/panel`)                | Super admin y coordinadores (`/`, `/pedidos`, `/cali`, `/masiva`, `/bandeja`, `/pagos`, etc.)                              |
| `api.domixmensajeria.com`      | `workers/api` (`@domix/api-worker`)          | Hono en Cloudflare Workers: `/api/geocode`, `/api/ruta`, `/api/tiles`, `/api/whatsapp`, `/api/leer-chat`, `/api/responder` |

## Paquetes compartidos

- `packages/assets` (`@domix/assets`): imágenes y SVGs optimizados del diseño.
- `packages/ui` (`@domix/ui`): estilos globales, `@fontsource/manrope`, `PhoneViewport` responsivo (sin carcasa falsa en desktop/tablet).
- `packages/core` (`@domix/core`): motor matemático oficial (`quote()`, `cotizarEncomiendaCali()`, `liquidacionPuestoCali()`, `cotizarMasiva()`, `copFormatter`, `normTel`, `appUrl`).
- `packages/api` (`@domix/api`): cliente Supabase con header `x-domix-token`, `device_token` (`tokenPara()`), RPCs tipadas y flujos Wompi (`DX-`, `DXC-`, `DXS-`).

## Comandos principales

```bash
pnpm install
cp .env.example .env

# Desarrollo por app
pnpm dev:cliente     # http://localhost:3001
pnpm dev:negocios    # http://localhost:3003
pnpm dev:operadores  # http://localhost:3002
pnpm dev:panel       # http://localhost:3000

# Verificación completa
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm visual          # Comparación píxel a píxel de las 50 pantallas vs /design
```

## Despliegue en Cloudflare

Cada app publica static assets SPA (`wrangler.jsonc` con `not_found_handling: "single-page-application"`), y `workers/api` expone las rutas `/api/*`. Configurar secretos del Worker API con:

```bash
cd workers/api
wrangler secret put SUPABASE_ANON_KEY
wrangler secret put SUPABASE_SERVICE_ROLE_KEY
wrangler secret put ANTHROPIC_API_KEY
wrangler secret put WHATSAPP_ACCESS_TOKEN
wrangler secret put WHATSAPP_VERIFY_TOKEN
wrangler secret put WHATSAPP_APP_SECRET
wrangler secret put RESEND_API_KEY
```
