# Módulo de Empresas, Bodegaje y Contra Entrega — Domix Mensajería

Para domixmensajeria.com y admin.domixmensajeria.com. Parte de lo que ya existe: `service_requests`, `cali_encomiendas`, `payouts`, `comisiones_servicio` (migración 36), `branches` (sucursales) y la wallet de conductores (`docs/WALLET_CONDUCTORES.md`).

## 1. Menús del admin (separación)
| Módulo | Contenido |
|---|---|
| Movilidad / Taxis | pedidos taxi, conductores taxi, wallet y comisiones |
| Placa blanca | salidas Buenaventura ⇄ Cali, puestos, encomiendas en los dos sentidos |
| Mensajería | domicilios, mandados, encomiendas urbanas |
| **Empresas / Bodegaje (B2B)** | empresas, inventario, recepciones, despachos, cobros por servicio |

Todo filtrable por sucursal (`branch_id`): vista "Todas" y vista individual.

## 2. Tarifa de encomienda regional (parametrizable)
```
tarifa = base_ruta[origen→destino]
       + tamaño[pequeño|mediano|grande|platón]
       + peso_extra * max(0, kg - kg_incluidos)
       + seguro * valor_declarado
       (+ recargo urgente)
```
Valores en una tabla `tarifas_ruta(branch_id, origen, destino, ...)` editable en el admin. Hoy los precios por tamaño ya viven en la base (migraciones 27–28); se extiende con ruta, peso y seguro.

## 3. Clientes e inventario de artículos
- **Cliente autónomo:** en la app agrega líneas de artículo (`descripcion`, `cantidad`, `variante`) a su envío.
- **Operador:** el admin crea la empresa/cliente (nombre, cédula o NIT, teléfono, dirección, ciudad) y carga el inventario.
```
empresas(id, nombre, nit, telefono, email, direccion, ciudad, branch_id)
articulos(id, empresa_id, sku, nombre, variante, unidad)
inventario_movimientos(id, articulo_id, bodega_id, tipo, cantidad, ref_servicio, created_at)
   tipo: entrada | salida | ajuste | merma
```
Stock = suma de movimientos. **Descuento automático:** al pasar un despacho a `picked_up`, un trigger inserta una `salida` por cada línea; al cancelar, un `ajuste` de reverso. Nunca se edita un movimiento.

## 4. Contra entrega y garantía de cobro
- El pedido contra entrega lleva `cobro_producto` (lo que cobra la tienda) y `tarifa_servicio` (lo de Domix).
- El cliente paga **total = producto + servicio** en efectivo al mensajero.
- **Regla de garantía:** el mensajero solo puede marcar "entregado" si registra el recaudo (`recaudo_confirmado`) por el monto total, con foto/PIN del cliente. Sin recaudo registrado no cierra el pedido.
- **Liquidación a la tienda:** al cerrar, se crean dos movimientos: comisión Domix (descontada del recaudo) y `por_pagar_empresa = cobro_producto`. El admin consigna a la empresa en cortes y los marca pagados (mismo flujo de `payouts`).
- **Alerta:** mensajero con recaudos sin entregar a caja pasado el corte del día; tope de efectivo en mano por mensajero.
- Contra entrega solo habilitado para empresas con contrato (B2B), no para clientes sueltos.

## 5. Bodegaje y fulfillment
Tres servicios, cada uno con su línea de cobro (`servicios_bodega`):
1. **Bodegaje:** recepción a granel (entrada de inventario con acta), cobro por m³/día o por unidad/mes.
2. **Despacho local:** el cliente final pide un producto guardado; sale del inventario y se cobra distribución, más el bodegaje devengado.
3. **Acondicionamiento (valor añadido):** órdenes de trabajo (empaque, ensamblaje, colocar accesorios) con tarifa por unidad antes del despacho.

La factura/cobro a la empresa desglosa: almacenamiento + acondicionamiento + distribución.

## 6. Orden de entrega sugerido
1. Empresas + artículos + movimientos de inventario (admin).
2. Contra entrega con recaudo obligatorio y liquidación a la tienda.
3. Tarifa regional parametrizable por sucursal.
4. Bodegaje y acondicionamiento con cobro desglosado.

## Decisiones que necesito de ti
- ¿Contra entrega solo B2B o también a clientes sueltos?
- Tope de efectivo por mensajero y hora de corte diario.
- ¿La bodega empieza en Buenaventura, en Cali o en ambas?
