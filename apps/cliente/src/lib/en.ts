import { LEGAL_EN } from './en-legal';

/* Diccionario inglés. Una línea por frase: «español|english». `{}` captura lo que cambie. */
const FRASES = `
Al tocar y al llegar un aviso|On tap and when an alert arrives
Apruebas en la app|Approve in the app
Ayer|Yesterday
Ayuda|Help
Botón o código QR|Button or QR code
Cabe en la mano|Fits in your hand
Cambiar servicio|Change service
Con qué puedes pagar|Ways to pay
Con tu celular|With your phone
Crédito o débito|Credit or debit
Desde cualquier banco|From any bank
Déjalo en portería|Leave it at the front desk
En moto o placa blanca|By motorbike or licensed car
En proceso|In progress
Te respondimos|We replied
Resuelto|Solved
Enviado|Sent
Leído|Read
Escuchar|Play
Pausar|Pause
Enviar foto o documento|Send a photo or document
Grabar nota de voz|Record a voice note
Enviar la nota de voz|Send the voice note
Borrar la nota|Delete the note
Escribe un mensaje|Write a message
Escribe, graba una nota de voz o envía una foto.|Write, record a voice note or send a photo.
Este chat ya se cerró. Si necesitas algo, entra a Soporte.|This chat is closed. If you need anything, open Support.
No tienes acceso a este chat o ya no existe.|You do not have access to this chat or it no longer exists.
Escríbenos y sigue tu caso|Write to us and follow your case
Legal y mis datos|Legal and my data
Términos, permisos y tus datos|Terms, permissions and your data
Mi actividad|My activity
Mi cumpleaños|My birthday
Recibe un beneficio ese día|Get a perk that day
Sigue uno o repítelo|Track one or repeat it
Tus viajes a Cali|Your trips to Cali
Novedades de tus pedidos|News about your orders
Te contamos cómo va tu pedido|We tell you how your order is going
Medios de pago|Payment methods
Pagas por una pasarela segura|You pay through a secure gateway
Preferencias|Preferences
Recarga|Top-up
¿Cuánto recargas?|How much do you want to add?
Valor|Amount
Valores rápidos|Quick amounts
No pudimos abrir el pago. Intenta en unos minutos.|We could not open the payment. Try again in a few minutes.
Soporte|Support
¿En qué te ayudamos?|How can we help?
Escribir a soporte|Write to support
Texto, foto o nota de voz|Text, photo or voice note
Tus casos|Your cases
¿Sobre qué es?|What is it about?
Un pedido|An order
Un viaje a Cali|A trip to Cali
Un pago|A payment
La app falla|The app fails
Otra cosa|Something else
Cuéntanos qué pasó.|Tell us what happened.
Tu mensaje|Your message
Código del pedido o tiquete (opcional)|Order or ticket code (optional)
Agregar foto o documento|Add a photo or document
¿Cómo te respondemos?|How do we reply to you?
Escribe tu nombre y tu celular.|Write your name and phone.
¿Dónde vienes?|Where are you?
Ya bajo|Coming down
Ver foto|View photo
Tarjeta, billetera o banco|Card, wallet or bank
¿Quién pide?|Who is ordering?
Te escribimos solo por este pedido.|We only write to you about this order.
¿Cómo pagas?|How do you pay?
Confirma tu celular|Confirm your phone
Yo|Me
Otra persona|Someone else
Su nombre|Their name
Casa azul, segundo piso|Blue house, second floor
Valor aproximado, va aparte|Rough amount, charged separately
Pedir ahora|Order now
Ese código no es correcto o ya venció.|That code is wrong or has expired.
Tu PIN llegó por WhatsApp|Your PIN arrived on WhatsApp
Confirma tu celular para verlo también aquí|Confirm your phone to see it here too
Pedido {}|Order {}
Inicio|Home
Actividad|Activity
Confirma tu|Confirm your
pedido|order
Pago en línea|Pay online
Le pagas al domiciliario al recibir|Pay the courier on delivery
Pagas al recibir|Pay on delivery
Recargar mi saldo|Top up my balance
Dónde entregamos|Where we deliver
Cambiar la dirección|Change address
Editar el paquete|Edit package
Tiempo estimado|Estimated time
Quién pide|Who is ordering
Le sumas|You add
¿Vemos cómo usas la página, para mejorarla?|Can we see how you use the page, to improve it?
No|No
Sí|Yes
Enviar un sobre|Send an envelope
Papeles que llegan a la mano|Papers, hand to hand
Sobres, contratos y firmas en Buenaventura y Cali.|Envelopes, contracts and signatures in Buenaventura and Cali.
Sabes quién lo recibió|You know who received it
Sigues el recorrido en vivo y la entrega se cierra con PIN.|Follow it live; delivery closes with a PIN.
Acepto los|I accept the
términos|terms
Autorizo el|I authorize the
tratamiento de mis datos|use of my data
(Ley 1581 de 2012)|(Law 1581 of 2012)
Quiero recibir promociones (opcional)|Send me promotions (optional)
Tus autorizaciones|Your permissions
¿Qué necesitas?|What do you need?
¿Qué recogemos?|What do we pick up?
¿Qué documento llevamos?|Which document do we carry?
¿Qué va en el paquete?|What is in the package?
Ej. Compra 2 libras de arroz, 1 aceite y 6 huevos en la tienda|E.g. Buy 2 lb of rice, 1 oil and 6 eggs at the store
Ej. 2 almuerzos a nombre de Laura, ya están pagos|E.g. 2 lunches under Laura, already paid
Ej. Un sobre con un contrato, que lo firmen y lo devuelvan|E.g. An envelope with a contract to sign and return
Ej. Una caja con zapatos, no es frágil|E.g. A box of shoes, not fragile
Hacer mercado|Groceries
Ir a la farmacia|Pharmacy run
Pagar una factura|Pay a bill
Hacer una fila|Stand in line
Un almuerzo|A lunch
Un mercado|Groceries
Unas medicinas|Medicine
Un regalo|A gift
Un sobre|An envelope
Un contrato para firmar|A contract to sign
Unas llaves|Some keys
Una factura|An invoice
Zapatos|Shoes
Un electrodoméstico|An appliance
Algo frágil|Something fragile
¿Hay que comprar algo?|Anything to buy?
Valor aproximado. Va aparte del servicio.|Rough amount. Not included in the service.
Valor aproximado de la compra|Rough purchase amount
¿Dónde es la vuelta?|Where is the errand?
Vamos a|We go to
Y te lo llevamos a|And bring it to
Cuéntanos qué necesitas: el repartidor lo verá en su app.|Tell us what you need: the courier will see it.
Pase de abordar|Boarding pass
Tu pase|Your pass
Llega a las|Be there by
Punto de encuentro|Meeting point
Buscando conductor|Finding a driver
Ya hay carro, falta tu abono|Car found, deposit due
Vencido|Expired
Valor del puesto|Seat price
Tu puesto está pedido|Your seat is requested
Te escribimos por WhatsApp apenas un conductor tome el turno. Hoy no pagas nada.|We will text you on WhatsApp as soon as a driver takes this trip. You pay nothing today.
Ya hay carro para tu viaje|There is a car for your trip
Paga el abono y tu pase queda confirmado.|Pay the deposit to confirm your pass.
Ese puesto se ocupó. Elige otro en el mismo carro.|That seat was taken. Pick another in the same car.
Ese turno ya pasó|That trip has passed
Este pase se canceló|This pass was cancelled
Elige otra salida cuando quieras.|Pick another trip any time.
Cancelar solicitud|Cancel request
Elegir otro puesto|Pick another seat
Cuenta|Account
Pedir|Order
Principal|Main
En curso|In progress
Hoy|Today
Mañana|Tomorrow
Empezar|Get started
Usar modo claro|Use light mode
Usar modo oscuro|Use dark mode
Pídelo desde donde estés|Order from anywhere
Comida, mercado, farmacia o un favor. Domix te lo lleva.|Food, groceries, pharmacy or an errand. Domix brings it to you.
Míralo llegar en vivo|Watch it arrive live
Sigues la moto en el mapa y entregamos solo con tu PIN.|Follow the rider on the map. We only hand over with your PIN.
A Cali cada 35 minutos|To Cali every 35 minutes
Escoge tu puesto y aparta con el 30%. El resto, al subir.|Pick your seat and book with 30%. Pay the rest on board.
Tu negocio también crece|Your business grows too
Guardamos, empacamos y repartimos tus ventas.|We store, pack and deliver what you sell.
Paga como quieras|Pay your way
Tarjeta, Nequi, PSE, efectivo o tu saldo Domix.|Card, Nequi, PSE, cash or your Domix balance.
Pedir mi domicilio|Order a delivery
Desde {}|From {}
Desde|From
Tú pides. Domix llega.|You order. Domix delivers.
A cualquier barrio de Buenaventura y Cali.|To any neighbourhood in Buenaventura and Cali.
Precio antes de confirmar|Price before you confirm
Míralo venir en vivo|See it coming live
Pon las dos direcciones y sigue la moto calle por calle.|Enter both addresses and follow the rider street by street.
Solo tú tienes el PIN|Only you have the PIN
Díctalo con tu pedido en la mano. Sin PIN no se entrega.|Share it with your order in hand. No PIN, no handover.
Pedir un mandado|Request an errand
Nosotros hacemos la vuelta|We run the errand
El mercado, la farmacia, un pago o la fila. Tú sigue en lo tuyo.|Groceries, pharmacy, a payment or the queue. You carry on with your day.
15 minutos incluidos|15 minutes included
Cuéntanos qué necesitas|Tell us what you need
Escribe la lista o la diligencia. Si la fila se alarga, pagas $250 por minuto extra.|Write the list or the task. If the queue runs long, it is $250 per extra minute.
Directo a tu puerta|Straight to your door
Sigues el recorrido en vivo y cierras la entrega con tu PIN.|Follow the route live and close the delivery with your PIN.
Elegir mi puesto|Choose my seat
Un carro cada 35 minutos|A car every 35 minutes
Escoge tu asiento|Pick your seat
Toca el que más te guste. Se enciende y es tuyo.|Tap the one you like. It lights up and it is yours.
Mochila, maleta o mascota|Backpack, suitcase or pet
Tu equipaje también va|Your luggage comes too
Dinos qué llevas y el conductor te guarda el espacio.|Tell us what you carry and the driver saves you the space.
Aparta con el 30%|Book with 30%
Sube con tu PIN|Board with your PIN
El conductor lo pide, pagas el resto y viajas monitoreado.|The driver asks for it, you pay the rest and travel monitored.
Enviar una caja|Send a box
Un pedacito de casa, hasta Cali|A piece of home, all the way to Cali
Enviamos tu caja a Cali y también la traemos a Buenaventura.|We send your box to Cali and bring boxes back to Buenaventura.
Mide, pesa y listo|Measure, weigh, done
Con el tamaño y el peso ves el valor de tu envío al instante.|Size and weight give you the price instantly.
Viaja con código de entrega|Travels with a delivery code
Quien recibe dicta el código. Sin código no se entrega.|The recipient gives the code. No code, no handover.
Armar mi ruta|Build my route
$4.000 por punto|$4.000 per stop
Vendiste. Ahora a repartir.|You sold. Now deliver.
Para tiendas y marcas con varios clientes el mismo día.|For shops and brands with several customers on the same day.
Una sola vuelta para todos|One trip for everyone
Carga tus direcciones y armamos la ruta más corta.|Add your addresses and we plan the shortest route.
Cada entrega, registrada|Every delivery, on record
Sabes qué llegó, a quién y a qué hora.|You know what arrived, to whom and when.
Ver los servicios|See services
Del puerto al Pacífico y al país|From the port to the whole country
Bodega, distribución, encomiendas y viajes en un solo lugar.|Storage, distribution, parcels and trips in one place.
$1.000 por unidad al mes|$1.000 per unit a month
Tu bodega sin pagar arriendo|Your warehouse, no rent
Guardamos tu inventario en Buenaventura o Cali, con acta y foto.|We store your stock in Buenaventura or Cali, with a record and photo.
Despacho desde $6.000|Dispatch from $6.000
Tú vendes, nosotros despachamos|You sell, we ship
Desde una sola unidad, hasta la puerta de tu cliente.|From a single unit to your customer's door.
Tiquete {}|Ticket {}
Fecha|Date
Sale|Departs
Puesto|Seat
Pasajero|Passenger
Conductor|Driver
Por asignar|Pending
Placa|Plate
Código QR {}|QR code {}
Tu PIN para subir|Your boarding PIN
Tu PIN|Your PIN
Aparece al pagar el abono|Shown once you pay the deposit
Pagaste al subir|Paid on board
Pagas al subir|You pay on board
Avisarme de mi viaje|Notify me about my trip
Continuar|Continue
Confirmar, pago al recibir|Confirm, pay on delivery
Pagar {}|Pay {}
Domicilios|Delivery
Mandados|Errands
Viajes a Cali|Trips to Cali
Distribución|Distribution
Servicios principales|Main services
Precio|Price
{} sale en|{} leaves in
sale en|leaves in
Buscando salidas|Looking for departures
Sin conexión. Reintentamos en unos segundos.|No connection. Retrying in a few seconds.
Placa blanca|Licensed car
Placa blanca · {}|Licensed car · {}
Lleno|Full
Último puesto|Last seat
{} puestos|{} seats
Elegir|Choose
Esperando carro|Waiting for a car
Avísame|Notify me
Por hoy ya salieron todos. Mira las salidas de mañana.|All cars have left today. Check tomorrow's departures.
Ver todas las horas|See all times
Domicilio|Delivery
Mandado|Errand
Encomienda|Parcel
Mensajería|Courier
Viaje a Cali|Trip to Cali
Envío|Shipment
Falta el pago|Payment pending
Por verificar|To verify
Buscando domiciliario|Finding a courier
Va a recoger|Heading to pick up
Recogido|Picked up
En camino|On the way
Entregado|Delivered
Cancelado|Cancelled
No pudimos guardar. Intenta de nuevo.|We could not save. Try again.
Primero verifica tu celular en «Iniciar sesión».|First verify your phone under “Sign in”.
Revisa el documento y la fecha.|Check the ID and the date.
Todavía no tienes esos puntos.|You do not have those points yet.
Puedes canjear desde 50 puntos.|You can redeem from 50 points.
No pudimos canjear. Intenta de nuevo.|We could not redeem. Try again.
Faltan las direcciones del pedido.|The order is missing addresses.
Escribe tu nombre para el pedido.|Enter your name for the order.
Para pedir necesitamos un celular colombiano (+57). Otros indicativos sirven para quien recibe.|Ordering needs a Colombian phone (+57). Other codes work for the recipient.
Escribe tu celular de 10 dígitos (empieza en 3).|Enter your 10-digit mobile (starts with 3).
Tu saldo no alcanza. Paga en línea.|Your balance is not enough. Pay online.
Paquete|Package
No pudimos crear el pedido. Intenta de nuevo.|We could not create the order. Try again.
Efectivo|Cash
Pasarela de pagos|Online payment
Falta el pago y no pudimos abrirlo. Intenta desde tu pedido.|Payment is pending and we could not open it. Try from your order.
No pudimos enviar el código. Intenta de nuevo en un momento.|We could not send the code. Try again in a moment.
Listo, tu historial quedó con este número.|Done, your history is linked to this number.
Verifica tu cuenta|Verify your account
Confirma el +57|Confirm +57
para guardar este pedido en tu historial. Si tu pedido dice «Por verificar», sale apenas lo confirmes (tienes 30 minutos).|to save this order in your history. If it says “To verify”, it goes out as soon as you confirm (you have 30 minutes).
Enviando…|Sending…
Recibir código en mi celular|Get a code on my phone
No pudimos abrir Google. Usa el código por WhatsApp.|We could not open Google. Use the WhatsApp code.
Continuar con Google|Continue with Google
Volver|Back
Volver al inicio|Back to home
Volver al paso anterior|Previous step
Volver al mapa|Back to the map
Volver a las direcciones|Back to addresses
Volver a entrar|Sign in again
Secciones|Sections
Logística|Logistics
Mi cuenta|My account
Revisa el número. Si no es de Colombia, elige tu país.|Check the number. If it is not Colombian, choose your country.
No pudimos enviar el código. Revisa el número e intenta de nuevo.|We could not send the code. Check the number and try again.
No pudimos abrir Google. Usa tu PIN por WhatsApp.|We could not open Google. Use your WhatsApp PIN.
Tu pedido, siempre a la vista|Your order, always in sight
Tu código de acceso ya salió|Your access code is on its way
Entra a Domix|Sign in to Domix
Con Google o con tu PIN por WhatsApp.|With Google or your WhatsApp PIN.
Te enviamos un PIN por WhatsApp.|We send you a PIN on WhatsApp.
o con tu celular (WhatsApp)|or with your phone (WhatsApp)
Celular|Phone
Recibir PIN por WhatsApp|Get PIN on WhatsApp
Última opción: recibir por SMS|Last option: get it by SMS
Avisos|Notifications
Rastrea con un código|Track with a code
Código del pedido o tiquete|Order or ticket code
Rastrear|Track
Cargando|Loading
Falta el abono|Deposit pending
En viaje|Travelling
Sale en {}|Leaves in {}
Es hora|Time to go
Al subir|On board
Llega en {} min|Arrives in {} min
Llega en {}|Arrives in {}
Llega en|Arrives in
Paso {} de 5|Step {} of 5
De|From
A|To
a|to
de|from
de 2|of 2
Anteriores|Past
en total|in total
{} en total|{} in total
Nada en camino|Nothing on the way
Pide algo y lo sigues aquí, en vivo.|Order something and follow it here, live.
Entra con tu celular para ver tu historial.|Sign in with your phone to see your history.
Entrar|Sign in
Viaje a {}, puesto {}|Trip to {}, seat {}
Sale {} a las {}|Leaves {} at {}
Entraron {}|{} came in
Usaste {}|You used {}
Listo. Te avisaremos en este celular.|Done. We will notify you on this phone.
Avisos activados|Notifications on
Entérate al instante|Know instantly
Te contamos cada cambio, aunque la app esté cerrada.|We tell you every change, even with the app closed.
Este navegador los tiene bloqueados. Actívalos en los permisos del sitio.|This browser is blocking them. Allow them in site permissions.
Cuando asignen tu envío, vaya en camino y llegue.|When your order is assigned, on its way and delivered.
Activar|Turn on
Cargando tus avisos…|Loading notifications…
Todo tranquilo. Aquí verás tus envíos y los movimientos de tu saldo.|All quiet. Your shipments and balance movements show up here.
Verifica tu celular|Verify your phone
para ver aquí tus envíos y tu saldo.|to see your shipments and balance here.
Tu domiciliario va en camino|Your courier is on the way
Llega en 12 min a tu puerta|At your door in 12 min
En vivo|Live
Tú lo necesitas,|You need it,
nosotros lo llevamos|we bring it
Domicilios, mandados, viajes y envíos en Buenaventura y Cali. Todo desde un mismo lugar.|Delivery, errands, trips and shipping in Buenaventura and Cali. All in one place.
Mirar primero|Look around first
Sobre|Envelope
Mediana|Medium
Grande|Large
Escribe quién envía y quién recibe.|Enter sender and recipient.
Revisa los dos celulares.|Check both phone numbers.
Escribe las dos direcciones completas.|Enter both full addresses.
Describe qué envías.|Describe what you are sending.
No pudimos registrar tu envío. Intenta de nuevo.|We could not register your shipment. Try again.
Envío registrado|Shipment registered
Guía|Waybill
Código de entrega. Compártelo solo con quien recibe.|Delivery code. Share it only with the recipient.
Pagas|You pay
al entregar el paquete. Te escribimos por WhatsApp para recogerlo.|when you hand over the package. We will text you on WhatsApp to collect it.
Listo|Done
Paquete a|Package to
Caja a escala según las medidas|Box drawn to scale
Tamaños frecuentes|Common sizes
Largo|Length
Alto|Height
Ancho|Width
Peso|Weight
Largo (cm)|Length (cm)
Alto (cm)|Height (cm)
Ancho (cm)|Width (cm)
Peso (kg)|Weight (kg)
¿Cuánto vale? (COP)|What is it worth? (COP)
Cambiar sentido|Swap direction
Quién envía|Sender
Nombre y apellido|Full name
Celular de quien envía|Sender's phone
Recogemos en|Pick up at
Dirección y barrio|Address and neighbourhood
Quién recibe|Recipient
Celular de quien recibe|Recipient's phone
Entregamos en|Deliver to
¿Qué envías?|What are you sending?
Ropa, documentos, repuestos…|Clothes, documents, parts…
Resumen|Summary
Salida a|Trip to
Salida a {}|Trip to {}
Espacio que ocupa|Space it takes
Seguro|Insurance
Total|Total
Pagas al entregar el paquete.|You pay when you hand over the package.
Seguir|Next
Registrando…|Registering…
Registrar envío|Register shipment
Confirmando tu pago|Confirming your payment
No cierres esta pantalla.|Do not close this screen.
¡Puesto confirmado!|Seat confirmed!
Te enviamos el tiquete por WhatsApp.|We sent your ticket on WhatsApp.
Tu abono quedó en tu Saldo Domix|Your deposit is in your Domix balance
El puesto se ocupó antes de que entrara el pago. Elige otro y usa tu saldo.|The seat was taken before your payment came in. Pick another and use your balance.
El pago no pasó|Payment declined
Tu banco no lo aprobó. Puedes intentarlo con otro medio.|Your bank declined it. You can try another method.
Tu pago sigue en validación|Your payment is still being checked
Cuando tu banco lo apruebe, el puesto se confirma solo.|Once your bank approves it, the seat is confirmed automatically.
Apartado|Held
Confirmado|Confirmed
A bordo|On board
En ruta|En route
Llegaste|Arrived
No pudimos abrir el pago. Intenta de nuevo.|We could not open the payment. Try again.
No encontramos ese ticket. Revisa el código y el celular.|We could not find that ticket. Check the code and phone.
Datos del ticket copiados.|Ticket details copied.
Reserva {}|Booking {}
¿Cancelar reserva de puesto?|Cancel this seat booking?
Se libera tu puesto. Escríbenos por WhatsApp para acordar qué pasa con tu abono de {}.|Your seat is released. Message us on WhatsApp to agree what happens with your {} deposit.
Se libera tu puesto. Solo puedes cancelar mientras la salida no haya partido.|Your seat is released. You can only cancel before departure.
Sí, cancelar reserva|Yes, cancel booking
No se pudo cancelar la reserva.|The booking could not be cancelled.
Reserva cancelada.|Booking cancelled.
Tu tiquete|Your ticket
Mis tiquetes|My tickets
Compartir|Share
Búscalo con tu código y el celular con el que lo compraste.|Find it with your code and the phone you used to buy it.
Código del tiquete|Ticket code
Tu celular|Your phone
Buscando…|Searching…
Ver mi tiquete|See my ticket
Ver salidas|See departures
Falta tu abono|Your deposit is pending
Guardamos el puesto|We are holding seat
durante 30 minutos.|for 30 minutes.
Estado de tu viaje: {}|Trip status: {}
Llega 15 minutos antes. Al subir, dicta tu PIN y paga el saldo al conductor.|Arrive 15 minutes early. On boarding, give your PIN and pay the driver the balance.
Escribir al conductor|Message the driver
Cancelar reserva|Cancel booking
Abriendo…|Opening…
Pagar abono|Pay deposit
Abono del 30%|30% deposit
Cómo llegar|Directions
Terminal de Transportes|Bus terminal
Escribe tu nombre.|Enter your name.
Revisa tu celular.|Check your phone number.
Revisa tu correo.|Check your email.
No pudimos guardar tu aviso. Intenta de nuevo.|We could not save your alert. Try again.
No pudimos apartar el puesto.|We could not hold the seat.
Tu puesto está apartado 30 minutos. Paga desde tu tiquete.|Your seat is held for 30 minutes. Pay from your ticket.
Toca un puesto libre.|Tap a free seat.
Un momento…|One moment…
Ver otras salidas|See other departures
Paso {} de {}: {}|Step {} of {}: {}
Listo, te avisamos|Done, we will let you know
Apenas un conductor tome un turno de|As soon as a driver takes a slot from
te escribimos al WhatsApp|we will text your WhatsApp
¿A dónde te avisamos?|Where should we notify you?
Invertir sentido|Swap direction
Día|Day
Ese carro ya salió|That car has left
Cada 35 minutos hay otro turno. Elige el que te sirva.|There is another slot every 35 minutes. Pick the one that suits you.
Solo yo|Just me
Bolso o nada|A small bag or nothing
Ida y vuelta|There and back
Una mochila|One backpack
Fin de semana|Weekend
Mochila y maleta de mano|Backpack and cabin bag
Varios días|Several days
Mochila y maleta grande|Backpack and large suitcase
Ejemplos de equipaje|Luggage examples
¿Algo más?|Anything else?
Portátil, ropa|Laptop, clothes
La del avión|Cabin size
Para varios días|For several days
Mercado, regalos|Groceries, gifts
Abierto|Open
Pide tu puesto|Request your seat
Pedir mi puesto|Request my seat
Hoy no pagas nada|Nothing to pay today
Al confirmarse|Once confirmed
Pediste el puesto {}|You requested seat {}
Elige tu silla. Pagas cuando un conductor tome el turno|Pick your seat. You pay once a driver takes the trip
Cada 35 minutos sale otro. Elige el que te sirva.|Another one leaves every 35 minutes. Pick the one that suits you.
Ver el código QR en grande|Enlarge QR code
Muéstralo al conductor|Show it to the driver
Tu tiquete, con QR y PIN|Your ticket, with QR and PIN
Apartas con el 30%. Al subir muestras el QR y pagas el resto.|Book with 30%. Show the QR when you board and pay the rest.
Desde|From
Hacia|To
Admite 1|Admit 1
Muestra el QR o dicta el PIN al subir|Show the QR or say the PIN when boarding
Tu PIN aparece al pagar el abono|Your PIN appears after you pay the deposit
Guardar|Save
Llegaste|You arrived
Toca tu puesto|Tap your seat
Elegir puesto|Choose seat
Libre|Free
Libres|Free seats
Ocupado|Taken
{} de {}|{} of {}
Sale en|Leaves in
Carro|Car
Ver mañana|See tomorrow
Peso total|Total weight
Peso total en kilos|Total weight in kilos
Menos peso|Less weight
Más peso|More weight
Si viajas sin equipaje, continúa.|Travelling light? Just continue.
Sin equipaje|No luggage
Te avisamos cuando un conductor lo tome|We'll let you know when a driver takes it
Enviar solo un paquete|Just send a parcel
Salir de la reserva|Leave booking
Hora de salida|Departure time
Sin carro todavía|No car yet
Equipaje|Luggage
{}, adelante|{}, front
{}, atrás|{}, back
Ir a {}|Go to {}
Datos|Details
Pago|Payment
Elige tu puesto|Choose your seat
Adelante, junto al conductor|Front, next to the driver
Atrás|Back
{} libres|{} free
¿Quién viaja?|Who is travelling?
¿Qué llevas?|What are you bringing?
Mochila|Backpack
Maleta de mano|Cabin bag
Maleta grande|Large suitcase
Caja|Box
Mascota|Pet
Nota para el conductor|Note for the driver
Nota para el conductor (opcional)|Note for the driver (optional)
Aparta tu puesto|Book your seat
Ahora, el 30%|Now, 30%
Al subir, en efectivo o Nequi|On board, cash or Nequi
Tarjeta, PSE, Nequi o Bancolombia|Card, PSE, Nequi or Bancolombia
Gratis|Free
Sin compromiso|No commitment
{} · Puesto {}|{} · Seat {}
Por puesto|Per seat
Enviar paquete|Send a package
Celular con WhatsApp|WhatsApp phone
Correo para tu tiquete|Email for your ticket
opcional|optional
tucorreo@gmail.com|you@gmail.com
Ya voy bajando|On my way down
Estoy en la puerta|I am at the door
Llámame, por favor|Please call me
El chat se cerró porque el pedido terminó.|The chat closed because the order ended.
Vas muy rápido, espera unos segundos.|Too fast, wait a few seconds.
No pudimos validar tu pedido. Verifica tu celular.|We could not validate your order. Verify your phone.
No se pudo enviar el mensaje.|The message could not be sent.
Llamada directa|Direct call
Llamar a {}|Call {}
Escribir a {}|Message {}
tu domiciliario|your courier
Domiciliario|Courier
Chat del pedido|Order chat
Llamar|Call
No pudimos abrir el chat de este pedido. Verifica tu celular o revisa el código.|We could not open this chat. Verify your phone or check the code.
Aquí hablas con|You are chatting with
Escríbele a {}|Write to {}
Enviar mensaje|Send message
Puntos Domix|Domix points
Canjear puntos a tu Wallet|Turn points into balance
Te faltan {} puntos|You need {} more points
Ganas 1 punto por cada {} consumidos. Cada punto vale {} en Saldo Domix y vence a los {} días.|You earn 1 point for every {} spent. Each point is worth {} in Domix balance and expires after {} days.
Puntos disponibles|Available points
Equivalente en Saldo Domix|Worth in Domix balance
Mínimo para redimir|Minimum to redeem
Vigencia de puntos|Points last
{} días|{} days
Abonar {} a mi Wallet|Add {} to my balance
Seguir acumulando|Keep earning
{} ya están en tu Saldo Domix.|{} are now in your Domix balance.
Beneficios y cumpleaños|Benefits and birthday
Completa tus datos opcionales|Add your optional details
Compártenos tu documento y fecha de cumpleaños para sorpresas, facturación y beneficios en Puntos Domix.|Share your ID and birthday for surprises, invoices and Domix point benefits.
Número de documento / cédula|ID number
Fecha de cumpleaños|Birthday
Guardar datos|Save
Guardamos tus datos.|Saved.
Recarga instantánea segura|Secure instant top-up
Recargar saldo Domix|Top up Domix balance
Úsalo con un toque en domicilios, mandados o reservas a Cali.|Use it in one tap for deliveries, errands or trips to Cali.
Saldo actual|Current balance
Monto a recargar (COP)|Amount to top up (COP)
Medio de pago|Payment method
Pasarela segura · Nequi, PSE o Bancolombia|Secure payment · Nequi, PSE or Bancolombia
Tarjeta|Card
Tarjeta débito o crédito|Debit or credit card
Ir a pasarela de pagos|Go to payment
Verifica tu celular para recargar.|Verify your phone to top up.
No pudimos abrir la pasarela de pagos. Intenta en unos minutos.|We could not open the payment page. Try in a few minutes.
Abriendo pasarela de pagos por {}…|Opening payment for {}…
Sin ingresar|Not signed in
Avisos activados en este dispositivo.|Notifications on for this device.
Tu cuenta|Your account
Saldo Domix|Domix balance
Ocultar saldo|Hide balance
Mostrar saldo|Show balance
Recargar|Top up
Usar|Use
de regalo|as a gift
{} de regalo|{} as a gift
Gracias|Thanks
{} puntos|{} points
puntos|points
Valen {}|Worth {}
Te faltan {} para canjear|{} to go before redeeming
Canjear|Redeem
Ver|View
Mis pedidos|My orders
Cédula y cumpleaños|ID and birthday
Activar avisos|Turn on notifications
Sonidos|Sounds
Ayuda por WhatsApp|Help on WhatsApp
Trabaja con Domix|Work with Domix
Cerrar sesión|Sign out
Iniciar sesión|Sign in
Toca las estrellas|Tap the stars
Cuéntanos qué pasó|Tell us what happened
Podemos mejorar|We can do better
Estuvo bien|It was OK
Bien|Good
¡Excelente!|Excellent!
No pudimos guardar tu calificación.|We could not save your rating.
Ya habías calificado esta entrega.|You already rated this delivery.
¡Gracias por contarnos!|Thanks for telling us!
¡Llegó!|It is here!
¿Cómo te fue con esta entrega?|How was this delivery?
Califica la entrega|Rate the delivery
{} estrellas|{} stars
Escribe un comentario (opcional)|Write a comment (optional)
Comentario|Comment
Enviar calificación|Send rating
Cotizar bodega|Get a quote
Un contenedor de Domix se llena de cajas|A Domix container fills up with boxes
Tu carga,|Your cargo,
en buenas manos|in good hands
Bodega, reparto y envíos entre Buenaventura y Cali.|Storage, delivery and shipping between Buenaventura and Cali.
Código de tu envío|Your shipment code
Código de tu envío o tiquete|Your shipment or ticket code
Paquete a Cali|Package to Cali
Paquetes a Cali|Packages to Cali
Desde $26.000, sale todos los días|From $26.000, leaves every day
Reparto masivo|Bulk delivery
Bodega|Warehouse
Desde $1.000 al mes|From $1.000 a month
Desde $1.000 por unidad al mes|From $1.000 per unit a month
Cotiza tu bodega|Get a warehouse quote
Tu bodega|Your warehouse
Ciudad|City
al mes por|a month for
unidades|units
Menos unidades|Fewer units
Más unidades|More units
Unidades que guardas|Units you store
Recogemos|We collect
En tu local o en el puerto|At your shop or the port
Contamos|We count
Acta y foto de cada ingreso|A record and photo of every intake
Guardamos|We store
Sin arriendo ni mínimos|No rent, no minimums
Entregamos|We deliver
Con PIN, desde $6.000|With PIN, from $6.000
Habla con un asesor|Talk to an advisor
Te cotiza por WhatsApp|Quotes you on WhatsApp
Tu regalo llega hoy|Your gift arrives today
Enviar|Send
A tu puerta, en minutos|At your door in minutes
Cancelar pedido|Cancel order
¿Cancelar el pedido?|Cancel this order?
Sí, cancelar|Yes, cancel
Todavía no has pagado. No se cobra nada.|You have not paid yet. Nothing is charged.
Nadie lo ha aceptado todavía. Si ya pagaste, te devolvemos todo a tu Saldo Domix ahora mismo.|Nobody has accepted it yet. If you already paid, everything goes back to your Domix balance right now.
Pedido cancelado.|Order cancelled.
Pedido cancelado. Tienes {} en tu Saldo Domix.|Order cancelled. You have {} in your Domix balance.
Solo puede cancelar quien hizo el pedido.|Only the person who placed the order can cancel it.
Ya lo aceptó un repartidor. Escríbenos y lo resolvemos.|A courier already accepted it. Write to us and we will sort it out.
A Cali por {}|To Cali for {}
Precio fijo|Fixed price
Sales hoy o mañana, y el puesto vale lo mismo a cualquier hora.|Leave today or tomorrow; the seat costs the same at any time.
Tu bodega sin arriendo|Your warehouse, no rent
Conocer|Learn more
Domicilios, envíos y viajes en Buenaventura y Cali|Delivery, shipping and trips in Buenaventura and Cali
Qué necesitas|What you need
Envíos|Send
Viajes|Travel
¿Qué llevamos, {}?|What are we carrying, {}?
¿Qué llevamos y a dónde?|What are we carrying, and where?
Cambiar a {}|Switch to {}
Pide ahora|Order now
Ver todos los servicios|See all services
Novedades|What's new
Para tu negocio|For your business
Sales de|Leaving from
Llegas a|Arriving at
Próximas salidas|Next departures
El resto lo pagas al subir|Pay the rest on board
Otro día|Another day
Tarde|Afternoon
Flexible|Flexible
Todo el día|All day
Ahorras {}|You save {}
Desde 5 envíos baja el precio|Price drops from 5 deliveries
{} de 2|{} of 2
Escribe el nombre de tu negocio.|Enter your business name.
Escribe dónde recogemos.|Enter the pickup address.
Cuéntanos qué vamos a repartir.|Tell us what we are delivering.
No pudimos agendar la recogida. Intenta de nuevo.|We could not schedule the pickup. Try again.
Recogida agendada|Pickup scheduled
Guarda este código. Te escribimos por WhatsApp para confirmar la hora.|Save this code. We will confirm the time on WhatsApp.
envíos ·|deliveries ·
Distribución masiva|Bulk distribution
¿Cuántos paquetes?|How many packages?
Cantidad de paquetes|Number of packages
Precio por volumen|Volume price
¿Cuándo pasamos?|When do we come by?
Tu negocio|Your business
Nombre del comercio|Business name
Tu nombre|Your name
Quién nos atiende|Contact person
Tu WhatsApp|Your WhatsApp
NIT (opcional)|Tax ID (optional)
Si tienes|If you have one
¿Qué repartimos?|What are we delivering?
Ropa, comida, repuestos…|Clothes, food, parts…
Destinos, uno por línea (opcional)|Destinations, one per line (optional)
Pagas cuando recogemos.|You pay when we collect.
Agendando…|Scheduling…
Agendar recogida|Schedule pickup
tu destino|your destination
Pagar|Pay
Pedido|Order
Pedido a|Order to
Mandado a|Errand to
Elige cómo pagas|Choose how to pay
Como te conoce el domiciliario|How the courier will call you
Tu celular (WhatsApp)|Your phone (WhatsApp)
Cómo pagas|Payment method
Mi saldo Domix|My Domix balance
Tienes {}|You have {}
Tienes {} · no alcanza|You have {} · not enough
Verifica tu celular para usarlo|Verify your phone to use it
Tarjeta, Nequi, PSE o Bancolombia|Card, Nequi, PSE or Bancolombia
Pagas al domiciliario al recibir|Pay the courier on delivery
Recargar mi saldo Domix|Top up my Domix balance
Confirmar|Confirm
Al recibir|On delivery
Pago seguro|Secure payment
Pago aprobado|Payment approved
¡Listo, {}!|All set, {}!
¡Listo!|All set!
Estamos buscando al domiciliario más cercano.|We are finding the nearest courier.
Total a pagar|Total to pay
Con|With
Te queda|You have left
Código|Code
Con tu código puedes seguir el pedido en cualquier momento|Track your order anytime with your code
Desbloquea beneficios y regalos de cumpleaños (opcional)|Unlock benefits and birthday gifts (optional)
Tu cédula / documento|Your ID number
Guardando…|Saving…
Guardar|Save
Seguir mi pedido|Track my order
Primero elige dónde recogemos y dónde entregamos.|First choose pickup and delivery addresses.
Escribe el nombre de quien recibe.|Enter the recipient's name.
Revisa el celular de quien recibe.|Check the recipient's phone.
Cuéntanos qué es|Tell us what it is
Qué envías|What you are sending
Tamaño|Size
¿Quién recibe?|Who receives it?
Su celular|Their phone
Indicaciones|Directions
Apartamento, color de la casa…|Apartment, house colour…
Pon tu precio|Set your price
Tarifa sugerida|Suggested fare
Le sumas {}|You add {}
Bajar 500|Lower by 500
Subir 500|Raise by 500
Ir a pagar|Go to payment
Ese punto está fuera de Buenaventura y Cali.|That point is outside Buenaventura and Cali.
Punto en el mapa|Point on the map
Revisa el punto en el mapa: puedes tocar para moverlo.|Check the point on the map: tap to move it.
Tu navegador no permite ubicarte.|Your browser does not allow location.
Activa el permiso de ubicación o marca el punto en el mapa.|Allow location or mark the point on the map.
No pudimos calcular la ruta. Intenta de nuevo.|We could not calculate the route. Try again.
Quitar parada|Remove stop
Borrar|Clear
Ver precios|See prices
Buscar dirección|Find address
Calculando…|Calculating…
Toca el mapa en el punto exacto|Tap the exact point on the map
Así está bien|This is fine
¿A dónde lo llevamos?|Where are we taking it?
Buscar en {}|Search in {}
Parada en el camino|Stop on the way
Invertir direcciones|Swap addresses
Agregar una parada|Add a stop
Entre Buenaventura y Cali va en nuestro carro diario.|Between Buenaventura and Cali it goes on our daily car.
No aparece. Prueba con el barrio o márcalo en el mapa.|Not found. Try the neighbourhood or mark it on the map.
Mi ubicación|My location
Marcar en el mapa|Mark on the map
Elige el servicio|Choose the service
Servicio|Service
Tiempo de espera|Waiting time
15 min incluidos|15 min included
Restar 5 minutos|Minus 5 minutes
Sumar 5 minutos|Plus 5 minutes
Sale de primero por $3.500|Goes first for $3.500
Paradas|Stops
Una parada|One stop
Dos paradas|Two stops
Continuar, {}|Continue, {}
Domicilio, {}|Delivery, {}
Mandado, {}|Errand, {}
Mensajería, {}|Courier, {}
Paquete, {}|Package, {}
Encomienda, {}|Parcel, {}
¿Te avisamos cuando esté cerca?|Want a heads-up when it is close?
Cada cambio de tu pedido y tu viaje a Cali, aunque la app esté cerrada.|Every change to your order and your trip, even with the app closed.
Sí, avísame|Yes, notify me
Ahora no|Not now
Recibido|Received
Asignado|Assigned
Falta tu pago|Your payment is pending
Buscamos domiciliario apenas se apruebe|We look for a courier as soon as it is approved
Confirma el código para que despachemos tu pedido|Confirm the code so we can dispatch your order
Te avisamos apenas alguien lo tome|We will tell you as soon as someone takes it
Recoge en {} min|Picks up in {} min
Hacia {}|To {}
¡Entregado!|Delivered!
Pedido cancelado|Order cancelled
Si pagaste en línea, te devolvemos el saldo|If you paid online, we refund your balance
Seguimiento|Tracking
No pudimos abrir el pago. Ábrelo desde el celular con el que pediste.|We could not open the payment. Use the phone you ordered from.
Enlace de seguimiento copiado.|Tracking link copied.
Domiciliario asignado|Courier assigned
Teléfono|Phone
No encontramos ese código|We could not find that code
Buscando tu envío…|Finding your shipment…
Pagar ahora|Pay now
Calificar|Rate
Escribirle|Message
Compartir recorrido|Share trip
Entre {} y {} ·|Between {} and {} ·
Moto · {}|Motorbike · {}
Carro · {}|Car · {}
Equipo Domix|Domix team
Tu PIN de entrega|Your delivery PIN
Díctalo solo con el pedido en la mano|Share it only with your order in hand
Orden|Order
Creada|Created
Entrega|Delivery
Normal|Standard
Revisa que esté bien escrito, tal como te lo mandamos por mensaje.|Check it is written exactly as in our message.
Buscar otro código|Try another code
Comida, farmacia, compras|Food, pharmacy, shopping
Filas, pagos y vueltas|Queues, payments and errands
Sobres y firmas|Envelopes and signatures
Cada 35 minutos|Every 35 minutes
Sale todos los días|Leaves every day
Muchas entregas juntas|Many drops in one trip
Guarda y despacha|Store and ship
Servicios|Services
Escribe los 6 dígitos.|Enter the 6 digits.
El código no es correcto o ya venció. Intenta de nuevo o pide otro.|The code is wrong or expired. Try again or request another.
No pudimos enviar el código. Intenta de nuevo.|We could not send the code. Try again.
Cambiar número|Change number
Revisa tus mensajes|Check your messages
Revisa tu WhatsApp|Check your WhatsApp
Enviamos un código de 6 dígitos a|We sent a 6-digit code to
Código de 6 dígitos|6-digit code
Reenviar en 0:{}|Resend in 0:{}
¿No llegó?|Didn't get it?
Reenviar|Resend
Verificando…|Verifying…
Recibirlo por SMS|Get it by SMS
Bodega y logística|Warehouse and logistics
Sigue tu pedido|Track your order
Mapa en vivo y PIN de entrega|Live map and delivery PIN
Cobertura|Coverage
¿Qué llevamos hoy?|What are we carrying today?
Barrio, calle o lugar|Neighbourhood, street or place
Escribe a dónde vamos|Type the destination
Intercambiar direcciones|Swap addresses
{} desde {}|{} from {}
desde|from
Primeros 2 km|First 2 km
Kilómetros adicionales|Extra kilometres
Elige cómo pagar|Choose how to pay
Pagar con mi saldo|Pay with my balance
Tienes|You have
, un clic y listo|, one click and done
, no alcanza|, not enough
Tus datos|Your details
Tu envío|Your shipment
¿Qué necesitas que hagamos?|What do you need us to do?
¿Qué llevamos? (opcional)|What are we carrying? (optional)
Ej. un portátil, documentos, comida|E.g. a laptop, documents, food
Quién recibe (opcional)|Recipient (optional)
Nombre de quien recibe|Recipient's name
Creando tu pedido…|Creating your order…
Pasarela de pagos segura|Secure payment
Banco|Bank
Prefiero pagar en efectivo|I'd rather pay cash
No se pudo completar la acción.|The action could not be completed.
Notificaciones|Notifications
Cerrar aviso|Close notice
Cerrar diálogo|Close dialog
Cancelar|Cancel
Cerrar|Close
Cómo funciona|How it works
Página {} de {}|Page {} of {}
Ir a la página {}|Go to page {}
Saltar|Skip
Siguiente|Next
Toca|Tap
y luego|and then
Agregar a inicio|Add to Home Screen
Abre el menú|Open the menu
del navegador y toca|in your browser and tap
Domix en tu inicio|Domix on your home screen
Abre al instante y te avisa cada paso|Opens instantly and keeps you posted
Puesto {}, {}|Seat {}, {}
adelante|front
atrás|back
adelante, ocupado|front, taken
atrás, ocupado|back, taken
Sigue tus servicios paso a paso y recibe notificaciones instantáneas por WhatsApp.|Follow your services step by step and get instant WhatsApp updates.
Privacidad|Privacy
Va contigo|Stays with you
Hasta 10 kg|Up to 10 kg
Al baúl|In the trunk
En guacal|In a carrier
Chico|Small
Mediano|Medium
Cabe en una mano|Fits in one hand
Hasta 20 kg|Up to 20 kg
Comida|Food
Ropa|Clothes
Documentos|Documents
Medicinas|Medicine
Otro|Other
entregado|delivered
en camino|on the way
va a recoger|heading to pick up
falta el pago|payment pending
buscando domiciliario|finding a courier
recogido|picked up
por verificar|to verify
Domicilio: {}|Delivery: {}
Mandado: {}|Errand: {}
Mensajería: {}|Courier: {}
Encomienda: {}|Parcel: {}
Distribución: {}|Distribution: {}
Entre {} y {} · {}|Between {} and {} · {}
· {}|· {}
{} Mochila|{} Backpack
{} Maleta de mano|{} Cabin bag
{} Maleta grande|{} Large suitcase
{} Caja|{} Box
{} Mascota|{} Pet
20 o más|20 or more
Temprano|Morning
por|at
ahora|now
Menos|Less
Más|More
En línea · Buenaventura ⇄ Cali|Online · Buenaventura ⇄ Cali
en Puntos Domix|in Domix points
para conductores|for drivers
en línea|online
Orden {}|Order {}
Indicativo {}|Country code {}
Mapa de Buenaventura|Map of Buenaventura
{} a {}|{} to {}
Agregar {}, llevas {}|Add {}, you have {}
Agregar {}|Add {}
Quitar {}|Remove {}
`;

