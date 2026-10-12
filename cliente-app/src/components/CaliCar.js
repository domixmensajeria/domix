'use client';

/* Carro visto desde arriba para elegir puesto (adaptado del de Turapp).
   Los puestos 1 (adelante) y 2-4 (atrás) son clicables si están libres.
   Si la salida tiene más de 4 puestos, los extra van en una fila adicional. */

const POS = {
  1: { left: 170, top: 150, w: 78, h: 88 },
  2: { left: 32, top: 284, w: 70, h: 88 },
  3: { left: 115, top: 284, w: 70, h: 88 },
  4: { left: 198, top: 284, w: 70, h: 88 },
};

const ESTADOS = {
  libre: { bg: 'var(--bg)', border: '2px solid var(--green)', tx: 'var(--green)', badge: 'var(--greenS)', shadow: '0 3px 12px rgba(0,0,0,.09)' },
  elegido: { bg: 'var(--inv)', border: '2px solid var(--inv)', tx: 'var(--invtx)', badge: 'rgba(255,255,255,.18)', shadow: '0 8px 22px rgba(0,0,0,.28)' },
  ocupado: { bg: 'var(--redS)', border: '2px solid transparent', tx: 'var(--red)', badge: 'rgba(200,64,47,.16)', shadow: 'none' },
  conductor: { bg: 'var(--sf2)', border: '2px solid transparent', tx: 'var(--mu)', badge: 'rgba(0,0,0,.06)', shadow: 'none' },
};

function Asiento({ n, pos, estado, onClick, etiqueta }) {
  const S = ESTADOS[estado];
  const clicable = estado === 'libre' || estado === 'elegido';
  return (
    <button
      type="button"
      aria-label={`Puesto ${n}: ${estado}`}
      onClick={() => clicable && onClick?.(n)}
      style={{
        position: 'absolute', left: pos.left, top: pos.top, width: pos.w, height: pos.h,
        borderRadius: '16px 16px 11px 11px', background: S.bg, border: S.border, boxShadow: S.shadow,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 5, padding: 0,
        transform: estado === 'elegido' ? 'scale(1.05)' : 'scale(1)',
        transition: 'transform .26s cubic-bezier(.2,.8,.2,1),background .22s ease,box-shadow .26s ease',
        cursor: clicable ? 'pointer' : 'default',
      }}
    >
      <span style={{ position: 'absolute', left: '50%', top: 7, transform: 'translateX(-50%)', width: Math.round(pos.w * 0.52), height: 7, borderRadius: 5, background: S.tx, opacity: 0.45 }} />
      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: 26, height: 26, padding: '0 7px', borderRadius: 9, background: S.badge, color: S.tx, font: '800 13px/1 Manrope,sans-serif', marginTop: 6 }}>
        {estado === 'elegido' ? '✓' : etiqueta || n}
      </span>
      {estado === 'ocupado' && <span style={{ font: '700 9.5px Manrope,sans-serif', letterSpacing: '.05em', color: S.tx }}>OCUPADO</span>}
      {estado === 'elegido' && <span style={{ position: 'absolute', inset: -5, borderRadius: 19, border: '2px solid var(--green)', pointerEvents: 'none', animation: 'caliAnillo 1.7s ease-out infinite' }} />}
    </button>
  );
}

