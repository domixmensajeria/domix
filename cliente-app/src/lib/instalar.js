/* Instalar Domix en la pantalla de inicio.
   Se ofrece SOLO cuando el cliente terminó algo (un pedido, una reserva, una encomienda):
   es el momento en que más le sirve tener la app a un toque. */

export const FLAG = 'dx_ofrecer_instalar';

export function yaInstalada() {
  try {
    return !!(window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone);
  } catch { return false; }
}

/** Llamar cuando el cliente llegó al final de un servicio. El aviso flotante decide si corresponde. */
export function ofrecerInstalar() {
  try {
    sessionStorage.setItem(FLAG, '1');
    window.dispatchEvent(new Event('dx-ofrecer-instalar'));
  } catch { /* ignorar */ }
}
