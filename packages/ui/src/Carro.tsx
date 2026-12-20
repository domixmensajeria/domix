import { useId, type CSSProperties } from 'react';
import styles from './Carro.module.css';

interface Puesto {
  n: number;
  x: number;
  y: number;
  w: number;
}

const ALTO_ASIENTO = 92;

/** Conductor y puesto 1 adelante; atrás, filas de tres. */
function distribuir(total: number): { puestos: Puesto[]; filas: number } {
  const atras = Math.max(0, total - 1);
  const filas = Math.max(1, Math.ceil(atras / 3));
  const puestos: Puesto[] = total >= 1 ? [{ n: 1, x: 168, y: 236, w: 72 }] : [];
  for (let i = 0; i < atras; i++) {
    puestos.push({ n: i + 2, x: 77 + (i % 3) * 57, y: 366 + Math.floor(i / 3) * 112, w: 52 });
  }
  return { puestos, filas };
}

function Asiento({
  x,
  y,
  w,
  cuero,
  piel,
}: {
  x: number;
  y: number;
  w: number;
  cuero: string;
  piel: string;
}) {
  const h = ALTO_ASIENTO;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="1" y="5" width={w - 2} height={h - 8} rx="13" fill="#000" opacity="0.45" />
      <rect x="0" y="0" width={w} height={h - 30} rx="12" fill={`url(#${piel})`} />
      <rect x="0" y="4" width="8" height={h - 38} rx="4" fill="#fff" opacity="0.07" />
      <rect x={w - 8} y="4" width="8" height={h - 38} rx="4" fill="#000" opacity="0.22" />
      <path
        d={`M${w * 0.33} 8V${h - 40}M${w * 0.67} 8V${h - 40}`}
        stroke="#000"
        strokeOpacity="0.28"
        strokeWidth="1"
        strokeDasharray="2.4 2"
      />
      <path d={`M9 20H${w - 9}M9 34H${w - 9}`} stroke="#000" strokeOpacity="0.16" strokeWidth="1" />
      <rect x="-2" y={h - 40} width={w + 4} height="26" rx="11" fill={`url(#${cuero})`} />
      <path
        d={`M8 ${h - 35}H${w - 8}`}
        stroke="#fff"
        strokeOpacity="0.22"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <rect
        x={w / 2 - 14}
        y={h - 17}
        width="28"
        height="13"
        rx="6.5"
        fill={`url(#${cuero})`}
        stroke="#000"
        strokeOpacity="0.3"
      />
    </g>
  );
}

