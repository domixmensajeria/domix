'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import ThemeToggle from '../components/ThemeToggle';
import IdiomaToggle from '../components/IdiomaToggle';
import PedidoEnVivo from '../components/PedidoEnVivo';
import PedidoMapa from '../components/PedidoMapa';
import { LUGARES_BUENAVENTURA } from '../lib/lugares';
import { Icon, Wordmark, SectionTitle, Row, ForYouItem, Segmento, Esqueleto } from '../components/ui';
import { useClientSession } from '../context/ClientSessionProvider';
import { useAppMode } from '../context/AppModeProvider';
import { useIdioma } from '../context/IdiomaProvider';
import { fetchMyRequests, listDemoRequests } from '../lib/services';

const WHATSAPP = 'https://wa.me/573157924906';

/* Las dos formas de pedir: enviar algo, o que te traigan algo. */
const TABS = [
  { id: 'enviar', img: '/assets/svc-envio.webp' },
  { id: 'traer', img: '/assets/svc-moto.webp' },
];

/* "Para ti": los cuatro servicios principales, en los mismos círculos de siempre. */
const PARA_TI = [
  { tipo: 'taxi', img: '/assets/svc-carro.webp' },
  { tipo: 'placa_blanca', img: '/assets/svc-reserva.webp', ruta: '/cali' },
  { tipo: 'encomienda', img: '/assets/svc-envio.webp' },
  { tipo: 'mandado', img: '/assets/svc-moto.webp' },
  { tipo: 'masiva', img: '/assets/svc-hora.webp', ruta: '/masiva' },
];

const ATAJOS = [
  { name: 'Terminal Marítimo', addr: 'Cra. 1 #1-50, Comuna 3, Buenaventura', icon: 'home' },
  { name: 'Hospital Departamental', addr: 'Cra. 2 #4-40', icon: 'local_hospital' },
];

