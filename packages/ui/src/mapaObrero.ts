import obrero from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

let pedido: Promise<string> | null = null;
/** El obrero del motor se baja una sola vez y por adelantado; si algo falla, se usa su dirección. */
export const traerObrero = (): Promise<string> =>
  (pedido ??= fetch(obrero)
    .then(async (r) =>
      r.ok ? URL.createObjectURL(new Blob([await r.text()], { type: 'text/javascript' })) : obrero,
    )
    .catch(() => obrero));
