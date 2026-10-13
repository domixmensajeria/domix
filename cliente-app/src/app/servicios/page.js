'use client';

import { useRouter } from 'next/navigation';
import BottomNav from '../../components/BottomNav';
import { CATALOGO } from '../../lib/catalogo';

/* Explorar: todo lo que se puede hacer con Domix, en tarjetas. */
export default function ServiciosPage() {
  const router = useRouter();
  return (
    <>
      <div className="sb" style={{ position: 'absolute', inset: 0, overflowY: 'auto', padding: '14px 16px 104px' }}>
        <h1 style={{ font: '800 27px/1.15 Manrope,sans-serif', letterSpacing: '-.04em', margin: '0 0 16px', animation: 'dxSube .34s both' }}>Explora lo que puedes hacer con Domix</h1>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {CATALOGO.map((s, i) => (
            <div key={s.id} style={{ display: 'flex', gap: 8, padding: '16px 12px 16px 18px', borderRadius: 20, background: 'var(--sf)', animation: `dxSube .34s cubic-bezier(.2,.8,.2,1) ${i * 50}ms both` }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ font: '800 18px Manrope,sans-serif', letterSpacing: '-.02em' }}>{s.nombre}</div>
                <div style={{ font: '500 13px/1.45 Manrope,sans-serif', color: 'var(--mu)', margin: '6px 0 12px' }}>{s.corto}</div>
                <button type="button" onClick={() => router.push(`/servicios/${s.id}`)} className="dx-toque" style={{ height: 38, padding: '0 18px', borderRadius: 99, background: 'var(--bg)', font: '700 13px Manrope,sans-serif', color: 'var(--tx)' }}>Detalles</button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'space-between', flex: 'none' }}>
                <span style={{ padding: '4px 9px', borderRadius: 99, background: 'var(--green)', color: '#fff', font: '800 10px Manrope,sans-serif', letterSpacing: '.04em' }}>{s.etiqueta}</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.img} alt="" width={86} height={86} style={{ width: 86, height: 86, objectFit: 'contain' }} />
              </div>
            </div>
          ))}
        </div>
      </div>
      <BottomNav />
    </>
  );
}
