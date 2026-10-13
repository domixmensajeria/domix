'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Icon, Button } from './ui';
import { FLAG, yaInstalada } from '../lib/instalar';

/* Banner para guardar Domix en la pantalla de inicio del celular, mientras no
   exista una app en las tiendas. Muestra los pasos con dibujos según el
   teléfono (iPhone / Android) y usa el aviso nativo de instalación cuando el
   navegador lo permite. No molesta a quien ya la instaló. */

const LS = 'domix_instalar_oculto';
const TRES_DIAS = 3 * 24 * 3600 * 1000;

function detectar() {
  const ua = navigator.userAgent || '';
  const ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua);
  // Navegadores dentro de otras apps (Facebook, Instagram, TikTok…) no pueden instalar
  const enApp = /FBAN|FBAV|Instagram|TikTok|Line\/|Snapchat|Twitter/i.test(ua);
  return { plat: ios ? 'ios' : android ? 'android' : 'otro', enApp };
}

/* ---- Dibujos de cada paso ---- */
const V = { fondo: 'var(--sf)', linea: 'var(--bd)', texto: 'var(--tx)', mu: 'var(--mu)', acento: 'var(--green)' };

function Marco({ children }) {
  return (
    <svg viewBox="0 0 260 130" width="100%" style={{ display: 'block', borderRadius: 16, background: V.fondo }} role="img" aria-hidden="true">
      <style>{'@keyframes insPulso{0%{opacity:.9;r:15}100%{opacity:0;r:27}} .insPulso{animation:insPulso 1.5s ease-out infinite}'}</style>
      {children}
    </svg>
  );
}

const Foco = ({ x, y }) => (
  <g>
    <circle className="insPulso" cx={x} cy={y} r="15" fill="none" stroke={V.acento} strokeWidth="2.5" />
    <circle cx={x} cy={y} r="15" fill={V.acento} opacity=".18" />
  </g>
);

