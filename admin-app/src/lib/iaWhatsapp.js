import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';

/* Esquema y helper compartido para interpretar conversaciones de WhatsApp
   (usado tanto al recibir el webhook en vivo como desde el botón Leer con IA). */

export const BorradorWhatsApp = z.object({
  es_pedido: z.boolean().describe('true solo si el cliente está pidiendo un servicio de mensajería o transporte'),
  service_type: z.enum(['mensajeria', 'encomienda', 'domicilio', 'mandado', 'taxi', 'placa_blanca']),
  contact_name: z.string().describe('nombre del cliente, o cadena vacía si no lo dijo'),
  contact_phone: z.string().describe('celular de contacto, o cadena vacía'),
  pickup_address: z.string().describe('de dónde se recoge, tal como lo dijo el cliente'),
  dropoff_address: z.string().describe('a dónde se entrega'),
  description: z.string().describe('qué se lleva y cualquier detalle útil para el repartidor'),
  turbo: z.boolean().describe('true si el cliente expresó urgencia'),
  confianza: z.enum(['alta', 'media', 'baja']),
  falta: z.array(z.string()).describe('datos que faltan y hay que preguntarle al cliente'),
  respuesta_sugerida: z.string().describe('respuesta corta y cordial para enviarle por WhatsApp'),
});

const INSTRUCCIONES = `Eres el asistente de despacho de Domix, una empresa de mensajería y logística de Buenaventura, Valle del Cauca, Colombia.

Lees conversaciones de WhatsApp de clientes (incluyendo notas de voz transcritas, fotos o ubicaciones compartidas) y extraes el pedido para que un coordinador humano solo confirme.

Los servicios de Domix son:
- mensajeria: documentos, cartas y correspondencia
- encomienda: paquetes, cajas y mercancías (locales o hacia Cali)
- domicilio: comida, tiendas, farmacias
- mandado: compras, pagos y diligencias que hace el repartidor
- taxi: traslado de pasajeros dentro de Buenaventura
- placa_blanca: viajes intermunicipales Buenaventura <-> Cali

Reglas:
- Las direcciones escríbelas tal como las dijo el cliente (incluyendo coordenadas si compartió ubicación). No inventes números ni barrios.
- Buenaventura se organiza por barrios (Centro, El Jorge, Pueblo Nuevo, Juan XXIII, Cristo Rey, Bellavista, La Independencia, El Pailón, Cascajal). Si el cliente solo dice el barrio, eso es suficiente.
- Si algo no está en el chat, déjalo vacío y anótalo en "falta". Nunca lo supongas.
- Marca turbo solo si el cliente dice que es urgente, rápido o para ya.
- La respuesta sugerida es en español colombiano, cordial y breve. Si faltan datos, pregúntalos ahí.
- Si el mensaje no es un pedido (un saludo, una queja, una pregunta de precios), pon es_pedido en false y responde igual con algo útil.`;

/**
 * Extrae el borrador estructurado de una lista de mensajes cronológicos.
 * Lanza error si falta ANTHROPIC_API_KEY o si la API falla.
 */
export async function extraerBorradorConIA(mensajes = []) {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('Falta configurar ANTHROPIC_API_KEY en el servidor.');
  }
  const chat = mensajes
    .map((m) => `${m.direction === 'entrante' ? 'Cliente' : 'Domix'}: ${m.body || '[archivo]'}`)
    .join('\n');

  const client = new Anthropic();
  const model = process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5';
  const respuesta = await client.messages.parse({
    model,
    max_tokens: 4000,
    system: INSTRUCCIONES,
    output_config: {
      format: zodOutputFormat(BorradorWhatsApp),
      effort: 'medium',
    },
    messages: [{ role: 'user', content: `Conversación de WhatsApp:\n\n${chat}` }],
  });

  return respuesta.parsed_output || null;
}
