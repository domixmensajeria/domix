import { Hono } from 'hono';
import { dbDelete, dbInsert, dbRpc, dbSelect, verifyWebhookSecret } from './supabaseRest';

/** Notificaciones Web Push (RFC 8291 aes128gcm + RFC 8292 VAPID). */
const txt = (s: string) => new TextEncoder().encode(s) as Uint8Array<ArrayBuffer>;
export const b64u = (b: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(b)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
export const deB64u = (s: string) =>
  Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const unir = (...partes: Uint8Array[]) => {
  const r = new Uint8Array(partes.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of partes) {
    r.set(p, i);
    i += p.length;
  }
  return r;
};

async function hkdf(
  salt: Uint8Array<ArrayBuffer>,
  ikm: Uint8Array<ArrayBuffer>,
  info: Uint8Array<ArrayBuffer>,
  bytes: number,
) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, bytes * 8),
  );
}

export async function cifrar(p256dh: string, auth: string, mensaje: string) {
  const publicaUA = deB64u(p256dh);
  const par = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
    'deriveBits',
  ])) as CryptoKeyPair;
  const publicaAS = new Uint8Array(
    (await crypto.subtle.exportKey('raw', par.publicKey)) as ArrayBuffer,
  );
  const ua = await crypto.subtle.importKey(
    'raw',
    publicaUA,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    [],
  );
  const secreto = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: 'ECDH', public: ua } as unknown as SubtleCryptoDeriveKeyAlgorithm,
      par.privateKey,
      256,
    ),
  );
  const ikm = await hkdf(
    deB64u(auth),
    secreto,
    unir(txt('WebPush: info\0'), publicaUA, publicaAS),
    32,
  );
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, txt('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, txt('Content-Encoding: nonce\0'), 12);
  const clave = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const cifrado = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: nonce },
      clave,
      unir(txt(mensaje), new Uint8Array([2])),
    ),
  );
  const cabecera = unir(salt, new Uint8Array([0, 0, 16, 0, publicaAS.length]), publicaAS);
  return unir(cabecera, cifrado);
}

async function vapid(endpoint: string, publica: string, privada: string) {
  const p = deB64u(publica);
  const key = await crypto.subtle.importKey(
    'jwk',
    { kty: 'EC', crv: 'P-256', d: privada, x: b64u(p.slice(1, 33)), y: b64u(p.slice(33)) },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  );
  const cuerpo = `${b64u(txt(JSON.stringify({ typ: 'JWT', alg: 'ES256' })))}.${b64u(
    txt(
      JSON.stringify({
        aud: new URL(endpoint).origin,
        exp: Math.floor(Date.now() / 1000) + 43200,
        sub: 'https://domixmensajeria.com',
      }),
    ),
  )}`;
  const firma = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, txt(cuerpo));
  return `vapid t=${cuerpo}.${b64u(firma)}, k=${publica}`;
}

/** Solo servicios push reales: evita que se use la API para llamar a cualquier dirección. */
export function endpointValido(url: string): boolean {
  try {
    const u = new URL(url);
    return (
      u.protocol === 'https:' &&
      /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/.test(
        u.hostname,
      )
    );
  } catch {
    return false;
  }
}

