# Medición: Google Analytics 4 + Tag Manager

## Cómo está hecho (ya en el código)
- `components/Medicion.js` (cliente y repartidor): pregunta permiso; **no carga nada de Google hasta que la persona acepta**.
- `lib/medir.js`: eventos del embudo. Nunca llevan nombre, celular, correo, direcciones ni códigos de pedido.
- Las URL se limpian antes de salir: `/seguimiento/<código>` → `/seguimiento/codigo`; solo se conservan `tipo`, `utm_*` y `gclid`.
- Se activa poniendo el ID del contenedor en `NEXT_PUBLIC_GTM_ID` (`cliente-app/.env.production` y `repartidor-app/.env.production`). Vacío = no se mide nada. El admin no se mide.

## Eventos
| Evento | App | Datos |
|---|---|---|
| `pagina_vista` | ambas | `pagina_url`, `pagina_ruta` (limpias) |
| `pedido_creado` | cliente | `servicio`, `valor`, `currency` |
| `sms_enviado`, `sms_verificado` | cliente | — |
| `cali_puesto_reservado` | cliente | — |
| `cali_encomienda_creada` | cliente | `tamano`, `sentido` |
| `registro_conductor_inicio`, `registro_conductor_enviado` | repartidor | `tipo` |
| `recarga_iniciada`, `recarga_aprobada` | repartidor | `valor`, `currency` |

## Configuración a hacer en Google (una sola vez)
**Google Analytics 4** (analytics.google.com, cuenta domixmensajeriasas@gmail.com)
1. Cuenta "Domix Mensajería" → propiedad "Domix web", zona horaria Bogotá, moneda COP.
2. Flujo de datos web `https://domixmensajeria.com` → anotar el ID de medición `G-…`.
3. Medición mejorada: **apagar** "cambios de página según el historial del navegador", "clics salientes" e "interacciones con formularios" (las vistas las envía el sitio ya limpias).
4. Marcar como eventos clave: `pedido_creado`, `sms_verificado`, `registro_conductor_enviado`, `recarga_aprobada`.
5. Retención de datos: 14 meses. No activar señales de Google ni vincular publicidad.

**Tag Manager** (tagmanager.google.com)
1. Cuenta "Domix Mensajería" → contenedor web "domixmensajeria.com" → anotar `GTM-…`.
2. Variables de capa de datos: `pagina_url`, `pagina_ruta`, `servicio`, `valor`, `currency`, `tipo`, `tamano`, `sentido`.
3. Etiqueta de Google (`G-…`) en "Inicialización", con `send_page_view = false` y `page_location = {{pagina_url}}`.
4. Etiqueta de evento GA4 `page_view` con el activador de evento personalizado `pagina_vista` (`page_location = {{pagina_url}}`).
5. Una etiqueta de evento GA4 con nombre `{{Event}}`, activada por la expresión regular `^(pedido_creado|sms_enviado|sms_verificado|cali_puesto_reservado|cali_encomienda_creada|registro_conductor_inicio|registro_conductor_enviado|recarga_iniciada|recarga_aprobada)$`, con los parámetros de las variables y `page_location = {{pagina_url}}`.
6. Probar con "Vista previa" y publicar la versión.

**Search Console** (opcional, recomendado): propiedad de dominio `domixmensajeria.com` (se verifica con un registro TXT en el DNS de Cloudflare).
