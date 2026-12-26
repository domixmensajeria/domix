/** Caja a escala, con la cinta de Domix y lo llena que va. */
export function Caja3D({
  largo,
  ancho,
  alto,
  lleno = 0,
}: {
  largo: number;
  ancho: number;
  alto: number;
  /** De 0 a 100. */
  lleno?: number;
}) {
  const k = 100 / Math.max(largo, ancho, alto, 1);
  const [w, d, h] = [largo * k, ancho * k, alto * k];
  const P = (x: number, y: number, z: number) => [(x - y) * 0.866, (x + y) * 0.5 - z] as const;
  const cara = (...p: Array<readonly [number, number]>) =>
    `M${p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;
  const [x0, x1] = [-d * 0.866, w * 0.866];
  const y1 = (w + d) * 0.5;
  const z = (h * Math.min(100, lleno)) / 100;
  return (
    <svg
      viewBox={`${x0 - 8} ${-h - 8} ${x1 - x0 + 16} ${h + y1 + 16}`}
      role="img"
      aria-label={`Caja de ${largo} por ${ancho} por ${alto} centímetros`}
    >
      <path d={cara(P(0, d, h), P(w, d, h), P(w, d, 0), P(0, d, 0))} fill="#c79f70" />
      <path d={cara(P(w, 0, h), P(w, d, h), P(w, d, 0), P(w, 0, 0))} fill="#a37c51" />
      {lleno > 0 ? (
        <>
          <path
            d={cara(P(0, d, z), P(w, d, z), P(w, d, 0), P(0, d, 0))}
            fill={lleno > 100 ? '#e2563c' : '#7cc243'}
            opacity=".5"
          />
          <path
            d={cara(P(w, 0, z), P(w, d, z), P(w, d, 0), P(w, 0, 0))}
            fill={lleno > 100 ? '#e2563c' : '#7cc243'}
            opacity=".36"
          />
        </>
      ) : null}
      <path d={cara(P(0, 0, h), P(w, 0, h), P(w, d, h), P(0, d, h))} fill="#ecd3ae" />
      <path
        d={cara(P(w * 0.42, 0, h), P(w * 0.58, 0, h), P(w * 0.58, d, h), P(w * 0.42, d, h))}
        fill="#7cc243"
      />
    </svg>
  );
}