const EXACTAS = new Map<string, string>();
const MOLDES: Array<{ re: RegExp; en: string }> = [];
for (const linea of (FRASES + LEGAL_EN).split('\n')) {
  const i = linea.indexOf('|');
  if (i < 0) continue;
  const es = linea.slice(0, i);
  const en = linea.slice(i + 1);
  if (!es.includes('{}')) EXACTAS.set(es, en);
  else
    MOLDES.push({
      re: new RegExp(
        `^${es
          .split('{}')
          .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
          .join('(.+?)')}$`,
      ),
      en,
    });
}

const DIAS: Record<string, string> = {
  lun: 'Mon',
  mar: 'Tue',
  mié: 'Wed',
  jue: 'Thu',
  vie: 'Fri',
  sáb: 'Sat',
  dom: 'Sun',
  lunes: 'Monday',
  martes: 'Tuesday',
  miércoles: 'Wednesday',
  jueves: 'Thursday',
  viernes: 'Friday',
  sábado: 'Saturday',
  domingo: 'Sunday',
};
const MESES: Record<string, string> = {
  ene: 'Jan',
  feb: 'Feb',
  mar: 'Mar',
  abr: 'Apr',
  may: 'May',
  jun: 'Jun',
  jul: 'Jul',
  ago: 'Aug',
  sept: 'Sep',
  sep: 'Sep',
  oct: 'Oct',
  nov: 'Nov',
  dic: 'Dec',
  enero: 'January',
  febrero: 'February',
  marzo: 'March',
  abril: 'April',
  mayo: 'May',
  junio: 'June',
  julio: 'July',
  agosto: 'August',
  septiembre: 'September',
  octubre: 'October',
  noviembre: 'November',
  diciembre: 'December',
};

