import { describe, expect, it } from 'vitest';
import { canAccessPanelRoute, COORDINATOR_BLOCKED_ROUTES } from './PanelAuthProvider';

describe('canAccessPanelRoute (rol coordinador vs admin)', () => {
  it('permite todas las rutas al admin', () => {
    for (const r of COORDINATOR_BLOCKED_ROUTES) {
      expect(canAccessPanelRoute('admin', r)).toBe(true);
    }
  });

  it('bloquea rutas financieras/tarifarias al coordinador y despachador', () => {
    for (const r of ['/pagos', '/despacho', '/turbo', '/equipo', '/sedes', '/api-docs']) {
      expect(canAccessPanelRoute('coordinador', r)).toBe(false);
      expect(canAccessPanelRoute('despachador', r)).toBe(false);
    }
  });

  it('permite rutas operativas al coordinador', () => {
    for (const r of ['/', '/pedidos', '/cali', '/masiva', '/bandeja', '/solicitudes', '/avisos']) {
      expect(canAccessPanelRoute('coordinador', r)).toBe(true);
    }
  });
});