/** Carro visto desde arriba, sin techo. El puesto elegido se enciende. */
export function Carro({
  total = 4,
  ocupados = [],
  elegido = null,
  encendidos = [],
  onElegir,
  luces = true,
  recorte = false,
}: {
  total?: number;
  ocupados?: number[];
  elegido?: number | null;
  /** Puestos que se muestran con luz, además del elegido (los ya reservados, para el conductor). */
  encendidos?: number[];
  onElegir?: (n: number | null) => void;
  luces?: boolean;
  /** Acerca la cabina y deja que las puntas salgan del marco: puestos grandes para el dedo. */
  recorte?: boolean;
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const { puestos, filas } = distribuir(total);
  const extra = (filas - 1) * 112;
  // Doble cabina: hasta cuatro puestos lleva platón; con más filas es una camioneta cerrada.
  const platon = filas === 1 ? 118 : 0;
  const cab = 650 + extra;
  const alto = cab + platon;
  const g = (n: string) => `${id}${n}`;
  const u = (n: string) => `url(#${id}${n})`;
  const carroceria = `M160 16C216 16 250 22 262 46C269 62 271 100 272 150L274 ${alto - 110}C274 ${alto - 62} 271 ${alto - 40} 256 ${alto - 30}C232 ${alto - 22} 88 ${alto - 22} 64 ${alto - 30}C49 ${alto - 40} 46 ${alto - 62} 46 ${alto - 110}L48 150C49 100 51 62 58 46C70 22 104 16 160 16Z`;
  const sel = puestos.find((p) => p.n === elegido) ?? null;

  return (
    <div
      className={styles.escena}
      data-elegido={sel ? true : undefined}
      data-recorte={recorte || undefined}
    >
      <i className={styles.aro} aria-hidden="true" />
      <i className={styles.aro} aria-hidden="true" />
      <div
        className={styles.carro}
        style={{ aspectRatio: `320 / ${alto}`, '--prop': alto / 320 } as CSSProperties}
      >
        <svg viewBox={`0 0 320 ${alto}`} aria-hidden="true">
          <defs>
            <linearGradient id={g('lata')} x1="0" x2="1">
              <stop offset="0" stopColor="#9ba1a8" />
              <stop offset="0.05" stopColor="#d5d9dd" />
              <stop offset="0.14" stopColor="#ffffff" />
              <stop offset="0.34" stopColor="#eef0f2" />
              <stop offset="0.5" stopColor="#ffffff" />
              <stop offset="0.66" stopColor="#eceef0" />
              <stop offset="0.86" stopColor="#fdfdfd" />
              <stop offset="0.95" stopColor="#cfd4d9" />
              <stop offset="1" stopColor="#8b9198" />
            </linearGradient>
            <linearGradient id={g('sombra')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#0a0e14" stopOpacity="0.22" />
              <stop offset="0.07" stopColor="#0a0e14" stopOpacity="0" />
              <stop offset="0.9" stopColor="#0a0e14" stopOpacity="0" />
              <stop offset="1" stopColor="#0a0e14" stopOpacity="0.3" />
            </linearGradient>
            <linearGradient id={g('vidrio')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#223040" />
              <stop offset="0.42" stopColor="#0c131c" />
              <stop offset="0.5" stopColor="#4d6176" />
              <stop offset="0.57" stopColor="#101924" />
              <stop offset="1" stopColor="#070b11" />
            </linearGradient>
            <radialGradient id={g('piso')} cx="0.5" cy="0.4" r="0.75">
              <stop offset="0" stopColor="#262c35" />
              <stop offset="1" stopColor="#0b0e13" />
            </radialGradient>
            <linearGradient id={g('cojin')} x1="0" y1="0" x2="0.3" y2="1">
              <stop offset="0" stopColor="#e9dcc6" />
              <stop offset="1" stopColor="#b9a382" />
            </linearGradient>
            <linearGradient id={g('espaldar')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f5ecdc" />
              <stop offset="1" stopColor="#a8916f" />
            </linearGradient>
            <linearGradient id={g('cojinNo')} x1="0" y1="0" x2="0.3" y2="1">
              <stop offset="0" stopColor="#3a414c" />
              <stop offset="1" stopColor="#222831" />
            </linearGradient>
            <linearGradient id={g('espaldarNo')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#4a525e" />
              <stop offset="1" stopColor="#1f252d" />
            </linearGradient>
            <linearGradient id={g('cojinSi')} x1="0" y1="0" x2="0.3" y2="1">
              <stop offset="0" stopColor="#f1ffd6" />
              <stop offset="1" stopColor="#a9d15f" />
            </linearGradient>
            <linearGradient id={g('espaldarSi')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fbfff0" />
              <stop offset="1" stopColor="#86b843" />
            </linearGradient>
            <linearGradient id={g('faro')} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor="#fff6dc" stopOpacity="0.5" />
              <stop offset="1" stopColor="#fff6dc" stopOpacity="0" />
            </linearGradient>
            <filter id={g('brillo')} x="-120%" y="-120%" width="340%" height="340%">
              <feGaussianBlur stdDeviation="13" />
            </filter>
          </defs>

          {luces ? (
            <g className={styles.faros}>
              <path d="M82 46L20 -70H122L104 40Z" fill={u('faro')} />
              <path d="M238 46L300 -70H198L216 40Z" fill={u('faro')} />
            </g>
          ) : null}

          {/* Llantas y guardabarros */}
          {[104, alto - 186].map((y) => (
            <g key={y}>
              <rect x="30" y={y} width="26" height="88" rx="10" fill="#15171a" />
              <rect x="264" y={y} width="26" height="88" rx="10" fill="#15171a" />
              <rect x="39" y={y - 12} width="20" height="112" rx="10" fill="#33373c" />
              <rect x="261" y={y - 12} width="20" height="112" rx="10" fill="#33373c" />
            </g>
          ))}

          {/* Carrocería */}
          <path d={carroceria} fill={u('lata')} />
          <path
            d={carroceria}
            fill={u('sombra')}
            stroke="#7c838b"
            strokeOpacity="0.45"
            strokeWidth="1"
          />
          {/* Persiana */}
          <rect x="112" y="19" width="96" height="9" rx="4.5" fill="#1b1e22" />
          {platon ? (
            <g>
              <rect x="64" y={cab - 58} width="192" height={platon + 12} rx="14" fill="#202328" />
              <rect
                x="70"
                y={cab - 52}
                width="180"
                height={platon}
                rx="9"
                fill={u('piso')}
                stroke="#3a3f46"
                strokeWidth="1.5"
              />
              {[0, 1, 2, 3, 4, 5, 6].map((n) => (
                <path
                  key={n}
                  d={`M${88 + n * 24} ${cab - 44}V${cab + platon - 60}`}
                  stroke="#fff"
                  strokeOpacity="0.09"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              ))}
            </g>
          ) : null}
          {/* Capó */}
          <path
            d="M96 40C88 78 84 112 82 146M224 40C232 78 236 112 238 146"
            stroke="#1a212b"
            strokeOpacity="0.35"
            strokeWidth="1.4"
            fill="none"
          />
          <path
            d="M118 34C112 74 110 110 110 138M202 34C208 74 210 110 210 138"
            stroke="#fff"
            strokeOpacity="0.5"
            strokeWidth="2"
            fill="none"
          />
          <path
            className={styles.led}
            d="M62 64C66 44 78 34 100 29M258 64C254 44 242 34 220 29"
            stroke="#fff"
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />
          {/* Espejos */}
          <path
            d="M50 186L27 178C20 178 19 196 27 201L49 204ZM270 186L293 178C300 178 301 196 293 201L271 204Z"
            fill="#2a2d32"
            stroke="#1a212b"
            strokeOpacity="0.4"
          />

          {/* Cabina abierta */}
          <path
            d={`M160 138C204 138 238 148 246 168C254 196 256 230 256 260V${cab - 170}C256 ${cab - 130} 250 ${cab - 104} 240 ${cab - 92}C222 ${cab - 80} 98 ${cab - 80} 80 ${cab - 92}C70 ${cab - 104} 64 ${cab - 130} 64 ${cab - 170}V260C64 230 66 196 74 168C82 148 116 138 160 138Z`}
            fill={u('piso')}
            stroke="#05070a"
            strokeWidth="5"
          />
          <path
            d="M160 141C202 141 234 150 242 168C246 180 248 190 249 198Q160 176 71 198C72 190 74 180 78 168C86 150 118 141 160 141Z"
            fill={u('vidrio')}
          />
          <path
            d={`M72 ${cab - 128}Q160 ${cab - 112} 248 ${cab - 128}C246 ${cab - 108} 242 ${cab - 98} 237 ${cab - 94}C220 ${cab - 84} 100 ${cab - 84} 83 ${cab - 94}C78 ${cab - 98} 74 ${cab - 108} 72 ${cab - 128}Z`}
            fill={u('vidrio')}
          />
          {/* Tablero, pantalla y timón */}
          <path
            d="M70 202Q160 180 250 202V216Q160 197 70 216Z"
            fill="#1b222c"
            stroke="#fff"
            strokeOpacity="0.12"
          />
          <rect
            x="143"
            y="197"
            width="34"
            height="17"
            rx="4"
            fill="#0b1119"
            stroke="#a9d15f"
            strokeOpacity="0.7"
          />
          <path
            d="M148 209L155 203L160 207L171 201"
            stroke="#a9d15f"
            strokeWidth="1.6"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect
            x="149"
            y="226"
            width="14"
            height="92"
            rx="7"
            fill="#1a212a"
            stroke="#fff"
            strokeOpacity="0.08"
          />
          <circle cx="156" cy="244" r="4.5" fill="#05070a" />
          <circle cx="156" cy="258" r="4.5" fill="#05070a" />
          <Asiento x={78} y={240} w={64} cuero={g('espaldarNo')} piel={g('cojinNo')} />
          <g stroke="#c3cbd5" fill="none">
            <ellipse cx="110" cy="236" rx="22" ry="15" strokeWidth="4" />
            <path d="M89 236H131M110 236V250" strokeWidth="3" />
          </g>

          {/* Puestos */}
          {puestos.map((p) => {
            const no = ocupados.includes(p.n);
            const si = sel?.n === p.n || encendidos.includes(p.n);
            const t = no ? 'No' : si ? 'Si' : '';
            return (
              <g key={p.n} className={styles.puesto} data-si={si || undefined}>
                {si ? (
                  <rect
                    className={styles.halo}
                    x={p.x - 6}
                    y={p.y - 6}
                    width={p.w + 12}
                    height={ALTO_ASIENTO + 8}
                    rx="20"
                    fill="#b9ee5c"
                    filter={u('brillo')}
                  />
                ) : null}
                <Asiento x={p.x} y={p.y} w={p.w} cuero={g(`espaldar${t}`)} piel={g(`cojin${t}`)} />
                {no ? (
                  <g transform={`translate(${p.x + p.w / 2} ${p.y + 46})`}>
                    <ellipse cy="5" rx={p.w * 0.36} ry="13" fill="#5d6876" />
                    <circle r="11" fill="#2b323c" stroke="#7b8695" strokeWidth="1.5" />
                  </g>
                ) : null}
                {si ? (
                  <rect
                    className={styles.anillo}
                    x={p.x - 6}
                    y={p.y - 6}
                    width={p.w + 12}
                    height={ALTO_ASIENTO + 8}
                    rx="18"
                    fill="none"
                    stroke="#d8ff8f"
                    strokeWidth="2.5"
                  />
                ) : null}
              </g>
            );
          })}

          {/* Stops */}
          <path
            d={`M54 ${alto - 74}V${alto - 46}M266 ${alto - 74}V${alto - 46}`}
            stroke="#e5383b"
            strokeWidth="8"
            strokeLinecap="round"
          />
        </svg>
        <span className={styles.barrido} aria-hidden="true" />
        {puestos.map((p) => {
          const no = ocupados.includes(p.n);
          return (
            <button
              key={p.n}
              type="button"
              className={styles.boton}
              style={{
                left: `${((p.x - 4) / 320) * 100}%`,
                top: `${((p.y - 4) / alto) * 100}%`,
                width: `${((p.w + 8) / 320) * 100}%`,
                height: `${((ALTO_ASIENTO + 4) / alto) * 100}%`,
              }}
              disabled={no || !onElegir}
              aria-pressed={elegido === p.n || encendidos.includes(p.n)}
              aria-label={`Puesto ${p.n}${p.n === 1 ? ', adelante' : ', atrás'}${no ? ', ocupado' : ''}`}
              onClick={() => onElegir?.(elegido === p.n ? null : p.n)}
            >
              {no ? null : <b>{p.n}</b>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
