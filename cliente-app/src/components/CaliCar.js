'use client';

/* Carro visto desde arriba para elegir puesto. Diseño fiel al de Turapp:
   carrocería clara, parabrisas con degradado, cabina blanca, el conductor a la izquierda,
   el puesto 1 (adelante) a la derecha y los puestos 2-4 atrás, con la placa en una píldora.
   Si la salida tiene más de 4 puestos, los extra van en una fila debajo. */


function colores(estado) {
  if (estado === 'ocupado') return { bg: '#ECECEA', borde: 'transparent', tx: '#B4B4AE' };
  if (estado === 'elegido') return { bg: '#0B0B0B', borde: '#0B0B0B', tx: '#FFFFFF' };
  return { bg: '#F4F4F2', borde: 'rgba(0,0,0,.07)', tx: '#111111' };
}

function Asiento({ n, estado, onClick, style, radio, etiqueta, ancho }) {
  const c = colores(estado);
  const elegido = estado === 'elegido';
  return (
    <div style={{ position: 'absolute', ...style }}>
      {elegido && <div style={{ position: 'absolute', inset: -6, borderRadius: radio + 6, border: '2px solid rgba(0,0,0,0.22)', animation: 'caliPulso 2s infinite ease-out' }} />}
      <button
        type="button"
        aria-label={`Puesto ${n}: ${estado === 'libre' ? 'libre' : estado}`}
        onClick={() => (estado === 'libre' || elegido) && onClick?.(n)}
        style={{
          position: 'absolute', inset: 0, borderRadius: radio, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          font: '800 18px Manrope,sans-serif', border: '2px solid', transition: 'all 0.2s ease', zIndex: 2, cursor: estado === 'ocupado' ? 'default' : 'pointer',
          background: c.bg, borderColor: c.borde, color: c.tx,
          boxShadow: elegido ? '0 10px 22px rgba(0,0,0,0.28)' : estado === 'ocupado' ? 'none' : '0 3px 10px rgba(0,0,0,0.05)',
          transform: elegido ? 'scale(1.04)' : 'none',
        }}
      >
        <div style={{ width: ancho, height: 6, background: 'currentColor', borderRadius: 3, marginBottom: 8, opacity: 0.5 }} />
        {estado === 'ocupado' ? <span style={{ fontSize: 15 }}>×</span> : n}
        {etiqueta && <span style={{ fontSize: 10, marginTop: 2 }}>{etiqueta}</span>}
      </button>
    </div>
  );
}

export default function CaliCar({ total = 4, ocupados = [], elegido = null, onElegir, placa, modelo }) {
  const estadoDe = (n) => (ocupados.includes(n) ? 'ocupado' : elegido === n ? 'elegido' : 'libre');
  const traseros = [2, 3, 4].filter((n) => n <= total);
  const extra = Array.from({ length: Math.max(0, total - 4) }, (_, i) => i + 5);

  return (
    <div style={{ width: 260, height: 480, position: 'relative', margin: '0 auto' }}>
      <style>{'@keyframes caliPulso{0%{opacity:.9;transform:scale(1)}100%{opacity:0;transform:scale(1.16)}}'}</style>

      {/* Llantas */}
      {[{ top: 70, left: -6 }, { top: 70, right: -6 }, { bottom: 70, left: -6 }, { bottom: 70, right: -6 }].map((p, i) => (
        <div key={i} style={{ position: 'absolute', width: 20, height: 45, background: '#444', borderRadius: 8, ...p }} />
      ))}

      {/* Carrocería */}
      <div style={{ position: 'absolute', inset: 0, background: '#f8f9fa', borderRadius: '100px 100px 80px 80px', boxShadow: '0 20px 40px rgba(0,0,0,0.06), inset 0 0 20px rgba(0,0,0,0.02)', border: '1px solid #eaeae8', overflow: 'hidden' }}>
        {/* Parabrisas y vidrio trasero */}
        <div style={{ position: 'absolute', top: 40, left: 20, right: 20, height: 60, background: 'linear-gradient(180deg, #e0e4e8 0%, #d0d4d8 100%)', borderRadius: '40px 40px 10px 10px' }} />
        <div style={{ position: 'absolute', bottom: 30, left: 30, right: 30, height: 30, background: 'linear-gradient(180deg, #d0d4d8 0%, #e0e4e8 100%)', borderRadius: '10px 10px 40px 40px' }} />

        {/* Cabina */}
        <div style={{ position: 'absolute', top: 120, bottom: 80, left: 16, right: 16, background: '#fff', borderRadius: 40, boxShadow: 'inset 0 4px 10px rgba(0,0,0,0.02)' }}>
          {/* Conductor */}
          <div style={{ position: 'absolute', top: 24, left: 16, width: 80, height: 80, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ width: 40, height: 6, background: '#ccc', borderRadius: 3, marginBottom: 8 }} />
            <div style={{ width: 32, height: 32, background: '#eaeae8', borderRadius: 8, marginBottom: 8 }} />
            <div style={{ font: '800 10px Manrope,sans-serif', color: '#888' }}>CONDUCTOR</div>
          </div>

          {/* Puesto 1 (adelante) */}
          {total >= 1 && <Asiento n={1} estado={estadoDe(1)} onClick={onElegir} radio={20} ancho={32} etiqueta="ADELANTE" style={{ top: 24, right: 16, width: 80, height: 80 }} />}

          {/* Línea divisoria */}
          <div style={{ position: 'absolute', top: 140, left: 16, right: 16, height: 2, background: '#f4f4f3' }} />

          {/* Puestos traseros */}
          {traseros.map((n, idx) => (
            <Asiento key={n} n={n} estado={estadoDe(n)} onClick={onElegir} radio={16} ancho={24} style={{ top: 160, left: 16 + idx * 68, width: 60, height: 80 }} />
          ))}
        </div>
      </div>

      {/* Placa */}
      {placa && (
        <div style={{ position: 'absolute', bottom: -20, left: '50%', transform: 'translateX(-50%)', background: '#fff', borderRadius: 99, padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 8px 24px rgba(0,0,0,0.08)', zIndex: 10, border: '1px solid #eaeae8', whiteSpace: 'nowrap' }}>
          <div style={{ font: '800 12px Manrope,sans-serif', color: '#111', letterSpacing: '0.05em' }}>{placa}</div>
          {modelo && <><div style={{ width: 1, height: 12, background: '#eaeae8' }} /><div style={{ font: '600 12px Manrope,sans-serif', color: '#666' }}>{modelo}</div></>}
        </div>
      )}

      {/* Puestos extra (más de 4) */}
      {extra.length > 0 && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 510, display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
          {extra.map((n) => {
            const e = estadoDe(n); const c = colores(e);
            return (
              <button key={n} type="button" onClick={() => (e === 'libre' || e === 'elegido') && onElegir?.(n)}
                style={{ width: 58, height: 58, borderRadius: 14, background: c.bg, border: `2px solid ${c.borde}`, color: c.tx, font: '800 16px Manrope,sans-serif' }}>{n}</button>
            );
          })}
        </div>
      )}
    </div>
  );
}
