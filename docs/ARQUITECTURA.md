# Domix — arquitectura del frontend (rediseño)

Fuente de verdad: `design/` (export de Claude Design, **no se modifica**) + `01_PROMPT…` y
`02_ARQUITECTURA_LOGICA…` (sistema en producción). Este repo reemplaza **solo el frontend**.

## Qué NO se toca (ya está en producción)

- Supabase Self-Hosted en EasyPanel (`supabase.domixmensajeria.com`, expuesto vía `api.domixmensajeria.com`): 54 migraciones, 141 funciones personalizadas, RLS (`x-domix-token`), y las 7 rutas de Edge Functions
  (`verificar-telefono`, `registro-conductor`, `notificar-conductor`, `notificar-viaje`,
  `procesar-secuencias`, `wompi-firma`, `wompi-webhook`). Wompi/Resend/Inalambria/WhatsApp se enrutan por `workers/api`.
- Auth propio: sesión `localStorage['domix_sesion']`, cabecera `x-domix-token` (wrapper `fetchConSesion`),
  `device_token` SMS (`domix_dispositivo`). Se porta tal cual a `@domix/api`.
- Fórmulas: `quote()`, `cotizarEncomiendaCali()` ($26.000+), liquidación Cali 90/10 + retención 48 h,
  escalas B2B, PIN de entrega de 4 dígitos. Se portan a `@domix/core` con tests.
- Rutas con contrato externo (Wompi redirige a ellas): `/cuenta?recarga=DXC-…`,
  `/seguimiento/:code?pago=DXS-…`, `app.*/ganancias?recarga=DX-…`.

## Mapa de dominios → apps

| Host                         | App                     | Rutas (contrato de producción)                                                                                                                   |
| ---------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| domixmensajeria.com          | `apps/cliente` (PWA)    | `/ /pedir /cali /masiva /servicios /pedidos /seguimiento/:code /cuenta /privacidad /terminos`                                                    |
| negocios.domixmensajeria.com | `apps/negocios`         | landing comercial                                                                                                                                |
| app.domixmensajeria.com      | `apps/operadores` (PWA) | `/ /registro /home /cali /entregas /ganancias /cuenta` — el rol (`taxi`/`placa_blanca`/`repartidor`) decide la cabina; placa blanca va a `/cali` |
| panel.domixmensajeria.com    | `apps/panel`            | `/ /pedidos /cali /masiva /bandeja /solicitudes /pagos /despacho /turbo /equipo /sedes /api-docs`                                                |

> Nota: la doc de producción nombra el panel `admin.domixmensajeria.com`; se usará `panel.` (decisión
> del cliente). El Worker/DNS antiguo puede quedar como alias redirigido. Configurable por `VITE_URL_PANEL`.

## Diferencias deliberadas frente al código actual

1. Next.js 16 + OpenNext → **Vite + React 19 SPA** servidas con Workers Static Assets (más rápido de
   construir y desplegar). Las rutas `/api/*` (geocode Photon, ruta OSRM, tiles OSM, webhook WhatsApp,
   `leer-chat`, `responder`) pasan a **un Worker `workers/api` (Hono)** con las mismas firmas.
2. El diseño manda: estilos extraídos 1:1 del export (CSS Modules), íconos lucide, Manrope.
   Material Symbols / `iconos.js` ya no aplica.
3. Guard de roles del panel: `Coordinador` sin `/pagos /despacho /turbo /equipo /sedes /api-docs`
   (UI + RLS ya existente).

## Fases

1. Transpilar diseño → React (hecho: 50 pantallas) y verificar píxel a píxel contra `design/`.
2. `@domix/core` (fórmulas + tests) y `@domix/api` (cliente Supabase tipado, un wrapper por RPC).
3. Conectar pantallas a datos reales sustituyendo `*.logic.ts` (mock) por hooks con TanStack Query.
4. `workers/api`, PWA (manifest/sw), i18n ES/EN, temas, GTM bajo consentimiento.
5. CI GitHub (typecheck, lint, test, visual) y despliegue Cloudflare por app.
