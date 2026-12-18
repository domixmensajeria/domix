import { useState } from 'react';

export function useAdminInicioLogic(
  props: { rol?: 'admin' | 'coordinador' } = {},
): Record<string, any> {
  const [overrideRol, setOverrideRol] = useState<'admin' | 'coordinador' | null>(null);
  const r = overrideRol ?? props.rol ?? 'admin';
  const a = r === 'admin';
  return {
    admin: a,
    otro: a ? 'coordinador' : 'admin',
    quien: a ? 'Manuelle' : 'Practicante 1',
    rol: a ? 'Super admin' : 'Coordinador',
    ini: a ? 'MA' : 'P1',
    cambia: () => setOverrideRol(a ? 'coordinador' : 'admin'),
  };
}
