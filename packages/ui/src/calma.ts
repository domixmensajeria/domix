/**
 * Lo que se adelanta para después espera a que la pantalla de ahora esté completa: si hay un mapa,
 * a que se vea nítido. Así nada le quita señal a lo que la persona está mirando.
 */
export function cuandoHayaCalma(hacer: () => void): void {
  let hecho = false;
  const una = () => {
    if (hecho) return;
    hecho = true;
    hacer();
  };
  const alCargar = () =>
    window.setTimeout(() => {
      if (!document.querySelector('.leaflet-container,[data-mapa]')) return una();
      if (document.querySelector('.maplibregl-canvas') && !document.querySelector('.domix-previa'))
        return una();
      window.addEventListener('domix-mapa-listo', () => window.setTimeout(una, 400), {
        once: true,
      });
      window.setTimeout(una, 9000);
    }, 1500);
  if (document.readyState === 'complete') alCargar();
  else window.addEventListener('load', alCargar, { once: true });
}
