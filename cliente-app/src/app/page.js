'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import BottomNav from '../components/BottomNav';
import ThemeToggle from '../components/ThemeToggle';
import IdiomaToggle from '../components/IdiomaToggle';
import PedidoEnVivo from '../components/PedidoEnVivo';
import InstalarApp from '../components/InstalarApp';
import { Icon, Wordmark, Esqueleto } from '../components/ui';
import { useClientSession } from '../context/ClientSessionProvider';
import { useAppMode } from '../context/AppModeProvider';
import { useIdioma } from '../context/IdiomaProvider';
import { fetchMyRequests, listDemoRequests } from '../lib/services';
import { money } from '../lib/pricing';

const WHATSAPP = 'https://wa.me/573157924906';

/* Inicio mínimo: cuatro accesos y nada más.
   Taxi, Viajes a Cali, Encomiendas y Mandados (mandados incluye domicilios y recados). */
const ACCESOS = [
  { tipo: 'taxi', img: '/assets/svc-carro.webp', desde: 6900 },
  { tipo: 'placa_blanca', img: '/assets/svc-reserva.webp', desde: 60000, ruta: '/cali' },
  { tipo: 'encomienda', img: '/assets/svc-envio.webp', desde: 8000 },
  { tipo: 'mandado', img: '/assets/svc-moto.webp', desde: 7000 },
];

export default function InicioPage() {
  const router = useRouter();
  const { client, ready } = useClientSession();
  const { isDemo } = useAppMode();
  const { t } = useIdioma();

  const [activo, setActivo] = useState(null);
  const [pendientes, setPendientes] = useState(0);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    if (!ready) return;

    const aplicar = (rows) => {
      const abiertos = rows.filter((r) => r.status !== 'delivered' && r.status !== 'cancelled');
      setActivo(abiertos[0] || null);
      setPendientes(abiertos.length);
      setCargando(false);
    };

    if (isDemo) {
      aplicar(listDemoRequests(client?.phone));
      const t2 = setInterval(() => aplicar(listDemoRequests(client?.phone)), 4000);
      return () => clearInterval(t2);
    }
    if (!client?.phone) return setCargando(false);
    // Se refresca solo: el estado del pedido cambia desde el repartidor y el panel
    const cargarVivo = () => fetchMyRequests(client.phone).then(aplicar).catch(() => setCargando(false));
    cargarVivo();
    const t3 = setInterval(cargarVivo, 10000);
    return () => clearInterval(t3);
  }, [ready, client?.phone, isDemo]);

  const ir = (a) => router.push(a.ruta || `/pedir?tipo=${a.tipo}`);

  const entra = (n) => ({ animation: `dxSube .34s cubic-bezier(.2,.8,.2,1) ${n * 50}ms both` });

  return (
    <>
      <div className="sb" style={{ position: 'absolute', inset: 0, overflowY: 'auto', padding: '4px 0 104px' }}>

        {/* Marca y ajustes */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '10px 16px 8px', ...entra(0) }}>
          <Wordmark />
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, flex: 'none' }}>
            <IdiomaToggle compact />
            <ThemeToggle compact />
          </div>
        </div>

        {/* Guardar Domix en la pantalla de inicio */}
        <InstalarApp />

        {/* Si hay un pedido en curso, manda sobre todo lo demás */}
        {cargando && <div style={{ padding: '0 16px 18px' }}><Esqueleto h={104} r={20} /></div>}
        {!cargando && activo && <div style={entra(1)}><PedidoEnVivo pedido={activo} /></div>}

        <div style={{ padding: '18px 20px 16px', ...entra(2) }}>
          <div style={{ font: '800 30px/1.1 Manrope,sans-serif', letterSpacing: '-.04em' }}>¿Qué necesitas<br />hoy?</div>
        </div>

        {/* Cuatro accesos */}
        <div style={{ padding: '0 16px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, ...entra(3) }}>
          {ACCESOS.map((a, i) => (
            <button
              key={a.tipo}
              className="dx-toque"
              onClick={() => ir(a)}
              style={{
                display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'space-between', textAlign: 'left',
                minHeight: 168, padding: '16px 16px 15px', borderRadius: 24, background: 'var(--sf)',
                animation: `dxSube .34s cubic-bezier(.2,.8,.2,1) ${(i + 3) * 55}ms both`,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={a.img} alt="" style={{ width: 62, height: 62, objectFit: 'contain' }} />
              <span style={{ display: 'block' }}>
                <span style={{ display: 'block', font: '800 17px/1.15 Manrope,sans-serif', letterSpacing: '-.03em' }}>{t(`servicios.${a.tipo}`)}</span>
                <span className="num" style={{ display: 'block', font: '600 12px Manrope,sans-serif', color: 'var(--mu)', marginTop: 5 }}>
                  {t('comun.desde')} {money(a.desde)}
                </span>
              </span>
            </button>
          ))}
        </div>

        {/* Ayuda, discreta */}
        <div style={{ padding: '22px 16px 0', ...entra(7) }}>
          <a
            href={WHATSAPP} target="_blank" rel="noreferrer"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, height: 48, borderRadius: 99, background: 'transparent', border: '1px solid var(--bd)', color: 'var(--tx)', font: '700 13.5px Manrope,sans-serif' }}
          >
            <Icon name="chat" size={18} fill color="var(--green)" /> ¿Dudas? Escríbenos por WhatsApp
          </a>
        </div>
      </div>

      <BottomNav badges={{ '/pedidos': pendientes }} />
    </>
  );
}
