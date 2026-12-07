/* Eventos de medición (Google Tag Manager → GA4).
   Solo salen si la persona aceptó (Medicion.js carga el contenedor) y NUNCA llevan datos personales:
   nada de nombre, celular, correo, direcciones ni códigos de pedido. */
export function medir(evento, datos = {}) {
  if (typeof window === 'undefined' || !window.__domixGtm) return;
  window.dataLayer.push({ event: evento, ...datos });
}
