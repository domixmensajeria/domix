import { useState } from 'react';

export function useCaliSalidasLogic(): Record<string, any> {
  const [ida, setIda] = useState(true);
  return {
    de: ida ? 'Buenaventura' : 'Cali',
    a: ida ? 'Cali' : 'Buenaventura',
    inv: () => setIda((prev) => !prev),
  };
}
