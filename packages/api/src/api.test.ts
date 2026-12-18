import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchConSesion } from './client';
import { setDeviceToken, setSession, tokenPara } from './storage';

describe('@domix/api storage and fetchConSesion', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('tokenPara valida coincidencia de teléfono normalizado en localStorage', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
      },
    });
    setDeviceToken({ token: 'dev_abc', phone: '3157924906', desde: '2026-12-17' });
    expect(tokenPara('+57 315 792 4906')).toBe('dev_abc');
    expect(tokenPara('3001112233')).toBeNull();
  });

  it('fetchConSesion adjunta cabecera x-domix-token cuando hay sesión activa', async () => {
    const store = new Map<string, string>();
    const fetchMock = vi.fn<typeof fetch>(async () => new Response('{}', { status: 200 }));
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
      },
    });
    vi.stubGlobal('fetch', fetchMock);

    setSession({ token: 'tok_64chars', role: 'courier' });
    await fetchConSesion('https://example.supabase.co/rest/v1/profiles');

    const callInit = fetchMock.mock.calls[0]?.[1];
    const headers = new Headers(callInit?.headers);
    expect(headers.get('x-domix-token')).toBe('tok_64chars');
  });
});
