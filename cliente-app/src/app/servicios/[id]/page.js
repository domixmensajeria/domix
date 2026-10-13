'use client';

import { use } from 'react';
import { useRouter } from 'next/navigation';
import BottomNav from '../../../components/BottomNav';
import { Icon, Button } from '../../../components/ui';
import { servicioPorId } from '../../../lib/catalogo';

/* Detalle de un servicio: imagen grande, tres datos clave, cómo funciona y un solo botón. */
export default function ServicioDetalle({ params }) {
  const { id } = use(params);
  const router = useRouter();
  const s = servicioPorId(id);

  if (!s) {
    return (
      <>
        <div style={{ padding: 24, font: '700 15px Manrope,sans-serif' }}>No encontramos ese servicio.</div>
        <BottomNav />
      </>
    );
  }

  return (
    <>
      <div className="sb" style={{ position: 'absolute', inset: 0, overflowY: 'auto', padding: '0 0 104px' }}>
        <div style={{ position: 'relative', height: 230, background: 'linear-gradient(180deg,var(--sf) 0%,var(--bg) 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <button aria-label="Volver" onClick={() => router.push('/servicios')} className="dx-toque" style={{ position: 'absolute', left: 14, top: 14, width: 44, height: 44, borderRadius: '50%', background: 'var(--bg)', boxShadow: '0 3px 14px rgba(0,0,0,.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--tx)' }}>
            <Icon name="arrow_back" size={22} />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={s.img} alt="" width={210} height={210} style={{ width: 210, height: 210, objectFit: 'contain', animation: 'dxSube .4s both' }} />
        </div>

        <div style={{ padding: '4px 20px 0', animation: 'dxSube .34s .05s both' }}>
          <h1 style={{ font: '800 30px Manrope,sans-serif', letterSpacing: '-.04em', margin: '0 0 8px' }}>{s.nombre}</h1>
          <p style={{ font: '500 14px/1.55 Manrope,sans-serif', color: 'var(--mu)', margin: '0 0 18px' }}>{s.largo}</p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 9, marginBottom: 24 }}>
            {s.datos.map(([k, v]) => (
              <div key={k} style={{ padding: '11px 12px', borderRadius: 14, background: 'var(--sf)' }}>
                <div style={{ font: '600 11px Manrope,sans-serif', color: 'var(--mu)' }}>{k}</div>
                <div className="num" style={{ font: '800 15px Manrope,sans-serif', marginTop: 3 }}>{v}</div>
              </div>
            ))}
          </div>

          <div style={{ font: '800 18px Manrope,sans-serif', letterSpacing: '-.02em', marginBottom: 12 }}>Cómo funciona</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 24 }}>
            {s.pasos.map(([t, d], i) => (
              <div key={t} style={{ display: 'flex', gap: 13 }}>
                <span style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--inv)', color: 'var(--invtx)', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 13px Manrope,sans-serif', flex: 'none' }}>{i + 1}</span>
                <span>
                  <span style={{ display: 'block', font: '800 14.5px Manrope,sans-serif' }}>{t}</span>
                  <span style={{ display: 'block', font: '500 13px/1.45 Manrope,sans-serif', color: 'var(--mu)', marginTop: 2 }}>{d}</span>
                </span>
              </div>
            ))}
          </div>

          <Button onClick={() => router.push(s.ruta)} icon="arrow_forward">{s.cta}</Button>
        </div>
      </div>
      <BottomNav />
    </>
  );
}
