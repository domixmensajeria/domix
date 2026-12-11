'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthProvider';
import { Button, Icon } from './ui';

const SOLO_ADMIN = ['/pagos', '/despacho', '/turbo', '/equipo', '/sedes', '/api-docs'];

/* Bloquea en la UI las rutas financieras/tarifarias cuando entra un Coordinador.
   La base de datos además restringe esos recursos por RLS. */
export default function AdminGuard({ children }) {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const { usuario } = useAuth();
  const esCoordinador = usuario?.rol === 'coordinador' || usuario?.rol === 'despachador';
  const bloqueada = esCoordinador && SOLO_ADMIN.some((r) => pathname === r || pathname.startsWith(`${r}/`));

  if (bloqueada) {
    return (
      <div style={{ padding: 32, maxWidth: 460, margin: '64px auto', textAlign: 'center' }}>
        <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--error-container)', color: 'var(--on-error-container)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
          <Icon name="lock" size={30} />
        </div>
        <div style={{ fontSize: 20, fontWeight: 800 }}>Sección solo para Administradores</div>
        <div style={{ fontSize: 13.5, color: 'var(--on-surface-variant)', marginTop: 8, lineHeight: 1.5 }}>
          Tu cuenta de Coordinador está habilitada para pedidos, Viajes a Cali, Entrega Masiva, Bandeja WhatsApp y flota operativa.
        </div>
        <Button icon="arrow_back" onClick={() => router.replace('/pedidos')} style={{ marginTop: 18 }}>
          Volver a Pedidos en vivo
        </Button>
      </div>
    );
  }

  return children;
}
