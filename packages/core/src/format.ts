export const copFormatter = (n: number): string =>
  `$${Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;

/**
 * Clave de un celular (`norm_tel` en la base): Colombia son 10 dígitos; otro país conserva
 * su indicativo, para que no se confunda con un número colombiano.
 */
export function normTel(input: string): string {
  const digits = input.replace(/\D/g, '');
  return digits.length === 12 && digits.startsWith('57') ? digits.slice(2) : digits;
}

/** Número con indicativo, para llamar o escribir. */
export function telIntl(input: string): string {
  const n = normTel(input);
  return n.length > 10 ? `+${n}` : `+57${n}`;
}

export const telefonoValido = (input: string): boolean => {
  const n = normTel(input);
  return /^3\d{9}$/.test(n) || (/^[1-9]\d{10,14}$/.test(n) && !n.startsWith('57'));
};
