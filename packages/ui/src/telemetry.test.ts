import { describe, expect, it } from 'vitest';
import {
  buildFbc,
  esPrivada,
  extractAttributionParams,
  sanitizePathForAnalytics,
  urlLimpia,
} from './telemetry';

describe('telemetry', () => {
  it('elimina códigos de seguimiento y tickets antes de enviar a GA4/CAPI', () => {
    expect(sanitizePathForAnalytics('/seguimiento/DX-123456')).toBe('/seguimiento/[code]');
    expect(sanitizePathForAnalytics('/cali/ticket/CAL-987')).toBe('/cali/ticket/[code]');
    expect(sanitizePathForAnalytics('/pedir')).toBe('/pedir');
  });

  it('la dirección que ve Google no lleva códigos ni claves, pero sí la campaña', () => {
    expect(
      urlLimpia('https://domixmensajeria.com/chat/R:abc123?k=clave&codigo=DX-9&utm_source=ig#x'),
    ).toBe('https://domixmensajeria.com/chat/[code]?utm_source=ig');
    expect(urlLimpia('')).toBe('');
  });

  it('Google no entra a pantallas con códigos, claves o pagos', () => {
    const d = 'https://domixmensajeria.com';
    for (const u of [
      '/seguimiento/ab12',
      '/chat/R:ab12?k=1',
      '/cali/ticket?codigo=DX-1',
      '/?pago=9',
    ])
      expect(esPrivada(d + u)).toBe(true);
    for (const u of ['/', '/cali?de=Cali&salida=3', '/pedir?tipo=domicilio&utm_source=ig&gclid=1'])
      expect(esPrivada(d + u)).toBe(false);
  });

  it('extrae UTM, gclid y fbclid construyendo _fbc válido para Meta CAPI', () => {
    const attr = extractAttributionParams(
      '?utm_source=instagram&utm_campaign=lanzamiento_16posts&fbclid=IwAR123xyz',
    );
    expect(attr.utm_source).toBe('instagram');
    expect(attr.utm_campaign).toBe('lanzamiento_16posts');
    expect(attr.fbclid).toBe('IwAR123xyz');
    expect(attr.fbc).toMatch(/^fb\.1\.\d+\.IwAR123xyz$/);
    expect(buildFbc('abc', 1700000000000)).toBe('fb.1.1700000000.abc');
  });
});
