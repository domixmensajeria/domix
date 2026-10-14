'use client';

/* Carro visto desde arriba para elegir puesto (Material Design 3).
   Diseño compacto optimizado para móviles: cabe completo en la pantalla sin hacer scroll.
   Cabina blanca, conductor a la izquierda, puesto 1 (adelante) a la derecha,
   y puestos traseros en fila con feedback táctil. */

function colores(estado) {
  if (estado === 'ocupado') return { bg: '#EFEFEF', borde: 'transparent', tx: '#A3A3A3' };
  if (estado === 'elegido') return { bg: '#0F8A6D', borde: '#0F8A6D', tx: '#FFFFFF' };
  return { bg: '#F8F9FA', borde: 'rgba(0,0,0,0.08)', tx: '#1E293B' };
}

function Asiento({ n, estado, onClick, style, radio = 14, etiqueta, ancho = 22 }) {
  const c = colores(estado);
  const elegido = estado === 'elegido';
  return (
    <div style={{ position: 'absolute', ...style }}>
      {elegido && (
        <div
          style={{
            position: 'absolute',
            inset: -4,
            borderRadius: radio + 4,
            border: '2px solid rgba(15,138,109,0.35)',
            animation: 'caliPulso 2s infinite ease-out',
          }}
        />
      )}
      <button
        type="button"
        aria-label={`Puesto ${n}: ${estado === 'libre' ? 'disponible' : estado}`}
        onClick={() => (estado === 'libre' || elegido) && onClick?.(n)}
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: radio,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          font: '800 16px Manrope, sans-serif',
          border: '1.5px solid',
          transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          zIndex: 2,
          cursor: estado === 'ocupado' ? 'not-allowed' : 'pointer',
          background: c.bg,
          borderColor: c.borde,
          color: c.tx,
          boxShadow: elegido
            ? '0 6px 18px rgba(15,138,109,0.35)'
            : estado === 'ocupado'
            ? 'none'
            : '0 2px 6px rgba(0,0,0,0.03)',
          transform: elegido ? 'scale(1.05)' : 'none',
        }}
      >
        <div style={{ width: ancho, height: 4, background: 'currentColor', borderRadius: 2, marginBottom: 5, opacity: 0.4 }} />
        {estado === 'ocupado' ? <span style={{ fontSize: 13, fontWeight: 700 }}>✕</span> : n}
        {etiqueta && <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.04em', marginTop: 1, opacity: 0.85 }}>{etiqueta}</span>}
      </button>
    </div>
  );
}

