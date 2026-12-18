export const copFormatter = (n: number): string =>
  `$${Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;

/** Normaliza un celular colombiano a 10 dígitos (`norm_tel` en la base). */
export function normTel(input: string): string {
  const digits = input.replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export const telefonoValido = (input: string): boolean => /^3\d{9}$/.test(normTel(input));
