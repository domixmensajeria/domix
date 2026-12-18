import { useState } from 'react';

export function useCuentaLogic(): Record<string, any> {
  const [bono, setBono] = useState(true);
  return { bono, ok: () => setBono(false) };
}
