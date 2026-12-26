import { BLOG_EN } from './en-blog';

/* Diccionario inglés del sitio: «español|english». `{}` captura lo que cambie. */
const FRASES = `
Tú|You
Clientes|Customers
Domix para negocios|Domix for business
Domix para empresas|Domix for companies
Elige tu camino|Choose your path
Elegir mi camino|Choose my path
Tengo una empresa|I have a company
Bodega, empaque y envíos|Storage, packing and shipping
Tengo una moto|I have a motorbike
Gana el 60% de cada entrega|Earn 60% of every delivery
Gana el 90% de cada pasajero|Earn 90% of every passenger
Qué quieres calcular|What do you want to calculate
en total|in total
Apartas con|Reserve with
Empezar con|Start with
por|per
min|min
Nosotros ponemos la tecnología|We provide the technology
Clientes, repartidores, bodega y un sistema que lo une todo. En una sola empresa, de Buenaventura.|Customers, couriers, storage and one system that ties it all together. In a single company, from Buenaventura.
Clientes que piden, repartidores que entregan, bodega que guarda y un sistema que lo une todo. En una sola empresa, de Buenaventura.|Customers who order, couriers who deliver, storage that holds and one system that ties it all together. In a single company, from Buenaventura.
Tú pones la moto y las ganas. Domix pone los clientes, la app, los pagos y el respaldo.|You bring the motorbike and the drive. Domix brings the customers, the app, the payments and the support.
Tú pones el carro y la experiencia. Domix pone los pasajeros, la app, los pagos y el respaldo.|You bring the car and the experience. Domix brings the passengers, the app, the payments and the support.
Mapa en vivo|Live map
Cada entrega y cada viaje, paso a paso.|Every delivery and trip, step by step.
Pagos en línea|Online payments
Tarjeta, Nequi, PSE, Bancolombia y DaviPlata.|Card, Nequi, PSE, Bancolombia and DaviPlata.
Avisos al instante|Instant alerts
Suena el celular apenas pasa algo.|Your phone rings as soon as something happens.
Soporte de aquí|Local support
Chat, voz y llamada con gente de Buenaventura.|Chat, voice and calls with people from Buenaventura.
Lo que dicen después de recibir|What people say after receiving
Del blog|From the blog
Ver el blog|See the blog
Empresas|Companies
Repartidores|Couriers
Conductores|Drivers
Tema|Topic
Todo|All
Menú|Menu
Tu bodega.|Your warehouse.
Sin arriendo.|No rent.
Guardamos, empacamos y entregamos lo que vendes en Buenaventura y Cali.|We store, pack and deliver what you sell in Buenaventura and Cali.
Crear mi cuenta|Create my account
¿Qué vende tu empresa?|What does your company sell?
Tu nicho|Your niche
Moda|Fashion
moda|fashion
Salud y belleza|Health and beauty
salud y belleza|health and beauty
Alimentos|Food
alimentos|food
Importación|Imports
importación|imports
Tecnología y repuestos|Tech and parts
tecnología y repuestos|tech and parts
Tallas y colores, sin enredos|Sizes and colours, no mess
Cada referencia con sus unidades|Every reference with its units
Bolsa sellada, liviana y barata|Sealed bag, light and cheap
Cambios por el mismo repartidor|Exchanges with the same courier
Llega completo y a tiempo|Arrives complete and on time
Aviso cuando algo se está acabando|Alert when something is running out
Caja frágil con doble protección|Fragile box with double protection
Entrega con PIN en la mano correcta|PIN delivery to the right hands
Del mercado a la mesa|From the market to the table
Domicilios en Buenaventura|Deliveries in Buenaventura
Rutas de hasta 60 entregas|Routes of up to 60 deliveries
Tu cliente ve por dónde va|Your customer sees where it is
Del puerto a tu cliente|From the port to your customer
Cajas numeradas con código de barras|Numbered boxes with barcodes
Conteo al recibir en bodega|Counted on arrival at the warehouse
Salidas diarias a Cali|Daily departures to Cali
Cada pieza, con su referencia|Every part with its reference
Busca por nombre o SKU|Search by name or SKU
Medidas y peso de cada producto|Size and weight of every product
Factura guardada en cada envío|Invoice stored with every shipment
De tu mano a la de tu cliente|From your hands to your customer's
Empacas|You pack
Dices qué vas a enviar y el sistema arma las cajas por ti: cuántas, de qué tamaño y qué va en cada una.|Say what you are sending and the system plans the boxes for you: how many, what size and what goes in each.
Etiquetas|You label
Imprimes una etiqueta por caja, con su código QR y de barras. La pegas y listo.|Print one label per box, with its QR and barcode. Stick it on and you are done.
Recibimos|We receive
Contamos cada unidad en la bodega. Si algo no cuadra, lo ves de inmediato.|We count every unit at the warehouse. If something is off, you see it right away.
Despachamos|We ship
Vendes, tocas «Crear envío» y nosotros empacamos y entregamos.|You sell, tap "Create shipment" and we pack and deliver.
Todo tu negocio en una pantalla|Your whole business on one screen
Inventario al día|Live inventory
Baja solo con cada venta y te avisa antes de agotarse.|It goes down with every sale and warns you before running out.
Cada envío, con su estado|Every shipment, with its status
Por empacar, empacado, en camino y entregado.|To pack, packed, on the way and delivered.
Tu gasto del mes, claro|Your monthly cost, clear
Lo ves todos los días, no solo al final.|You see it every day, not just at the end.
Conecta el software que ya usas|Connect the software you already use
Tu tienda en línea, tu inventario o tu programa de facturación electrónica crean los envíos por ti.|Your online store, inventory or e-invoicing software creates the shipments for you.
Una llave por programa, y la borras cuando quieras|One key per program, delete it whenever you want
El número y el CUFE de la DIAN, guardados en cada envío|The DIAN invoice number and CUFE, stored with every shipment
El mismo inventario en tu tienda y en la bodega|The same inventory in your store and in the warehouse
Pagas lo que usas|Pay for what you use
Sin arriendo, sin contratos y sin mínimos.|No rent, no contracts, no minimums.
Envíos al mes|Shipments a month
Estimado, sin convenio|Estimate, without an agreement
¿Hay un mínimo?|Is there a minimum?
No. Puedes empezar con una sola caja y despachar desde una venta.|No. Start with a single box and ship from one sale.
¿Cuánto cuesta?|How much does it cost?
Guardar cuesta desde $1.000 por unidad al mes, y cada envío desde $6.000. Si envías mucho, acordamos una tarifa.|Storage starts at $1,000 per unit a month and each shipment at $6,000. If you ship a lot, we agree on a rate.
¿Domix hace mi factura electrónica?|Does Domix issue my e-invoice?
No. Tú facturas ante la DIAN con el programa que ya usas. Domix guarda el número y el CUFE en cada envío, y tu programa puede enviarlos solo.|No. You invoice with the software you already use. Domix stores the number and CUFE with every shipment, and your software can send them on its own.
¿Puedo conectar mi tienda en línea?|Can I connect my online store?
Sí, con nuestra API. Creas una llave en tu panel y quien maneja tu tienda la conecta. Hay ejemplos listos para copiar.|Yes, with our API. Create a key in your dashboard and whoever runs your store connects it. There are examples ready to copy.
¿Dónde están las bodegas?|Where are the warehouses?
En Buenaventura y en Cali. Escoges a cuál llegan tus cajas, y podemos recogerlas.|In Buenaventura and Cali. Choose where your boxes go, and we can pick them up.
También puedes trabajar con nosotros|You can also work with us
Tú vende. Del resto nos encargamos|You sell. We handle the rest
Con qué trabajas|What you work with
¿Buscabas otra cosa?|Looking for something else?
Ideas para vender y enviar mejor|Ideas to sell and ship better
Para rendir más en la moto|Get more out of your motorbike
Para la vía entre Buenaventura y Cali|For the road between Buenaventura and Cali
Vender, repartir y viajar mejor|Sell, deliver and travel better
Cómo empacar para que nada llegue roto|How to pack so nothing arrives broken
La caja correcta, el relleno justo y la prueba de los cinco segundos.|The right box, enough padding and the five-second test.
Factura electrónica y envío, en un solo lugar|E-invoice and shipment in one place
Qué es el CUFE y por qué conviene que viaje con cada pedido.|What the CUFE is and why it should travel with every order.
Cuánto inventario tener sin congelar tu plata|How much stock to keep without freezing your cash
Una cuenta sencilla para saber cuándo pedir más.|A simple sum to know when to reorder.
Cinco revisiones que te ahorran el taller|Five checks that save you a workshop visit
Dos minutos cada mañana, antes de conectarte.|Two minutes every morning, before going online.
A qué horas conviene conectarse|The best hours to go online
Cómo encontrar tus mejores horas y gastar menos gasolina.|How to find your best hours and burn less fuel.
Cómo lograr cinco estrellas en cada entrega|How to get five stars on every delivery
Pequeños detalles que la gente sí recuerda.|Small details people remember.
Cómo salir a Cali con el carro lleno|How to leave for Cali with a full car
Elige bien el turno y completa con paquetes.|Pick the right slot and fill up with packages.
Lista de salida para la vía a Cali|Pre-trip checklist for the road to Cali
Lo que revisa un conductor que viaja todos los días.|What a daily driver checks.
Pasajeros que vuelven a viajar contigo|Passengers who travel with you again
El servicio empieza antes de abrir la puerta.|Service starts before the door opens.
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
for (const l of (FRASES + BLOG_EN).split('\n')) {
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
