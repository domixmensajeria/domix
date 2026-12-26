import {
  BUENAVENTURA,
  buscarDirecciones,
  CALI,
  direccionDesdePunto,
  TILE_URL,
  type CiudadDomix,
} from './index';

/** Mapa y buscador de una ciudad, para los campos de dirección. */
export const fuenteMapa = (ciudad: CiudadDomix) => ({
  tileUrl: TILE_URL,
  centro: ciudad === 'cali' ? CALI : BUENAVENTURA,
  buscar: (q: string, s: AbortSignal) => buscarDirecciones(q, s, ciudad),
  desdePunto: direccionDesdePunto,
});