export default function InicioPage() {
  const router = useRouter();
  const { client, ready, setPendientes: setGlobalPendientes } = useClientSession();
  const { isDemo } = useAppMode();
  const { t } = useIdioma();

  const [tab, setTab] = useState('enviar');
  const [activo, setActivo] = useState(null);
  const [pendientes, setPendientes] = useState(0);
  const [pedido, setPedido] = useState(null); // pedido abierto encima de la portada: sin cambiar de pantalla
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    if (!ready) return;

    const aplicar = (rows) => {
      const abiertos = rows.filter((r) => r.status !== 'delivered' && r.status !== 'cancelled');
      setActivo(abiertos[0] || null);
      setPendientes(abiertos.length);
      setGlobalPendientes?.(abiertos.length);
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
  }, [ready, client?.phone, isDemo, setGlobalPendientes]);

  const go = (tipo, destino = null) => {
    if (tipo === 'placa_blanca') return router.push('/cali');
    if (tipo === 'masiva') return router.push('/masiva');
    return setPedido({ tipo, destino, sinMapa: true });
  };
  const irAtajo = (nombre) => {
    const l = LUGARES_BUENAVENTURA.find((x) => x.nombre === nombre);
    go('taxi', l ? { address: `${l.nombre}, Buenaventura`, point: { lat: l.lat, lon: l.lon } } : null);
  };

  /* Entrada ultra rápida sin pantalla en blanco: 0 delay artificial */
  const entra = (n) => ({ animation: `dxSube .18s cubic-bezier(.2,.8,.2,1) ${n * 15}ms both` });

  return (
    <>
      <div className="sb" style={{ position: 'absolute', inset: 0, overflowY: 'auto', padding: 'max(14px, env(safe-area-inset-top, 0px)) 0 calc(96px + env(safe-area-inset-bottom, 0px))' }}>

        {/* Marca y ajustes */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '10px 16px 16px', ...entra(0) }}>
          <Wordmark />
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, flex: 'none' }}>
            <IdiomaToggle compact />
            <ThemeToggle compact />
          </div>
        </div>


        {/* Lo que está pasando ahora manda sobre todo lo demás */}
        {cargando && (
          <div style={{ padding: '0 16px 18px' }}>
            <Esqueleto h={104} r={20} />
          </div>
        )}
        {!cargando && activo && <div style={entra(1)}><PedidoEnVivo pedido={activo} /></div>}

        {/* Qué quieres hacer */}
        <div style={{ padding: '0 16px 14px', ...entra(2) }}>
          <Segmento
            valor={tab}
            onChange={setTab}
            opciones={TABS.map((x) => ({ ...x, label: t(`inicio.${x.id}`) }))}
          />
        </div>

        {/* La acción principal de la pantalla */}
        <div style={{ padding: '0 16px 22px', ...entra(3) }}>
          <button
            className="dx-toque"
            onClick={() => setPedido({ tipo: tab === 'enviar' ? 'encomienda' : 'mandado', destino: null, sinMapa: true })}
            style={{
              display: 'flex', alignItems: 'center', width: '100%', height: 62, borderRadius: 99,
              background: 'var(--sf)', padding: '0 6px 0 19px', gap: 12, boxShadow: 'var(--sh2)',
            }}
          >
            <Icon name="search" size={21} />
            <span style={{ flex: 1, textAlign: 'left', font: '700 17px Manrope,sans-serif', letterSpacing: '-.02em' }}>
              {tab === 'enviar' ? t('inicio.queEnvias') : t('inicio.queNecesitas')}
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6, height: 50, padding: '0 16px', borderRadius: 99, background: 'var(--bg)', boxShadow: 'var(--sh2)' }}>
              <Icon name="calendar_month" size={16} />
              <span style={{ font: '700 13.5px Manrope,sans-serif' }}>{t('inicio.despues')}</span>
            </span>
          </button>
        </div>

        {/* Para ti */}
        <div style={entra(4)}>
          <SectionTitle
            action={
              <button
                aria-label={t('inicio.verTodos')}
                onClick={() => router.push('/servicios')}
                style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--sf)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <Icon name="arrow_forward" size={17} />
              </button>
            }
          >
            {t('inicio.paraTi')}
          </SectionTitle>

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, padding: '0 16px 24px', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            {PARA_TI.map((it, i) => (
              <ForYouItem
                key={`${it.tipo}-${i}`}
                image={it.img}
                label={t(`servicios.${it.tipo}`)}
                onClick={() => go(it.tipo)}
              />
            ))}
          </div>
        </div>

        {/* Atajos */}
        <div style={entra(5)}>
          <SectionTitle>{t('inicio.atajos')}</SectionTitle>
          <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 9, marginBottom: 26 }}>
            {ATAJOS.map((a) => (
              <Row
                key={a.name}
                icon={a.icon}
                title={a.name}
                subtitle={a.addr}
                onClick={() => irAtajo(a.name)}
                style={{ transition: 'transform .16s var(--ease)' }}
              />
            ))}
            <Row icon="add" title={t('inicio.guardarLugar')} onClick={() => router.push('/cuenta')} />
          </div>
        </div>

        {/* Ayuda, discreta */}
        <div style={{ padding: '0 16px', ...entra(6) }}>
          <a href={WHATSAPP} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, height: 48, borderRadius: 99, border: '1px solid var(--bd)', color: 'var(--tx)', font: '700 13.5px Manrope,sans-serif' }}>
            <Icon name="chat" size={18} fill color="var(--green)" /> ¿Dudas? Escríbenos por WhatsApp
          </a>
          <div style={{ textAlign: 'center', font: '600 12px Manrope,sans-serif', color: 'var(--mu)', margin: '14px 0 4px' }}>Tú lo necesitas, nosotros lo llevamos.</div>
        </div>
      </div>

      {pedido && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 600, display: 'flex', flexDirection: 'column', background: 'var(--bg)', animation: 'dxSubeHoja .32s cubic-bezier(.2,.8,.2,1) both' }}>
          <Suspense fallback={<div style={{ flex: 1 }} />}>
            <PedidoMapa tipoInicial={pedido.tipo} destinoInicial={pedido.destino} onCerrar={() => setPedido(null)} sinMapa={!!pedido.sinMapa} />
          </Suspense>
        </div>
      )}
    </>
  );
}
