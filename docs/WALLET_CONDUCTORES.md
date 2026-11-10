# Wallet prepago y comisiones del conductor — Domix

Aplica a domixmensajeria.com (cliente), app.domixmensajeria.com (conductor) y admin.domixmensajeria.com.

## Punto de partida (lo que ya existe)
- `service_requests.status`: `requested → assigned → picked_up → in_progress → delivered`.
- Saldo hoy se **calcula** (`saldo_repartidor_impl`): efectivo resta la parte de Domix, digital suma la del conductor; `payouts` + `solicitar_retiro` / `resolver_retiro` para retiros.
- Migración 36 (escrita, sin aplicar): % del conductor **por tipo de servicio** (`comisiones_servicio`) y `ajustes_saldo` (abonos/descuentos del admin).
- Para taxi con 12 % de comisión: `set_comision('taxi', 88)`.

## 1. Wallet prepago (recarga previa obligatoria)
Tabla de movimientos (libro contable, nunca se edita, solo se agregan filas):

```
wallet_movimientos(id, courier_id, tipo, monto, saldo_despues, service_id null,
                   referencia, creado_por, created_at)
  tipo: recarga | comision | ajuste | retiro | reverso
  monto: + entra / − sale
```
Saldo = último `saldo_despues` (o suma). Una función `wallet_saldo(courier)` lo da.

**Umbral mínimo** (configurable en `app_config`): `wallet_minimo = comisión de la carrera mínima`
= `tarifa_minima_taxi * (100 - pct_conductor('taxi')) / 100` → 8.000 × 12 % = **$960**.

**Regla de acceso** (en la base, no en la app, para que no se pueda saltar):
```
puede_recibir(courier) = wallet_saldo(courier) >= wallet_minimo
```
- `accept_request` (RPC de aceptar) rechaza con `saldo_insuficiente` si no se cumple.
- Las políticas de lectura de pedidos abiertos (`courier_atiende`) también exigen `puede_recibir`: sin saldo, el conductor ni ve ofertas.
- Al terminar una carrera, si el saldo queda `< wallet_minimo`, el conductor pasa a `offline` y la app muestra "Recarga para seguir recibiendo servicios".

## 2. Descuento automático de comisión
Trigger `AFTER UPDATE OF status ON service_requests`, **atómico** (misma transacción):
```
SI nuevo = 'picked_up' Y no existe movimiento 'comision' para ese service_id:
    comision = round(price * (100 - pct_conductor(service_type)) / 100)
    insertar wallet_movimientos(tipo='comision', monto=-comision, service_id)
SI nuevo = 'cancelled' Y ya había comisión: insertar 'reverso' (+comision)
```
Idempotente por `(service_id, tipo='comision')` único. Cobrar en "usuario a bordo" asegura la comisión aunque luego el cliente discuta o el conductor no cierre el viaje.
Cuando la comisión ya se cobró de la wallet, el cálculo viejo de "efectivo debe 30 %" se retira de `saldo_repartidor_impl` (no cobrar dos veces).

## 3. Recargas
- **Todos los pagos son por Wompi (decisión del dueño).** El conductor elige el monto, la app lo manda a Wompi (Nequi, tarjeta o PSE) y el saldo se acredita solo cuando Wompi confirma: función `wompi-firma` (firma el cobro), `wompi-webhook` (valida firma del evento, consulta el estado real a Wompi y compara monto y referencia), tabla `recargas_wompi` y RPC `wompi_acreditar` (migración 47). El flujo manual con comprobante quedó solo como herramienta interna del admin (ajustes).
- **Pasarela (Wompi, semana 2-3):** Edge Function que crea la transacción y un webhook firmado que inserta la `recarga` al estado APPROVED. Costo pasarela por recarga ≈ $700 + 2,65 % + IVA 19 % sobre esa comisión; por eso se incentivan recargas **grandes** (una sola comisión de pasarela).
- **Peldaños:** $20.000 · **$30.000 (≈31 carreras mínimas)** · $50.000 · $100.000 · monto libre. En la app: tarjeta "Tu saldo" con barra de "carreras que te alcanzan" (`saldo / comisión mínima`), aviso a las 5 carreras restantes y botón de recarga fijo cuando está bajo.

## 4. Efectivo, fuga de dinero y alertas
- Con wallet prepago la comisión ya está cobrada antes de entregar: el efectivo del cliente es 100 % del conductor, no hay cartera por cobrar.
- Alertas en el admin (vista "Riesgo"):
  - Conductor con saldo `< umbral` que sigue `online` (no debería pasar).
  - Más de N viajes en efectivo seguidos sin recarga.
  - Recargas rechazadas / comprobantes repetidos (misma referencia).
  - Cancelaciones después de `picked_up` (se reversa solo con aprobación del admin).
- Conciliación diaria: `sum(recargas) − sum(comisiones) − sum(retiros) = sum(saldos)`; si no cuadra, alerta.

## Orden de entrega sugerido
1. Migración 36 + 35 aplicadas (porcentajes, ajustes, cuenta del cliente).
2. `wallet_movimientos`, trigger de comisión, `puede_recibir` y bloqueo al aceptar.
3. Recarga manual con aprobación del admin + tarjeta "Tu saldo" en la app.
4. Wompi + alertas de riesgo.

## Sucursales (Cali, Palmira…)
`branches` ya guarda ciudad, centro, radio, `pricing_rules` y `is_active`. Falta que **todo** cuelgue de la sucursal: `comisiones_servicio`, servicios habilitados, tarifas, conductores y pedidos con `branch_id`, y que el admin tenga selector "Todas / una sucursal". Abrir Palmira = crear la fila, elegir servicios y tarifas; los mapas y lugares de la ciudad se cargan por sucursal.
