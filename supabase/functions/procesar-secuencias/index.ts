// Envía los correos de las secuencias de onboarding que ya vencieron (se llama cada hora desde pg_cron)
// y atiende el enlace "Dejar de recibirlos".
//   POST  (cabecera x-domix-secret)  -> procesa lo pendiente
//   GET   ?baja=<token>               -> da de baja ese correo y muestra una confirmación
import { CORS, json, admin, enviarCorreo, SITE_URL } from '../_shared/comun.ts';
import { correoPaso, type PasoId, type Rol } from '../_shared/secuencias.ts';

const APP = 'https://app.domixmensajeria.com';
const FN = 'https://pwgofasontumxgzahuph.supabase.co/functions/v1/procesar-secuencias';

const pagina = (t: string, s: string) => new Response(
  `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Domix</title>` +
  `<body style="margin:0;display:flex;min-height:100vh;align-items:center;justify-content:center;background:#F3F4F7;font-family:-apple-system,Segoe UI,Roboto,sans-serif">` +
  `<div style="max-width:420px;margin:16px;padding:32px;background:#fff;border-radius:24px;text-align:center;box-shadow:0 8px 30px rgba(0,0,0,.08)">` +
  `<div style="font:900 24px sans-serif;letter-spacing:-.04em">Domi<span style="color:#5FBF45">X</span></div><h1 style="font-size:20px;margin:18px 0 8px">${t}</h1><p style="color:#6B7280;line-height:1.5;margin:0">${s}</p></div></body>`,
  { headers: { 'Content-Type': 'text/html; charset=utf-8' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const db = admin();

  if (req.method === 'GET') {
    const token = new URL(req.url).searchParams.get('baja') ?? '';
    if (token.length < 16) return pagina('Enlace no válido', 'Este enlace de baja no es válido.');
    const { data: f } = await db.from('secuencia_correos').select('email').eq('baja_token', token).limit(1).maybeSingle();
    if (!f) return pagina('Enlace no válido', 'Este enlace de baja no es válido o ya se usó.');
    await db.from('correos_baja').upsert({ email: String(f.email).toLowerCase() });
    return pagina('Listo, no recibirás más consejos', 'Seguirás recibiendo solo los correos importantes de tu cuenta, como códigos y recibos.');
  }

  if (req.method !== 'POST') return json({ ok: false, error: 'metodo' }, 405);
  const esperado = Deno.env.get('WEBHOOK_SECRET');
  if (!esperado || req.headers.get('x-domix-secret') !== esperado) return json({ ok: false, error: 'no_autorizado' }, 401);

  const { data: filas } = await db.from('secuencia_correos').select('*')
    .is('enviado_at', null).eq('omitido', false).lte('enviar_en', new Date().toISOString())
    .order('enviar_en').limit(40);

  const { data: wcfg } = await db.from('app_config').select('value').eq('key', 'wallet_modo').maybeSingle();
  let enviados = 0, omitidos = 0, fallos = 0;

  for (const f of filas ?? []) {
    const omitir = async () => { await db.from('secuencia_correos').update({ omitido: true }).eq('id', f.id); omitidos++; };

    const { data: baja } = await db.from('correos_baja').select('email').eq('email', String(f.email).toLowerCase()).maybeSingle();
    if (baja) { await omitir(); continue; }

    // Recordatorios de inscripción: solo si sigue sin terminar
    if (String(f.paso).startsWith('terminar_') && f.ref) {
      const { data: s } = await db.from('solicitudes_conductor').select('estado').eq('id', f.ref).maybeSingle();
      if (!s || s.estado !== 'borrador') { await omitir(); continue; }
    }

    const c = correoPaso(f.rol as Rol, f.paso as PasoId, {
      nombre: f.nombre, sitio: SITE_URL, app: APP, baja: `${FN}?baja=${f.baja_token}`, wallet: wcfg?.value === 'on',
    });
    if (!c) { await omitir(); continue; }

    const r = await enviarCorreo(f.email, c.asunto, c.html, c.texto) as { ok?: boolean };
    if (r?.ok) { await db.from('secuencia_correos').update({ enviado_at: new Date().toISOString() }).eq('id', f.id); enviados++; }
    else fallos++;
  }
  return json({ ok: true, enviados, omitidos, fallos });
});
