import {
  ico_distribucion,
  ico_domicilios,
  ico_envios,
  ico_mandados,
  ico_mensajeria,
  ico_viajes,
} from '@domix/assets';

/**
 * Una foto que falla casi siempre es de una versión anterior de la app o de una red que se cortó:
 * se pide otra vez sin caché y, si tampoco llega, se oculta el ícono roto.
 */
const intentos = new WeakMap<HTMLImageElement, number>();
window.addEventListener(
  'error',
  (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !img.src.startsWith(location.origin)) return;
    const n = intentos.get(img) ?? 0;
    intentos.set(img, n + 1);
    if (n >= 2) {
      img.style.visibility = 'hidden';
      return;
    }
    window.setTimeout(
      () => {
        const u = new URL(img.src);
        u.searchParams.set('r', String(Date.now()));
        img.src = u.href;
      },
      400 + n * 1500,
    );
  },
  true,
);
// Los íconos de los servicios se piden de una vez: al llegar a cualquier pantalla ya están.
[ico_domicilios, ico_mandados, ico_viajes, ico_distribucion, ico_envios, ico_mensajeria].forEach(
  (src) => {
    const i = new Image();
    i.decoding = 'async';
    i.src = src;
  },
);
