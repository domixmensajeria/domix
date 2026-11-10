'use client';

import Link from 'next/link';
import { CATALOGO } from '../../lib/catalogo';
import { Icon } from '../../components/ui';

const WHATSAPP_NEGOCIO = 'https://wa.me/573157924906?text=' + encodeURIComponent('Hola Domix, tengo un negocio y quiero que ustedes sean mi domiciliario.');

/* Explorar: todo lo que se puede hacer con Domix, en tarjetas. */
export default function ServiciosPage() {
  return (
    <div className="sb" style={{ position: 'absolute', inset: 0, overflowY: 'auto', padding: 'max(14px, env(safe-area-inset-top, 0px)) 16px calc(96px + env(safe-area-inset-bottom, 0px))' }}>
      <h1 style={{ font: '800 27px/1.15 Manrope,sans-serif', letterSpacing: '-.04em', margin: '0 0 16px', animation: 'dxSube .18s both' }}>
        Explora lo que puedes hacer con Domix
      </h1>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {CATALOGO.map((s, i) => (
          <div
            key={s.id}
            style={{
              display: 'flex', gap: 8, padding: '16px 12px 16px 18px', borderRadius: 20,
              background: 'var(--sf)', animation: `dxSube .18s cubic-bezier(.2,.8,.2,1) ${i * 20}ms both`,
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ font: '800 18px Manrope,sans-serif', letterSpacing: '-.02em' }}>{s.nombre}</div>
              <div style={{ font: '500 13px/1.45 Manrope,sans-serif', color: 'var(--mu)', margin: '6px 0 12px' }}>{s.corto}</div>
              <Link
                href={`/servicios/${s.id}`}
                prefetch={true}
                className="dx-toque"
                style={{
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  height: 38, padding: '0 18px', borderRadius: 99, background: 'var(--bg)',
                  font: '700 13px Manrope,sans-serif', color: 'var(--tx)', textDecoration: 'none',
                }}
              >
                Detalles
              </Link>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'space-between', flex: 'none' }}>
              <span style={{ padding: '4px 9px', borderRadius: 99, background: 'var(--green)', color: '#fff', font: '800 10px Manrope,sans-serif', letterSpacing: '.04em' }}>{s.etiqueta}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.img} alt={s.nombre} width={86} height={86} style={{ width: 86, height: 86, objectFit: 'contain' }} />
            </div>
          </div>
        ))}
      </div>

      {/* Para negocios y tiendas virtuales */}
      <div style={{ marginTop: 14, padding: '18px 18px 16px', borderRadius: 22, background: 'var(--inv)', color: 'var(--invtx)' }}>
        <div style={{ font: '800 10.5px Manrope,sans-serif', letterSpacing: '.12em', opacity: 0.65 }}>PARA TU NEGOCIO</div>
        <div style={{ font: '800 20px/1.2 Manrope,sans-serif', letterSpacing: '-.03em', margin: '6px 0 6px' }}>¿Tienes una tienda virtual y no tienes domiciliario?</div>
        <div style={{ font: '500 13px/1.5 Manrope,sans-serif', opacity: 0.75 }}>Nosotros somos tu domiciliario. Tú vendes, nosotros recogemos y entregamos, tú cobras.</div>
        <a href={WHATSAPP_NEGOCIO} target="_blank" rel="noreferrer" className="dx-toque" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, height: 46, marginTop: 14, borderRadius: 99, background: 'var(--green)', color: '#fff', font: '800 14px Manrope,sans-serif', textDecoration: 'none' }}>
          <Icon name="chat" size={18} fill color="#fff" /> Hablar con Domix
        </a>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-around', margin: '20px 0 6px', textAlign: 'center' }}>
        {[['verified_user', 'Confiables', 'Tu envío en buenas manos'], ['bolt', 'Rápidos', 'Entregas oportunas'], ['location_on', 'Locales', 'Conocemos cada rincón']].map(([ic, t, d]) => (
          <div key={t} style={{ flex: 1 }}>
            <Icon name={ic} size={22} fill color="var(--green)" />
            <div style={{ font: '800 12.5px Manrope,sans-serif', marginTop: 4 }}>{t}</div>
            <div style={{ font: '500 11px/1.35 Manrope,sans-serif', color: 'var(--mu)', marginTop: 1 }}>{d}</div>
          </div>
        ))}
      </div>
      <div style={{ textAlign: 'center', font: '500 11.5px Manrope,sans-serif', color: 'var(--mu)', marginTop: 10 }}>Cobertura en Buenaventura y zonas aledañas</div>
    </div>
  );
}
