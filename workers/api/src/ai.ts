import { z } from 'zod';

export const AiOrderDraftSchema = z.object({
  servicio: z
    .enum([
      'domicilio',
      'mensajeria',
      'mandado',
      'encomienda',
      'taxi',
      'cali',
      'masiva',
      'consulta',
    ])
    .default('consulta'),
  cliente_nombre: z.string().nullable().default(null),
  direccion_recogida: z.string().nullable().default(null),
  direccion_entrega: z.string().nullable().default(null),
  descripcion: z.string().nullable().default(null),
  turbo: z.boolean().default(false),
  datos_faltantes: z.array(z.string()).default([]),
  respuesta_sugerida: z.string().default(''),
  confianza: z.number().min(0).max(1).default(0.5),
});

export type AiOrderDraft = z.infer<typeof AiOrderDraftSchema>;

const SYSTEM_PROMPT = `Eres el asistente de despacho de Domix Mensajería & Logística en Buenaventura, Colombia (zonas: Isla Cascajal, Continente; y corredor Buenaventura <-> Cali).
Lee el historial reciente de WhatsApp del cliente y responde ÚNICAMENTE con un objeto JSON válido con estas claves:
- servicio: "domicilio" | "mensajeria" | "mandado" | "encomienda" | "taxi" | "cali" | "masiva" | "consulta"
- cliente_nombre: string | null
- direccion_recogida: string | null
- direccion_entrega: string | null
- descripcion: string | null
- turbo: boolean
- datos_faltantes: string[]
- respuesta_sugerida: string (breve, amable y clara en español colombiano)
- confianza: number (0 a 1)`;

export async function extraerBorradorConIA(
  messages: Array<{ direction: string; body: string | null; media_type?: string | null }>,
  apiKey: string | undefined,
  model = 'claude-sonnet-4-5',
): Promise<AiOrderDraft | null> {
  if (!apiKey || messages.length === 0) return null;

  const transcript = messages
    .slice(-12)
    .map((m) => {
      const who = m.direction === 'entrante' ? 'Cliente' : 'Domix';
      const tag = m.media_type ? `[${m.media_type}] ` : '';
      return `${who}: ${tag}${m.body ?? ''}`;
    })
    .join('\n');

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      max_tokens: 500,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: transcript }],
    }),
  });

  if (!res.ok) return null;
  const payload = (await res.json()) as {
    content?: Array<{ type: string; text?: string }>;
  };
  const text = payload.content?.find((c) => c.type === 'text')?.text ?? '';
  const jsonText = text.replace(/^```json\s*|\s*```$/g, '').trim();
  try {
    const parsed = AiOrderDraftSchema.safeParse(JSON.parse(jsonText));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