export default function CaliCar({ total = 4, ocupados = [], elegido = null, onElegir, placa, modelo }) {
  const estadoDe = (n) => (ocupados.includes(n) ? 'ocupado' : elegido === n ? 'elegido' : 'libre');
  const traseros = [2, 3, 4].filter((n) => n <= total);
  const extra = Array.from({ length: Math.max(0, total - 4) }, (_, i) => i + 5);

  return (
    <div style={{ width: 230, height: 320, position: 'relative', margin: '0 auto', userSelect: 'none' }}>
      <style>{'@keyframes caliPulso{0%{opacity:.9;transform:scale(1)}100%{opacity:0;transform:scale(1.18)}}'}</style>

      {/* Llantas estilizadas */}
      {[
        { top: 40, left: -5 },
        { top: 40, right: -5 },
        { bottom: 40, left: -5 },
        { bottom: 40, right: -5 },
      ].map((p, i) => (
        <div key={i} style={{ position: 'absolute', width: 14, height: 34, background: '#334155', borderRadius: 6, zIndex: 0, ...p }} />
      ))}

      {/* Carrocería aerodinámica M3 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, #F8FAFC 0%, #EEF2F6 100%)',
          borderRadius: '70px 70px 55px 55px',
          boxShadow: '0 12px 28px rgba(0,0,0,0.05), inset 0 1px 0 rgba(255,255,255,0.8)',
          border: '1px solid #E2E8F0',
          overflow: 'hidden',
          zIndex: 1,
        }}
      >
        {/* Parabrisas frontal */}
        <div
          style={{
            position: 'absolute',
            top: 22,
            left: 20,
            right: 20,
            height: 42,
            background: 'linear-gradient(180deg, #CBD5E1 0%, #94A3B8 100%)',
            borderRadius: '30px 30px 8px 8px',
            opacity: 0.7,
          }}
        />

        {/* Vidrio trasero */}
        <div
          style={{
            position: 'absolute',
            bottom: 20,
            left: 26,
            right: 26,
            height: 22,
            background: 'linear-gradient(180deg, #94A3B8 0%, #CBD5E1 100%)',
            borderRadius: '6px 6px 26px 26px',
            opacity: 0.7,
          }}
        />

        {/* Cabina de pasajeros */}
        <div
          style={{
            position: 'absolute',
            top: 74,
            bottom: 48,
            left: 12,
            right: 12,
            background: '#FFFFFF',
            borderRadius: 28,
            boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
            border: '1px solid #F1F5F9',
          }}
        >
          {/* Conductor */}
          <div
            style={{
              position: 'absolute',
              top: 10,
              left: 12,
              width: 58,
              height: 56,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#F8FAFC',
              borderRadius: 14,
              border: '1px dashed #CBD5E1',
            }}
          >
            {/* Volante */}
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2" style={{ marginBottom: 3 }}>
              <circle cx="12" cy="12" r="9" />
              <path d="M12 3v9M3 12h9M18.36 18.36l-6.36-6.36" />
            </svg>
            <div style={{ font: '800 9px Manrope, sans-serif', color: '#64748B', letterSpacing: '0.04em' }}>CONDUCTOR</div>
          </div>

          {/* Puesto 1 (Adelante) */}
          {total >= 1 && (
            <Asiento
              n={1}
              estado={estadoDe(1)}
              onClick={onElegir}
              radio={14}
              ancho={24}
              etiqueta="ADELANTE"
              style={{ top: 10, right: 12, width: 58, height: 56 }}
            />
          )}

          {/* Línea divisoria cabina */}
          <div style={{ position: 'absolute', top: 74, left: 14, right: 14, height: 1.5, background: '#F1F5F9' }} />

          {/* Puestos traseros (2, 3, 4) */}
          {traseros.map((n, idx) => (
            <Asiento
              key={n}
              n={n}
              estado={estadoDe(n)}
              onClick={onElegir}
              radio={12}
              ancho={18}
              style={{ top: 82, left: 10 + idx * 62, width: 52, height: 58 }}
            />
          ))}
        </div>
      </div>

      {/* Placa y modelo flotante (Material 3 Chip) */}
      {placa && (
        <div
          style={{
            position: 'absolute',
            bottom: -10,
            left: '50%',
            transform: 'translateX(-50%)',
            background: '#FFFFFF',
            borderRadius: 99,
            padding: '4px 12px',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
            zIndex: 10,
            border: '1px solid #E2E8F0',
            whiteSpace: 'nowrap',
          }}
        >
          <div style={{ font: '800 11px Manrope, sans-serif', color: '#0F172A', letterSpacing: '0.05em' }}>{placa}</div>
          {modelo && (
            <>
              <div style={{ width: 1, height: 10, background: '#CBD5E1' }} />
              <div style={{ font: '600 10.5px Manrope, sans-serif', color: '#64748B' }}>{modelo}</div>
            </>
          )}
        </div>
      )}

      {/* Puestos extra (más de 4) si aplican */}
      {extra.length > 0 && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 340, display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
          {extra.map((n) => {
            const e = estadoDe(n);
            const c = colores(e);
            return (
              <button
                key={n}
                type="button"
                onClick={() => (e === 'libre' || e === 'elegido') && onElegir?.(n)}
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  background: c.bg,
                  border: `1.5px solid ${c.borde}`,
                  color: c.tx,
                  font: '800 15px Manrope, sans-serif',
                }}
              >
                {n}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
