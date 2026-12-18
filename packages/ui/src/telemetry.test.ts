import { describe, expect, it } from 'vitest';
import { buildFbc, extractAttributionParams, sanitizePathForAnalytics } from './telemetry';

describe('telemetry', () => {
  it('elimina códigos de seguimiento y tickets antes de enviar a GA4/CAPI', () => {
    expect(sanitizePathForAnalytics('/seguimiento/DX-123456')).toBe('/seguimiento/[code]');
    expect(sanitizePathForAnalytics('/cali/ticket/CAL-987')).toBe('/cali/ticket/[code]');
    expect(sanitizePathForAnalytics('/pedir')).toBe('/pedir');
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
