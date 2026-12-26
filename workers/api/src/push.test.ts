import { describe, expect, it } from 'vitest';
import { b64u, cifrar, deB64u, endpointValido } from './push';

const t = (s: string) => new TextEncoder().encode(s) as Uint8Array<ArrayBuffer>;
const hkdf = async (
  salt: Uint8Array<ArrayBuffer>,
  ikm: Uint8Array<ArrayBuffer>,
  info: Uint8Array<ArrayBuffer>,
  n: number,
) =>
  new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: 'HKDF', hash: 'SHA-256', salt, info },
      await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']),
      n * 8,
    ),
  );

describe('push', () => {
  it('cifra un mensaje que el navegador puede descifrar', async () => {
    const ua = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
      'deriveBits',
    ])) as CryptoKeyPair;
    const pub = new Uint8Array((await crypto.subtle.exportKey('raw', ua.publicKey)) as ArrayBuffer);
    const auth = crypto.getRandomValues(new Uint8Array(16));
    const out = await cifrar(b64u(pub), b64u(auth), 'hola');
    const salt = out.slice(0, 16);
    const largo = out[20]!;
    const as = out.slice(21, 21 + largo);
    const asKey = await crypto.subtle.importKey(
      'raw',
      as,
      { name: 'ECDH', namedCurve: 'P-256' },
      false,
      [],
    );
    const secreto = new Uint8Array(
      await crypto.subtle.deriveBits(
        { name: 'ECDH', public: asKey } as unknown as SubtleCryptoDeriveKeyAlgorithm,
        ua.privateKey,
        256,
      ),
    );
    const info = new Uint8Array([...t('WebPush: info\0'), ...pub, ...as]);
    const ikm = await hkdf(auth, secreto, info, 32);
    const cek = await hkdf(salt, ikm, t('Content-Encoding: aes128gcm\0'), 16);
    const iv = await hkdf(salt, ikm, t('Content-Encoding: nonce\0'), 12);
    const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']);
    const claro = new Uint8Array(
      await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, k, out.slice(21 + largo)),
    );
    expect(new TextDecoder().decode(claro.slice(0, -1))).toBe('hola');
    expect(claro.at(-1)).toBe(2);
    expect(deB64u(b64u(auth))).toEqual(auth);
  });

  it('solo acepta servicios push conocidos', () => {
    expect(endpointValido('https://fcm.googleapis.com/fcm/send/abc')).toBe(true);
    expect(endpointValido('https://web.push.apple.com/x')).toBe(true);
    expect(endpointValido('https://evil.com/fcm.googleapis.com')).toBe(false);
    expect(endpointValido('http://fcm.googleapis.com/x')).toBe(false);
  });
});