export default function CaliCar({ total = 4, ocupados = [], elegido = null, onElegir, placa, modelo }) {
  const estadoDe = (n) => (ocupados.includes(n) ? 'ocupado' : elegido === n ? 'elegido' : 'libre');
  const principales = [1, 2, 3, 4].filter((n) => n <= total);
  const extra = Array.from({ length: Math.max(0, total - 4) }, (_, i) => i + 5);

  return (
    <div style={{ position: 'relative', width: 300, height: 452, margin: '0 auto' }}>
      <style>{'@keyframes caliAnillo{0%{opacity:.9;transform:scale(1)}100%{opacity:0;transform:scale(1.18)}}'}</style>

      {/* Llantas */}
      {[{ l: 2, t: 120 }, { r: 2, t: 120 }, { l: 2, t: 318 }, { r: 2, t: 318 }].map((p, i) => (
        <div key={i} style={{ position: 'absolute', left: p.l, right: p.r, top: p.t, width: 16, height: 56, borderRadius: 6, background: 'var(--tx)', opacity: 0.82 }} />
      ))}

      {/* Carrocería */}
      <div style={{ position: 'absolute', left: 18, top: 0, width: 264, height: 452, borderRadius: '76px 76px 52px 52px', background: 'linear-gradient(160deg,var(--sf) 0%,var(--sf2) 46%,var(--sf) 100%)', boxShadow: '0 22px 48px rgba(0,0,0,.16),inset 0 1px 0 rgba(255,255,255,.5)' }} />
      <div style={{ position: 'absolute', left: 18, top: 0, width: 264, height: 452, borderRadius: '76px 76px 52px 52px', border: '1.5px solid var(--bd)', pointerEvents: 'none' }} />
      {/* Vidrios */}
      <div style={{ position: 'absolute', left: 34, top: 8, width: 232, height: 74, borderRadius: '64px 64px 26px 26px', background: 'var(--bd2)' }} />
      <div style={{ position: 'absolute', left: 34, top: 86, width: 232, height: 34, borderRadius: '34px 34px 10px 10px', background: 'linear-gradient(180deg,rgba(120,150,170,.42),rgba(120,150,170,.18))', border: '1px solid var(--bd2)' }} />
      <div style={{ position: 'absolute', left: 34, top: 394, width: 232, height: 30, borderRadius: '10px 10px 40px 40px', background: 'linear-gradient(0deg,rgba(120,150,170,.36),rgba(120,150,170,.14))', border: '1px solid var(--bd2)' }} />
      {/* Faros y espejos */}
      <div style={{ position: 'absolute', left: 44, top: 20, width: 44, height: 13, borderRadius: 7, background: 'var(--tx)', opacity: 0.5 }} />
      <div style={{ position: 'absolute', right: 44, top: 20, width: 44, height: 13, borderRadius: 7, background: 'var(--tx)', opacity: 0.5 }} />
      <div style={{ position: 'absolute', left: 6, top: 96, width: 26, height: 14, borderRadius: 5, background: 'var(--tx)', opacity: 0.7 }} />
      <div style={{ position: 'absolute', right: 6, top: 96, width: 26, height: 14, borderRadius: 5, background: 'var(--tx)', opacity: 0.7 }} />
      <div style={{ position: 'absolute', left: 32, top: 236, width: 236, height: 1.5, background: 'var(--bd)', opacity: 0.7 }} />

      {/* Conductor */}
      <div style={{ position: 'absolute', left: 52, top: 150, width: 78, height: 88, borderRadius: '16px 16px 11px 11px', background: ESTADOS.conductor.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ position: 'absolute', left: '50%', top: 7, transform: 'translateX(-50%)', width: 40, height: 7, borderRadius: 5, background: ESTADOS.conductor.tx, opacity: 0.45 }} />
        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: 26, height: 26, padding: '0 7px', borderRadius: 9, background: ESTADOS.conductor.badge, color: ESTADOS.conductor.tx, font: '800 13px/1 Manrope,sans-serif', marginTop: 6 }}>C</span>
      </div>

      {principales.map((n) => (
        <Asiento key={n} n={n} pos={POS[n]} estado={estadoDe(n)} onClick={onElegir} etiqueta={n === 1 ? '1' : undefined} />
      ))}

      {/* Puesto 1 = adelante */}
      {total >= 1 && <div style={{ position: 'absolute', left: 170, top: 240, width: 78, textAlign: 'center', font: '700 9px Manrope,sans-serif', letterSpacing: '.06em', color: 'var(--mu)' }}>ADELANTE</div>}

      {placa && (
        <div style={{ position: 'absolute', left: '50%', bottom: -4, transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', gap: 7, padding: '6px 12px', borderRadius: 9, background: 'var(--bg)', boxShadow: 'var(--sh)', whiteSpace: 'nowrap' }}>
          <span style={{ font: "600 12.5px/1 'IBM Plex Mono',monospace", letterSpacing: '.08em' }}>{placa}</span>
          {modelo && <><span style={{ width: 1, height: 12, background: 'var(--bd)' }} /><span style={{ font: '600 11px Manrope,sans-serif', color: 'var(--mu)' }}>{modelo}</span></>}
        </div>
      )}

      {extra.length > 0 && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 470, display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
          {extra.map((n) => {
            const e = estadoDe(n);
            const S = ESTADOS[e];
            return (
              <button key={n} type="button" onClick={() => (e === 'libre' || e === 'elegido') && onElegir?.(n)}
                style={{ width: 58, height: 58, borderRadius: 14, background: S.bg, border: S.border, color: S.tx, font: '800 15px Manrope,sans-serif' }}>
                {e === 'elegido' ? '✓' : n}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
