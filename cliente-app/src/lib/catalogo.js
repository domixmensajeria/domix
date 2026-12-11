/* Qué ofrece Domix, en un solo lugar: lo usan la lista de servicios y el detalle de cada uno. */
export const CATALOGO = [
  {
    id: 'taxi', nombre: 'Taxi', etiqueta: 'AUTORIZADO', img: '/assets/svc-carro.webp', ruta: '/pedir?tipo=taxi',
    corto: 'Taxi autorizado en Buenaventura. Pides, se sube y el precio lo ves antes.',
    largo: 'Viaja a cualquier punto de Buenaventura. Pides, se sube y se relaja: el precio se fija antes de arrancar y no cambia por el tráfico.',
    datos: [['Desde', '$6.000'], ['Personas', '4'], ['Espera', '3 min']],
    pasos: [['Pon tu destino', 'Escríbelo o elígelo en el mapa. Te mostramos el precio exacto antes de pedir.'], ['Encuentra a tu conductor', 'Verifica la placa, dile tu código y sigue el carro en el mapa.'], ['Paga en efectivo', 'Le pagas directo al conductor al llegar.']],
    cta: 'Pedir un taxi',
  },
  {
    id: 'cali', nombre: 'Viajes a Cali', etiqueta: 'ABONO 30%', img: '/assets/svc-hora.webp', ruta: '/cali',
    corto: 'Salidas programadas. Reserva tu puesto pagando solo el 30% y el resto al subir.',
    largo: 'Viaja entre Buenaventura y Cali en carro de placa blanca, por puesto. Eliges tu salida, reservas con un abono y recibes un ticket con código QR.',
    datos: [['Desde', '$60.000'], ['Abono', '30%'], ['Salidas', 'Todo el día']],
    pasos: [['Elige tu salida', 'Mira las salidas de hoy con los puestos libres y el precio.'], ['Reserva tu puesto', 'Abonas el 30% y recibes tu ticket con QR.'], ['Sube y paga el resto', 'Muestra el ticket al conductor y paga el saldo al subir.']],
    cta: 'Ver salidas',
  },
  {
    id: 'encomienda', nombre: 'Encomiendas', etiqueta: 'RÁPIDO', img: '/assets/svc-envio.webp', ruta: '/pedir?tipo=encomienda',
    corto: 'Envío de paquetes y mercancías a nivel local, con seguimiento y código de entrega.',
    largo: 'Un repartidor recoge tu paquete donde estés y lo entrega en la dirección exacta. Sigues el recorrido y el receptor da un código para cerrar la entrega.',
    datos: [['Desde', '$6.000'], ['Seguimiento', 'En vivo'], ['Entrega', 'Con código']],
    pasos: [['Dinos qué envías', 'Recogida, entrega y una descripción corta.'], ['Sigue tu envío', 'Ves al repartidor en el mapa y recibes avisos.'], ['Entrega con código', 'El receptor dice su código de 4 dígitos y listo.']],
    cta: 'Enviar una encomienda',
  },
  {
    id: 'mandado', nombre: 'Mandados', etiqueta: 'NUEVO', img: '/assets/svc-moto.webp', ruta: '/pedir?tipo=mandado',
    corto: 'Compras, pagos, recados y diligencias varias: alguien lo hace por ti.',
    largo: 'Dinos qué necesitas y un repartidor lo hace por ti: comprar, recoger llaves, hacer una fila o llevar algo de un lado a otro.',
    datos: [['Desde', '$6.000'], ['Respuesta', 'Minutos'], ['Pago', 'Efectivo']],
    pasos: [['Cuéntanos qué hacer', 'Una línea basta: qué recoger y dónde.'], ['Un repartidor lo hace', 'Te avisamos cuando lo recoge y va en camino.'], ['Lo recibes y pagas', 'Código de entrega y pago en efectivo.']],
    cta: 'Pedir un mandado',
  },
  {
    id: 'masiva', nombre: 'Entrega masiva B2B', etiqueta: 'COMERCIOS', img: '/assets/svc-envio.webp', ruta: '/masiva',
    corto: 'Programa lotes diarios o para mañana con tarifa preferencial por volumen.',
    largo: 'Ideal para tiendas virtuales, farmacias y empresas con múltiples envíos al día. Agenda recogida hoy o mañana con precio escalonado desde $4.000 por unidad.',
    datos: [['Desde', '$4.000/u'], ['Agenda', 'Hoy / Mañana'], ['Soporte', 'Coordinador']],
    pasos: [['Programa tu lote', 'Indica fecha, franja horaria, número de paquetes y lista de destinos.'], ['Confirmación inmediata', 'Recibes código MAS- y tarifa por volumen al instante.'], ['Recolección y entregas', 'Domix recoge todo en tu local y despacha cada ruta.']],
    cta: 'Programar entrega masiva',
  },
];

export const servicioPorId = (id) => CATALOGO.find((s) => s.id === id) || null;
