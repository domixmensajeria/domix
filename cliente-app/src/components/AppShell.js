'use client';

import { usePathname } from 'next/navigation';
import BottomNav from './BottomNav';

const OCULTAR_EN = ['/cali', '/seguimiento'];

export default function AppShell({ children }) {
  const pathname = usePathname();
  const ocultar = OCULTAR_EN.some((prefix) => pathname.startsWith(prefix));

  return (
    <>
      <div style={{ flex: 1, position: 'relative', width: '100%', height: '100%' }}>
        {children}
      </div>
      {!ocultar && <BottomNav />}
    </>
  );
}
