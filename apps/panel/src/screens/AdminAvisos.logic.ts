import { useState, type ChangeEvent } from 'react';

type ToggleKey = 'a' | 'b' | 'c' | 'd';

export function useAdminAvisosLogic(): Record<string, any> {
  const [state, setRawState] = useState({
    a: true,
    b: true,
    c: true,
    d: true,
    ti: 'Jhon llega en 8 min',
    ms: 'Va cruzando el puente El Piñal',
  });
  const setState = (patch: Partial<typeof state>) => setRawState((prev) => ({ ...prev, ...patch }));

  const out: Record<string, any> = {
    ti: state.ti,
    ms: state.ms,
    sT: (e: ChangeEvent<HTMLInputElement>) => setState({ ti: e.target.value }),
    sM: (e: ChangeEvent<HTMLTextAreaElement>) => setState({ ms: e.target.value }),
  };

  for (const k of ['a', 'b', 'c', 'd'] as ToggleKey[]) {
    const v = state[k];
    out[k] = v;
    out[`t_${k}`] = () => setState({ [k]: !v });
    out[`c_${k}`] = v ? '#6E8F52' : '#D5CFC4';
    out[`x_${k}`] = v ? '22px' : '2px';
  }
  return out;
}