/** «vie, 25 de dic», «12:30 p. m.», «hoy, 9:30 a. m.». */
function fecha(t: string): string | null {
  let s = t
    .replace(
      /(^|\d[\s\u00a0\u202f]*)([ap])\.[\s\u00a0\u202f]?m\./g,
      (_, n: string, x: string) => `${n}${x.toUpperCase()}M`,
    )
    .replace(/^hoy\b/i, 'Today')
    .replace(/^mañana\b/i, 'Tomorrow');
  s = s.replace(/(\d{1,2}) de ([a-zñ]+)\.?/gi, (m, d: string, mes: string) => {
    const e = MESES[mes.toLowerCase()];
    return e ? `${e} ${d}` : m;
  });
  s = s.replace(/^([a-záéíóú]+)\.?(?=$|,| \d|, \d)/i, (m, d: string) => DIAS[d.toLowerCase()] ?? m);
  return s === t ? null : s;
}

const memoria = new Map<string, string | null>();
export function traducir(t: string): string | null {
  const ya = memoria.get(t);
  if (ya !== undefined) return ya;
  let r = EXACTAS.get(t) ?? null;
  if (r === null)
    for (const m of MOLDES) {
      const x = m.re.exec(t);
      if (!x) continue;
      let i = 1;
      r = m.en.replace(/\{\}/g, () => {
        const v = x[i++] ?? '';
        return traducir(v) ?? v;
      });
      break;
    }
  if (r === null) r = fecha(t);
  // Listas («1 Mochila, 2 Caja»): se traduce cada parte.
  if (r === null && t.includes(', ')) {
    const partes = t.split(', ');
    const en = partes.map((p) => traducir(p));
    if (en.some(Boolean)) r = en.map((p, i) => p ?? partes[i]).join(', ');
  }
  if (memoria.size > 3000) memoria.clear();
  memoria.set(t, r);
  return r;
}
