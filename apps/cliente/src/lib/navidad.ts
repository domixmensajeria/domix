/** Hasta el 6 de enero la portada es navideña; después vuelve sola a la normal. */
export const esNavidad = (hoy = new Date()) =>
  (hoy.getMonth() === 11 && hoy.getDate() >= 1) || (hoy.getMonth() === 0 && hoy.getDate() <= 6);
