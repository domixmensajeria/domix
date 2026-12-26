import s from './Escena.module.css';

export type Toma = readonly [foto: string, foco: string];

/** Fotos de cada área de trabajo. Siempre tres. */
const ESCENAS = {
  reparto: [
    ['entrega-sol', '50% 24%'],
    ['pide-todo', '50% 30%'],
    ['farmacia', '50% 22%'],
  ],
  entregas: [
    ['entrega-puerta', '60% 22%'],
    ['mercado', '50% 22%'],
    ['reparto', '50% 22%'],
  ],
  barrio: [
    ['mercado-casa', '50% 26%'],
    ['negocio-abierto', '50% 50%'],
    ['entrega-sol', '50% 24%'],
  ],
  ciudad: [
    ['farmacia', '50% 22%'],
    ['negocio-abierto', '50% 50%'],
    ['mercado', '50% 22%'],
  ],
  paquetes: [
    ['encomienda', '50% 24%'],
    ['van', '50% 55%'],
    ['empaque', '50% 20%'],
  ],
  carga: [
    ['van', '50% 55%'],
    ['puerto', '50% 45%'],
    ['bodega', '50% 14%'],
  ],
  viaje: [
    ['viajeros', '50% 24%'],
    ['camioneta-via', '50% 60%'],
    ['pasajera', '50% 22%'],
  ],
  pasajeros: [
    ['equipaje', '50% 12%'],
    ['viajeros', '50% 24%'],
    ['carretera', '50% 42%'],
  ],
  ayuda: [
    ['en-casa', '50% 26%'],
    ['equipo', '50% 40%'],
    ['encomienda', '50% 24%'],
  ],
} satisfies Record<string, readonly [Toma, Toma, Toma]>;

/** La misma foto a 1080 px para pantallas grandes. */
export const alta = (f: string) =>
  /camioneta$|negocio-abierto|paga-facil|pide-todo/.test(f)
    ? undefined
    : `/fotos/${f}.webp 731w, /fotos/hd/${f}.webp 1080w`;

/**
 * Banner sin texto que llena el espacio libre: en angosto las fotos se turnan con un paneo lento y en
 * ancho se ven las tres. `grande` lo deja solo para computador, donde la página en celular ya va llena.
 */
export function Escena({ de, grande }: { de: keyof typeof ESCENAS; grande?: boolean }) {
  return (
    <div className={s.escena} data-grande={grande || undefined} aria-hidden="true">
      <div>
        {ESCENAS[de].map(([foto, foco], i) => (
          <span key={foto}>
            <img
              src={`/fotos/${foto}.webp`}
              srcSet={alta(foto)}
              sizes="(min-width: 960px) 36vw, 100vw"
              alt=""
              loading={i ? 'lazy' : 'eager'}
              decoding="async"
              style={{ objectPosition: foco }}
            />
          </span>
        ))}
      </div>
    </div>
  );
}

/** Una foto por pregunta: al avanzar, la anterior se funde con la siguiente. */
export function FotoPaso({ fotos, paso }: { fotos: readonly Toma[]; paso: number }) {
  return (
    <div className={s.pasos} aria-hidden="true">
      {fotos.map(([foto, foco], i) => (
        <img
          key={foto}
          src={`/fotos/${foto}.webp`}
          srcSet={alta(foto)}
          sizes="(min-width: 960px) 50vw, 100vw"
          alt=""
          data-on={i === Math.min(paso, fotos.length) - 1 || undefined}
          loading={i <= paso ? 'eager' : 'lazy'}
          style={{ objectPosition: foco }}
        />
      ))}
    </div>
  );
}
