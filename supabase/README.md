# Backend existente en Supabase (`pwgofasontumxgzahuph`)

Este proyecto React consume **directamente** la base de datos y las Edge Functions que ya están en producción en Supabase (región São Paulo):

- **38 tablas + 1 vista + bucket privado `documentos`** (migraciones `01` a `53`).
- **118 funciones / RPCs PostgreSQL** consumidas desde `@domix/api/rpcs` con inyección automática de `x-domix-token` (`fetchConSesion` en `@domix/api/client`) y `device_token` (`tokenPara()` en `@domix/api/storage`).
- **7 Edge Functions (Deno)**:
  1. `verificar-telefono` (Inalambria SMS / Twilio Verify)
  2. `registro-conductor` (flujo `INS-XXXXXX` + Signed URLs en `documentos`)
  3. `notificar-conductor` (Resend + WhatsApp Cloud API al aprobar conductor)
  4. `notificar-viaje` (recibo HTML + mapa PNG por Resend / respaldo SMS)
  5. `procesar-secuencias` (`pg_cron` + baja en 1 clic)
  6. `wompi-firma` (checkout firmado para `DX-`, `DXC-`, `DXS-`)
  7. `wompi-webhook` (triple validación y acreditación idempotente)

Las migraciones y Edge Functions originales permanecen en el repositorio de producción; aquí no se duplican ni se alteran contratos SQL existentes.
