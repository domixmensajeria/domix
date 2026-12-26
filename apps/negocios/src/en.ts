/* Diccionario inglés del sitio: «español|english». `{}` captura lo que cambie. */
const FRASES = `
Tú vendes.|You sell.
Domix entrega.|Domix delivers.
Entregas, bodega y viajes entre Buenaventura y Cali, sin montar tu propia flota.|Deliveries, storage and trips between Buenaventura and Cali, without building your own fleet.
Programar envíos|Schedule deliveries
Guardar inventario|Store inventory
Rastrear un código|Track a code
Código de tu envío o viaje|Your delivery or trip code
Rastrear|Track
Domicilios|Deliveries
Mandados|Errands
Viajes a Cali|Trips to Cali
Distribución|Distribution
Desde {}|From {}
Base {}|Base {}
Para cada tipo de negocio|For every kind of business
Tiendas y restaurantes|Shops and restaurants
Cada venta sale con un repartidor y tu cliente la sigue en vivo.|Every sale leaves with a courier and your customer follows it live.
Tiendas virtuales|Online stores
Guardamos tu inventario en Buenaventura o Cali y despachamos desde una venta.|We store your inventory in Buenaventura or Cali and ship from a single sale.
Desde $1.000 por unidad al mes|From $1,000 per unit a month
Envíos a Cali|Shipping to Cali
Cajas y repuestos por medidas y peso, con rastreo por etapas.|Boxes and parts priced by size and weight, tracked at every stage.
Oficinas|Offices
Documentos, radicados, compras y filas con el precio claro desde el inicio.|Documents, filings, purchases and queues, with a clear price from the start.
Mientras más envías, menos pagas|The more you ship, the less you pay
Mueve la barra y mira tu precio. Sin mínimos ni contratos.|Move the slider and see your price. No minimums, no contracts.
Entregas|Deliveries
Bodega|Storage
Entregas en una ruta|Deliveries in one route
cada una|each
{} en total|{} in total
Programar|Schedule
una entrega|one delivery
{} entregas|{} deliveries
Unidades guardadas|Units stored
al mes|per month
Con acta y foto de ingreso|With an entry record and photo
Guardar mi inventario|Store my inventory
Tu cliente lo ve llegar|Your customer sees it coming
Subes las entregas|You upload the deliveries
Una por una o hasta 60 en la misma ruta.|One by one, or up to 60 in the same route.
Pagas en línea|You pay online
Ves el total antes de confirmar.|You see the total before confirming.
Tu cliente la sigue|Your customer follows it
Mapa en vivo, y se entrega con PIN.|Live map, and delivery closes with a PIN.
Buenaventura y Cali, todos los días|Buenaventura and Cali, every day
Salidas cada 35 minutos en carros placa blanca.|Departures every 35 minutes in licensed cars.
Tu puesto|Your seat
Tu paquete|Your package
Apartas con {}|Reserve with {}
Desde, por medidas y peso|From, by size and weight
Gana con tu moto o tu carro|Earn with your motorbike or car
de cada entrega|of every delivery
de cada pasajero|of every passenger
Trabaja con Domix|Work with Domix
Antes de empezar|Before you start
¿Necesito crear una cuenta?|Do I need an account?
Solo tu celular. Te llega un código por WhatsApp o SMS, o entras con Google.|Just your phone. You get a code by WhatsApp or SMS, or sign in with Google.
¿Cómo pago?|How do I pay?
En línea con tarjeta, Nequi, PSE, Bancolombia o DaviPlata, o con tu Saldo Domix. Los domicilios también se pueden pagar en efectivo.|Online by card, Nequi, PSE, Bancolombia or DaviPlata, or with your Domix balance. Deliveries can also be paid in cash.
¿Dónde entregan?|Where do you deliver?
En la Isla y el Continente, en Buenaventura, y en Cali. Entre las dos ciudades viajamos con placa blanca, ida y regreso.|Across Buenaventura, island and mainland, and in Cali. Between the two cities we travel in licensed cars, both ways.
¿Qué pasa si algo sale mal?|What if something goes wrong?
Abres un caso en Soporte, con fotos o notas de voz, y ves cómo avanza hasta que queda resuelto.|You open a case in Support, with photos or voice notes, and follow it until it is solved.
Tu próxima venta ya tiene quién la lleve|Your next sale already has a ride
Hablar con un asesor|Talk to an advisor
Inicio|Home
Precios|Prices
Trabaja|Work
Negocios|Business
Cuánto gano|My earnings
Tengo moto|I have a motorbike
Tengo placa blanca|I have a licensed car
Tu moto.|Your motorbike.
Tus horas.|Your hours.
Tu carro.|Your car.
Lleno a Cali.|Full to Cali.
Domicilios y mandados en Buenaventura. Te conectas cuando quieras.|Deliveries and errands in Buenaventura. Go online whenever you want.
Tomas un turno y los pasajeros compran su puesto. También llevas paquetes.|You take a slot and passengers buy their seats. You can carry packages too.
de cada servicio es tuyo|of every service is yours
de cada puesto es tuyo|of every seat is yours
Registrar mi moto|Register my motorbike
Registrar mi carro|Register my car
Haz tus cuentas|Do the math
Entregas al día|Deliveries a day
Puestos vendidos|Seats sold
Con domicilios de {}, la tarifa más baja. Las rutas largas pagan más.|With {} deliveries, the lowest fare. Longer routes pay more.
Con puestos de {}. Cerca de la salida suben de precio y ganas más.|With {} seats. Close to departure the price goes up and you earn more.
para ti|for you
entrega|delivery
puesto|seat
Todo desde tu celular|All from your phone
Te conectas|You go online
Tocas un botón y ves los pedidos cercanos.|Tap a button and see nearby orders.
Aceptas lo que te sirve|You accept what suits you
Ves cuánto ganas antes de decir que sí.|You see what you earn before saying yes.
Entregas con PIN|You deliver with a PIN
El dinero queda en tu saldo y lo retiras a tu cuenta.|The money goes to your balance and you withdraw it to your account.
Tomas un turno|You take a slot
Hay salidas cada 35 minutos, hoy y mañana.|There are departures every 35 minutes, today and tomorrow.
Escaneas el pase|You scan the pass
Cada pasajero sube con su código QR.|Every passenger boards with a QR code.
Cobras al subir|You get paid at boarding
El 70% te lo pagan en el carro. El resto te llega en 24 a 48 horas.|70% is paid in the car. The rest arrives in 24 to 48 hours.
Lo que necesitas|What you need
Moto y celular con internet|Motorbike and a phone with internet
Vehículo de placa blanca|Licensed public service vehicle
Licencia de conducción|Driving licence
Tecnomecánica|Vehicle inspection certificate
¿Tengo horario?|Do I have a schedule?
No. Te conectas y te desconectas cuando quieras.|No. Go online and offline whenever you want.
¿Cuándo me pagan?|When do I get paid?
Lo que ganas aparece en tu saldo. Pides el retiro a Nequi, DaviPlata o Bancolombia.|Your earnings appear in your balance. Withdraw to Nequi, DaviPlata or Bancolombia.
El 70% te lo paga el pasajero al subir. Domix te envía el resto entre 24 y 48 horas después.|The passenger pays 70% at boarding. Domix sends the rest 24 to 48 hours later.
¿Cuánto tarda el registro?|How long does sign-up take?
Crear la cuenta toma un minuto. Empiezas a recibir pedidos cuando aprobamos tus documentos.|Creating the account takes a minute. You start receiving orders once we approve your documents.
¿Y si no se llena?|What if it does not fill up?
Tú decides cuándo salir, y puedes completar con paquetes.|You decide when to leave, and you can fill up with packages.
¿Solo hago viajes?|Do I only do trips?
No. También puedes tomar mandados en la ciudad y paquetes entre Buenaventura y Cali.|No. You can also take city errands and packages between Buenaventura and Cali.
Empieza en un minuto|Start in a minute
Domicilios, mandados, viajes y logística entre Buenaventura y Cali.|Deliveries, errands, trips and logistics between Buenaventura and Cali.
Servicios|Services
Paquetes a Cali|Packages to Cali
Entrega masiva|Bulk delivery
Bodega y logística|Storage and logistics
Soporte|Support
Repartidor en moto|Motorbike courier
Conductor placa blanca|Licensed driver
Registrarme|Sign up
Entrar a mi panel|Open my dashboard
Términos|Terms
Privacidad|Privacy
Devoluciones|Refunds
Mis datos|My data
Todo lo legal|All legal
Escríbenos por WhatsApp|Message us on WhatsApp
Usar modo claro|Use light mode
Usar modo oscuro|Use dark mode
`;
const EXACTAS = new Map<string, string>();
const MOLDES: Array<{ re: RegExp; en: string }> = [];
for (const l of FRASES.split('\n')) {
  const i = l.indexOf('|');
  if (i < 0) continue;
  const es = l.slice(0, i);
  const en = l.slice(i + 1);
  if (es.includes('{}'))
    MOLDES.push({
      re: new RegExp(
        `^${es
          .split('{}')
          .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
          .join('(.+?)')}$`,
      ),
      en,
    });
  else EXACTAS.set(es, en);
}
export function traducir(t: string): string | null {
  const x = EXACTAS.get(t);
  if (x !== undefined) return x;
  for (const m of MOLDES) {
    const r = m.re.exec(t);
    if (r) return m.en.replace('{}', () => r[1] ?? '');
  }
  return null;
}