function Ilustracion({ plat, paso }) {
  if (plat === 'ios') {
    if (paso === 0) return (
      <Marco>
        <rect x="20" y="16" width="220" height="62" rx="10" fill="var(--bg)" stroke={V.linea} />
        <rect x="34" y="30" width="110" height="9" rx="4" fill={V.linea} />
        <rect x="34" y="48" width="170" height="7" rx="3" fill={V.linea} />
        <rect x="20" y="92" width="220" height="30" rx="15" fill="var(--bg)" stroke={V.linea} />
        <rect x="38" y="103" width="50" height="8" rx="4" fill={V.linea} />
        <Foco x="162" y="107" />
        <g stroke={V.texto} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><rect x="155" y="105" width="14" height="10" rx="2" /><path d="M162 108V97M158 101l4-4 4 4" /></g>
        <circle cx="205" cy="107" r="3" fill={V.mu} /><circle cx="218" cy="107" r="3" fill={V.mu} />
      </Marco>
    );
    if (paso === 1) return (
      <Marco>
        <rect x="40" y="10" width="180" height="110" rx="14" fill="var(--bg)" stroke={V.linea} />
        {[0, 1, 3].map((i) => <g key={i}><rect x="56" y={24 + i * 24} width="100" height="8" rx="4" fill={V.linea} /><circle cx="200" cy={28 + i * 24} r="5" fill={V.linea} /></g>)}
        <rect x="46" y="48" width="168" height="24" rx="8" fill={V.acento} opacity=".16" />
        <rect x="56" y="56" width="104" height="8" rx="4" fill={V.acento} />
        <g stroke={V.acento} strokeWidth="2" fill="none" strokeLinecap="round"><rect x="193" y="54" width="14" height="14" rx="3" /><path d="M200 57v8M196 61h8" /></g>
      </Marco>
    );
    return (
      <Marco>
        {[0, 1, 2, 3].map((c) => [0, 1].map((r) => {
          const esDomix = c === 1 && r === 0;
          return esDomix ? null : <rect key={`${c}${r}`} x={34 + c * 54} y={18 + r * 52} width="38" height="38" rx="10" fill={V.linea} />;
        }))}
        <rect x="88" y="18" width="38" height="38" rx="10" fill="#0a0a0a" />
        <text x="107" y="44" textAnchor="middle" fontSize="20" fontWeight="800" fill="#fff" fontFamily="Manrope,sans-serif">D</text>
        <circle cx="107" cy="37" r="26" fill="none" stroke={V.acento} strokeWidth="2.5" opacity=".7" />
        <text x="107" y="70" textAnchor="middle" fontSize="8" fontWeight="700" fill={V.texto} fontFamily="Manrope,sans-serif">Domix</text>
      </Marco>
    );
  }
  // Android / Chrome
  if (paso === 0) return (
    <Marco>
      <rect x="14" y="14" width="232" height="30" rx="15" fill="var(--bg)" stroke={V.linea} />
      <rect x="30" y="25" width="120" height="8" rx="4" fill={V.linea} />
      <Foco x="228" y="29" />
      <g fill={V.texto}><circle cx="228" cy="23" r="2.2" /><circle cx="228" cy="29" r="2.2" /><circle cx="228" cy="35" r="2.2" /></g>
      <rect x="14" y="58" width="232" height="60" rx="10" fill="var(--bg)" stroke={V.linea} />
      <rect x="30" y="74" width="110" height="9" rx="4" fill={V.linea} /><rect x="30" y="92" width="170" height="7" rx="3" fill={V.linea} />
    </Marco>
  );
  if (paso === 1) return (
    <Marco>
      <rect x="70" y="8" width="176" height="114" rx="12" fill="var(--bg)" stroke={V.linea} />
      {[0, 2, 3].map((i) => <rect key={i} x="86" y={22 + i * 22} width="96" height="8" rx="4" fill={V.linea} />)}
      <rect x="76" y="40" width="164" height="24" rx="8" fill={V.acento} opacity=".16" />
      <rect x="86" y="48" width="112" height="8" rx="4" fill={V.acento} />
      <g stroke={V.acento} strokeWidth="2" fill="none" strokeLinecap="round"><rect x="214" y="45" width="14" height="14" rx="3" /><path d="M221 48v8M217 52h8" /></g>
    </Marco>
  );
  return (
    <Marco>
      {[0, 1, 2, 3].map((c) => [0, 1].map((r) => (c === 1 && r === 0 ? null : <rect key={`${c}${r}`} x={34 + c * 54} y={18 + r * 52} width="38" height="38" rx="19" fill={V.linea} />)))}
      <circle cx="107" cy="37" r="19" fill="#0a0a0a" />
      <text x="107" y="44" textAnchor="middle" fontSize="20" fontWeight="800" fill="#fff" fontFamily="Manrope,sans-serif">D</text>
      <circle cx="107" cy="37" r="26" fill="none" stroke={V.acento} strokeWidth="2.5" opacity=".7" />
      <text x="107" y="70" textAnchor="middle" fontSize="8" fontWeight="700" fill={V.texto} fontFamily="Manrope,sans-serif">Domix</text>
    </Marco>
  );
}

const PASOS = {
  ios: [
    { t: 'Toca el botón Compartir', d: 'Es el cuadrado con una flecha hacia arriba, abajo en Safari.' },
    { t: 'Elige “Agregar a pantalla de inicio”', d: 'Desliza el menú hacia arriba si no lo ves.' },
    { t: 'Toca “Agregar”', d: 'Listo: Domix queda en tu pantalla como una app más.' },
  ],
  android: [
    { t: 'Abre el menú de Chrome', d: 'Son los tres puntos ⋮ arriba a la derecha.' },
    { t: 'Elige “Instalar app” o “Agregar a pantalla de inicio”', d: 'Confirma en el aviso que aparece.' },
    { t: 'Abre Domix desde tu pantalla', d: 'Queda con su icono, sin barra del navegador.' },
  ],
};

