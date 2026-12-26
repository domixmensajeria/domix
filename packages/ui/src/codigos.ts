import qrcode from 'qrcode-generator';

/** QR en vectores: nítido en cualquier pantalla y al imprimir. */
export function trazos(texto: string): { d: string; n: number } {
  const q = qrcode(0, 'M');
  q.addData(texto);
  q.make();
  const n = q.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return { d, n };
}

/** Code 128 real: cualquier lector de barras entrega el mismo código del QR. */
const C128 =
  '212222222122222221121223121322131222122213122312132212221213221312231212112232122132122231113222123122123221223211221132221231213212223112312131311222321122321221312212322112322211212123212321232121111323131123131321112313132113132311211313231113231311112133112331132131113123113321133121313121211331231131213113213311213131311123311321331121312113312311332111314111221411431111111224111422121124121421141122141221112214112412122114122411142112142211241211221114413111241112134111111242121142121241114212124112124211411212421112421211212141214121412121111143111341131141114113114311411113411311113141114131311141411131211412211214211232'.match(
    /.{6}/g,
  )!;
export function barras(texto: string): { d: string; n: number } {
  const v = [...texto].map((c) => c.charCodeAt(0) - 32);
  const suma = v.reduce((t, x, i) => t + x * (i + 1), 104) % 103;
  const anchos = [104, ...v, suma].map((x) => C128[x]!).join('') + '2331112';
  let d = '';
  let x = 0;
  [...anchos].forEach((a, i) => {
    if (i % 2 === 0) d += `M${x} 0h${a}v10h-${a}z`;
    x += Number(a);
  });
  return { d, n: x };
}
