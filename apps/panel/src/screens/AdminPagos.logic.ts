import { useState } from 'react';

export function useAdminPagosLogic(): Record<string, any> {
  const [b, setB] = useState(true);
  return {
    bono: b,
    desc: !b,
    b1: b ? '#FFFFFF' : 'transparent',
    b2: b ? 'transparent' : '#FFFFFF',
    go: b ? 'Abonar $5.000' : 'Descontar $5.000',
    mot: b ? 'Por tu pedido número 10' : 'Ajuste por pedido cancelado',
    aB: () => setB(true),
    aD: () => setB(false),
  };
}