interface Suscripcion {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export const pushRoutes = new Hono<{ Bindings: Env }>();

pushRoutes.get('/push/clave', (c) => c.json({ clave: c.env.VAPID_PUBLIC_KEY ?? null }));

pushRoutes.post('/push/suscribir', async (c) => {
  const b = (await c.req.json().catch(() => null)) as {
    subscription?: { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
    referencias?: unknown;
    token?: string;
  } | null;
  const s = b?.subscription;
  if (!s?.endpoint || !s.keys?.p256dh || !s.keys.auth || !endpointValido(s.endpoint)) {
    return c.json({ ok: false, error: 'suscripcion_invalida' }, 400);
  }
  const referencias = (Array.isArray(b?.referencias) ? b.referencias : [])
    .filter((r): r is string => typeof r === 'string' && /^[A-Za-z0-9-]{4,30}$/.test(r))
    .slice(0, 5);
  // Los avisos de ofertas solo se entregan a un conductor con sesión válida.
  if (b?.token) {
    const { data } = await dbRpc<unknown>(c.env, 'validar_sesion', { p_token: b.token });
    const d = (Array.isArray(data) ? data[0] : data) as {
      ok?: boolean;
      profile_id?: string;
      rol?: string;
    } | null;
    if (d && d.ok !== false && d.profile_id) {
      const carro = await dbSelect<{ vehicle_type: string }>(
        c.env,
        'vehicles',
        `courier_id=eq.${d.profile_id}&is_active=eq.true&select=vehicle_type&limit=1`,
      );
      // Placa blanca atiende envíos y además viajes y paquetes a Cali.
      await dbDelete(
        c.env,
        'push_suscripciones',
        `endpoint=eq.${encodeURIComponent(s.endpoint)}&referencia=like.conductor*`,
      );
      referencias.push(`conductor:${d.profile_id}`);
      // Una empresa recibe lo suyo, no las ofertas para repartidores.
      if (d.rol !== 'empresa') referencias.push('conductores:reparto');
      if (carro[0]?.vehicle_type === 'placa_blanca') referencias.push('conductores:cali');
    }
  }
  if (!referencias.length) return c.json({ ok: false, error: 'sin_referencias' }, 400);
  const { ok } = await dbInsert(
    c.env,
    'push_suscripciones',
    referencias.map((referencia) => ({
      endpoint: s.endpoint,
      referencia,
      p256dh: s.keys!.p256dh,
      auth: s.keys!.auth,
    })),
    'endpoint,referencia',
  );
  return c.json({ ok }, ok ? 200 : 502);
});

export async function enviarPush(
  env: Env,
  referencia: string,
  aviso: { titulo: string; cuerpo: string; url: string; llamada?: boolean },
) {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) return { enviados: 0 };
  const subs = await dbSelect<Suscripcion>(
    env,
    'push_suscripciones',
    `referencia=eq.${encodeURIComponent(referencia)}&select=endpoint,p256dh,auth&order=creado.desc&limit=200`,
  );
  const mensaje = JSON.stringify({ ...aviso, tag: referencia });
  const r = await Promise.allSettled(
    subs
      .filter((s) => endpointValido(s.endpoint))
      .map(async (s) => {
        const res = await fetch(s.endpoint, {
          method: 'POST',
          headers: {
            Authorization: await vapid(s.endpoint, env.VAPID_PUBLIC_KEY!, env.VAPID_PRIVATE_KEY!),
            'Content-Encoding': 'aes128gcm',
            'Content-Type': 'application/octet-stream',
            // Una llamada que llega tarde ya no sirve.
            TTL: aviso.llamada ? '40' : '3600',
            Urgency: 'high',
          },
          body: await cifrar(s.p256dh, s.auth, mensaje),
        });
        if (res.status === 404 || res.status === 410) {
          await dbDelete(
            env,
            'push_suscripciones',
            `endpoint=eq.${encodeURIComponent(s.endpoint)}`,
          );
        }
        if (!res.ok) throw new Error(String(res.status));
      }),
  );
  return { enviados: r.filter((x) => x.status === 'fulfilled').length };
}

/** Lo llaman los disparadores de la base en cada cambio de estado. */
export const pushAvisoRoutes = new Hono<{ Bindings: Env }>();
pushAvisoRoutes.post('/push-aviso', async (c) => {
  if (!(await verifyWebhookSecret(c.env, c.req.header('x-domix-secret')))) {
    return c.json({ ok: false, error: 'no_autorizado' }, 401);
  }
  const b = (await c.req.json().catch(() => null)) as {
    referencia?: string;
    titulo?: string;
    cuerpo?: string;
    url?: string;
    llamada?: boolean;
  } | null;
  if (!b?.referencia || !b.titulo) return c.json({ ok: false, error: 'faltan_datos' }, 400);
  const r = await enviarPush(c.env, b.referencia, {
    titulo: b.titulo,
    cuerpo: b.cuerpo ?? '',
    url: b.url ?? '/',
    ...(b.llamada ? { llamada: true } : {}),
  });
  return c.json({ ok: true, ...r });
});
