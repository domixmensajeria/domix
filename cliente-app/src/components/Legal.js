'use client';

import { useRouter } from 'next/navigation';
import BottomNav from './BottomNav';
import { TopBack } from './ui';

/* Página de texto legal (términos, privacidad). */
export default function Legal({ titulo, actualizado, secciones }) {
  const router = useRouter();
  return (
    <>
      <div className="sb" style={{ position: 'absolute', inset: 0, overflowY: 'auto', padding: '0 0 110px' }}>
        <TopBack title={titulo} onBack={() => (window.history.length > 1 ? router.back() : router.push('/cuenta'))} />
        <div style={{ padding: '0 18px' }}>
          <div style={{ font: '500 12px Manrope,sans-serif', color: 'var(--mu)', marginBottom: 14 }}>Última actualización: {actualizado}</div>
          {secciones.map((s) => (
            <section key={s.t} style={{ marginBottom: 18 }}>
              <h2 style={{ font: '800 15px Manrope,sans-serif', letterSpacing: '-.01em', margin: '0 0 6px' }}>{s.t}</h2>
              {s.p.map((x, i) => (
                <p key={i} style={{ font: '500 13.5px/1.6 Manrope,sans-serif', color: 'var(--tx)', margin: '0 0 8px' }}>{x}</p>
              ))}
              {s.l && (
                <ul style={{ margin: '0 0 8px', paddingLeft: 18 }}>
                  {s.l.map((x) => <li key={x} style={{ font: '500 13.5px/1.6 Manrope,sans-serif', marginBottom: 3 }}>{x}</li>)}
                </ul>
              )}
            </section>
          ))}
        </div>
      </div>
      <BottomNav />
    </>
  );
}