export default function InstalarApp() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [hoja, setHoja] = useState(false);
  const [instalando, setInstalando] = useState(false);
  const [listo, setListo] = useState(false);
  const [info, setInfo] = useState({ plat: 'android', enApp: false });
  const [tab, setTab] = useState('android');
  const [paso, setPaso] = useState(0);

  // Páginas con la barra inferior: el aviso se sube para no taparla
  const conBarra = ['/', '/pedidos', '/cuenta'].includes(pathname);

  const evaluar = () => {
    let flag = false;
    try { flag = sessionStorage.getItem(FLAG) === '1'; } catch { /* ignorar */ }
    if (!flag || yaInstalada()) return;
    let hecho = false; let oculto = 0;
    try { hecho = localStorage.getItem('domix_instalar_hecho') === '1'; oculto = Number(localStorage.getItem(LS)) || 0; } catch { /* ignorar */ }
    if (hecho || (oculto && Date.now() - oculto < TRES_DIAS)) { try { sessionStorage.removeItem(FLAG); } catch { /* ignorar */ } return; }
    const d = detectar();
    setInfo(d);
    setTab(d.plat === 'ios' ? 'ios' : 'android');
    // Un momento después de llegar al final, para que no tape lo que acaba de pasar
    setTimeout(() => { setVisible(true); try { sessionStorage.removeItem(FLAG); } catch { /* ignorar */ } }, 1100);
  };

  useEffect(() => {
    evaluar();
    window.addEventListener('dx-ofrecer-instalar', evaluar);
    const alInstalar = () => { setVisible(false); setHoja(false); setListo(true); setTimeout(() => setListo(false), 3500); };
    window.addEventListener('dx-instalada', alInstalar);
    return () => { window.removeEventListener('dx-ofrecer-instalar', evaluar); window.removeEventListener('dx-instalada', alInstalar); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const cerrar = () => {
    setVisible(false); setHoja(false);
    try { localStorage.setItem(LS, String(Date.now())); } catch { /* ignorar */ }
  };

  /* Un toque: si el navegador permite instalar, sale su confirmación y Domix queda como icono.
     Si no (iPhone, o un navegador sin esa función), se muestra cómo hacerlo en 3 pasos. */
  const instalar = async () => {
    const ev = window.__dxInstall;
    if (!ev) return setHoja(true);
    setInstalando(true);
    try {
      ev.prompt();
      const r = await ev.userChoice;
      window.__dxInstall = null;
      if (r?.outcome === 'accepted') { setVisible(false); setListo(true); setTimeout(() => setListo(false), 3500); try { localStorage.setItem('domix_instalar_hecho', '1'); } catch { /* ignorar */ } }
      else cerrar();
    } catch { setHoja(true); }
    setInstalando(false);
  };

  const pasos = PASOS[tab];
  const bottom = conBarra ? 92 : 18;

  return (
    <>
      {listo && (
        <div role="status" style={{ position: 'absolute', left: 16, right: 16, bottom, zIndex: 520, display: 'flex', alignItems: 'center', gap: 10, padding: '13px 16px', borderRadius: 18, background: 'var(--inv)', color: 'var(--invtx)', boxShadow: '0 12px 32px rgba(0,0,0,.28)', font: '700 13.5px Manrope,sans-serif', animation: 'dxSube .3s cubic-bezier(.2,.8,.2,1) both' }}>
          <Icon name="check_circle" size={20} fill color="var(--green)" /> ¡Listo! Domix quedó en tu pantalla de inicio.
        </div>
      )}

      {visible && !hoja && (
        <div style={{
          position: 'absolute', left: 12, right: 12, bottom, zIndex: 520, display: 'flex', alignItems: 'center', gap: 12,
          padding: '12px 12px 12px 14px', borderRadius: 22,
          background: 'color-mix(in srgb, var(--bg) 78%, transparent)', WebkitBackdropFilter: 'blur(18px) saturate(1.4)', backdropFilter: 'blur(18px) saturate(1.4)',
          border: '1px solid var(--bd)', boxShadow: '0 16px 40px rgba(0,0,0,.22)', animation: 'dxSube .34s cubic-bezier(.2,.8,.2,1) both',
        }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-192.png" alt="" width={44} height={44} style={{ borderRadius: 12, flex: 'none', boxShadow: '0 4px 12px rgba(0,0,0,.18)' }} />
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', font: '800 14px/1.2 Manrope,sans-serif', letterSpacing: '-.01em' }}>Lleva Domix en tu celular</span>
            <span style={{ display: 'block', font: '500 11.5px/1.35 Manrope,sans-serif', color: 'var(--mu)', marginTop: 2 }}>Pide más rápido, con un solo toque.</span>
          </span>
          <button onClick={instalar} disabled={instalando} style={{ flex: 'none', background: 'var(--green)', color: '#fff', padding: '11px 16px', borderRadius: 14, font: '800 13px Manrope,sans-serif', opacity: instalando ? 0.7 : 1 }}>
            {instalando ? '…' : 'Instalar'}
          </button>
          <button aria-label="Ahora no" onClick={cerrar} style={{ flex: 'none', width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--mu)' }}>
            <Icon name="close" size={16} />
          </button>
        </div>
      )}

      {visible && hoja && (
        <div onClick={() => setHoja(false)} style={{ position: 'absolute', inset: 0, zIndex: 530, background: 'rgba(0,0,0,.55)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxHeight: '92%', overflowY: 'auto', background: 'var(--bg)', color: 'var(--tx)', borderRadius: '26px 26px 0 0', padding: '12px 20px 26px', animation: 'dxSube .28s cubic-bezier(.2,.8,.2,1) both' }}>
            <span style={{ display: 'block', width: 38, height: 4, borderRadius: 99, background: 'var(--sf2)', margin: '0 auto 16px' }} />
            <div style={{ font: '800 20px Manrope,sans-serif', letterSpacing: '-0.03em' }}>Agrégala en 3 pasos</div>
            <div style={{ font: '500 13px/1.5 Manrope,sans-serif', color: 'var(--mu)', margin: '4px 0 14px' }}>
              {info.plat === 'ios' ? 'En iPhone, Apple solo permite agregarla desde Safari.' : 'Tu navegador no deja instalarla con un solo toque.'}
            </div>

            {info.enApp && (
              <div style={{ padding: 12, borderRadius: 14, background: 'var(--amberS)', color: 'var(--amber)', font: '600 12.5px/1.5 Manrope,sans-serif', marginBottom: 14 }}>
                Estás en el navegador de otra app. Abre <b>domixmensajeria.com</b> en {info.plat === 'ios' ? 'Safari' : 'Chrome'} para poder agregarla.
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
              {[['ios', 'iPhone'], ['android', 'Android']].map(([id, t]) => (
                <button key={id} onClick={() => { setTab(id); setPaso(0); }} style={{ flex: 1, height: 40, borderRadius: 12, font: '800 13px Manrope,sans-serif', background: tab === id ? 'var(--inv)' : 'var(--sf)', color: tab === id ? 'var(--invtx)' : 'var(--tx)' }}>{t}</button>
              ))}
            </div>

            <Ilustracion plat={tab} paso={paso} />

            <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginTop: 14 }}>
              {pasos.map((p, i) => (
                <button key={p.t} onClick={() => setPaso(i)} style={{ display: 'flex', gap: 12, textAlign: 'left', padding: 12, borderRadius: 14, background: paso === i ? 'var(--greenS)' : 'var(--sf)', alignItems: 'flex-start' }}>
                  <span style={{ width: 26, height: 26, borderRadius: '50%', background: paso === i ? 'var(--green)' : 'var(--bg)', color: paso === i ? '#fff' : 'var(--tx)', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 12.5px Manrope,sans-serif', flex: 'none' }}>{i + 1}</span>
                  <span>
                    <span style={{ display: 'block', font: '800 13.5px Manrope,sans-serif' }}>{p.t}</span>
                    <span style={{ display: 'block', font: '500 12px/1.45 Manrope,sans-serif', color: 'var(--mu)', marginTop: 2 }}>{p.d}</span>
                  </span>
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginTop: 16 }}>
              <Button variant="soft" onClick={() => setHoja(false)}>Entendido</Button>
              <button onClick={cerrar} style={{ font: '700 12.5px Manrope,sans-serif', color: 'var(--mu)', padding: 8 }}>No mostrar de nuevo por unos días</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
