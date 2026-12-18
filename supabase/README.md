# Backend en Supabase Self-Hosted (EasyPanel) vía `api.domixmensajeria.com`

Este proyecto React consume el backend self-hosted desplegado en EasyPanel (`supabase.domixmensajeria.com`) y proxeado por el gateway `workers/api` (`https://api.domixmensajeria.com`):

- **39 tablas + 3 vistas + bucket privado `documentos`** (`schema.sql`, migraciones `02` a `53`, `activar_wallet.sql` y `0054_mandado_espera_y_google_auth.sql`).
- **141 funciones / RPCs PostgreSQL** consumidas desde `@domix/api/rpcs` con inyección automática de `x-domix-token` (`fetchConSesion` en `@domix/api/client`) y `device_token` (`tokenPara()` en `@domix/api/storage`).
- **7 rutas de Edge Functions (`/functions/v1/*` en `workers/api`)**:
  1. `verificar-telefono` (Inalambria SMS)
  2. `registro-conductor` (flujo `INS-XXXXXX` + Signed URLs en `documentos`)
  3. `notificar-conductor` (Resend al aprobar conductor)
  4. `notificar-viaje` (recibo HTML por Resend / respaldo SMS)
  5. `procesar-secuencias` (`pg_cron` + baja en 1 clic)
  6. `wompi-firma` (checkout firmado para `DX-`, `DXC-`, `DXS-`)
  7. `wompi-webhook` (triple validación y acreditación idempotente)
