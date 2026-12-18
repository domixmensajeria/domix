import { useState } from 'react';

function useToggleMap<K extends string>(initial: Record<K, boolean>): Record<string, any> {
  const [state, setState] = useState(initial);
  const out: Record<string, any> = {};
  for (const k of Object.keys(state) as K[]) {
    const v = state[k];
    out[k] = v;
    out[`t_${k}`] = () => setState((prev) => ({ ...prev, [k]: !prev[k] }));
    out[`c_${k}`] = v ? '#6E8F52' : '#D5CFC4';
    out[`x_${k}`] = v ? '22px' : '2px';
  }
  return out;
}

export const useAvisosLogic = () => useToggleMap({ p: true, w: true, m: false });
export { useToggleMap };
