import { describe, expect, it } from 'vitest';
import { sanitizePathForAnalytics } from './telemetry';

describe('telemetry', () => {
  it('elimina códigos de seguimiento y tickets antes de enviar a GA4', () => {
    expect(sanitizePathForAnalytics('/seguimiento/DX-123456')).toBe('/seguimiento/[code]');
    expect(sanitizePathForAnalytics('/cali/ticket/CAL-987')).toBe('/cali/ticket/[code]');
    expect(sanitizePathForAnalytics('/pedir')).toBe('/pedir');
  });
});
