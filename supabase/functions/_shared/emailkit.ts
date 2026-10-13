// Sistema de diseño de los correos de Domix.
// Inspirado en Material Design 3 (tarjetas redondeadas, tonos tonales), Stripe y Notion (jerarquía
// limpia, mucho aire) y en el vidrio esmerilado de Apple (paneles translúcidos sobre un hero oscuro).
//
// Reglas del correo: tablas y estilos en línea (Gmail/Outlook), degradado con color de respaldo,
// "vidrio" con rgba (el desenfoque solo se aplica donde el cliente lo soporta: Apple Mail),
// botones sólidos que no dependen de imágenes y modo oscuro automático con prefers-color-scheme.

export const T = {
  verde: '#2F7A24',
  verdeVivo: '#5FBF45',
  tinta: '#0B0B0C',
  texto: '#1B1D21',
  gris: '#6B7280',
  linea: '#E8EAEE',
  fondo: '#F3F4F7',
  superficie: '#F7F8FA',
  tarjeta: '#FFFFFF',
};

const FUENTE = "-apple-system,BlinkMacSystemFont,'SF Pro Text','Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";

export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export const cop = (n: number) => '$' + Math.round(Number(n) || 0).toLocaleString('es-CO');

/* ----------------------------- Piezas ----------------------------- */

type Tono = 'verde' | 'ambar' | 'gris' | 'azul' | 'rojo';
const TONOS: Record<Tono, [string, string]> = {
  verde: ['#E7F4E3', '#2A6A20'],
  ambar: ['#FFF1D6', '#8A5A00'],
  gris: ['#EEF0F4', '#4B5563'],
  azul: ['#E4EEFF', '#1D4F9F'],
  rojo: ['#FDE8E6', '#A32A1D'],
};

/** Píldora de estado (tonal, como los chips de Material 3). */
export const chip = (texto: string, tono: Tono = 'gris') =>
  `<span class="chip-${tono}" style="display:inline-block;background:${TONOS[tono][0]};color:${TONOS[tono][1]};font:700 11px/1 ${FUENTE};letter-spacing:.04em;padding:7px 11px;border-radius:99px;text-transform:uppercase;">${esc(texto)}</span>`;

/** Botón sólido redondeado. primario = tinta, tonal = gris suave, verde = acción de marca. */
export const boton = (texto: string, url: string, estilo: 'primario' | 'tonal' | 'verde' = 'primario') => {
  const [bg, fg, borde] = estilo === 'primario' ? [T.tinta, '#FFFFFF', T.tinta]
    : estilo === 'verde' ? [T.verde, '#FFFFFF', T.verde] : ['#EEF0F4', T.texto, '#EEF0F4'];
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;"><tr><td bgcolor="${bg}" class="btn-${estilo}" style="background:${bg};border:1px solid ${borde};border-radius:14px;">
    <a href="${esc(url)}" style="display:block;padding:15px 30px;font:700 15px/1 ${FUENTE};color:${fg};text-decoration:none;letter-spacing:-.005em;">${esc(texto)}</a></td></tr></table>`;
};

/** Fila etiqueta / valor, con línea fina debajo (estilo Stripe). */
export const fila = (k: string, v: string, opts: { fuerte?: boolean; ultima?: boolean } = {}) =>
  `<tr><td class="hair" style="padding:11px 0;${opts.ultima ? '' : `border-bottom:1px solid ${T.linea};`}font:500 14px/1.4 ${FUENTE};color:${T.gris};">${esc(k)}</td>
   <td class="hair ink" align="right" style="padding:11px 0;${opts.ultima ? '' : `border-bottom:1px solid ${T.linea};`}font:${opts.fuerte ? 800 : 600} ${opts.fuerte ? 16 : 14}px/1.4 ${FUENTE};color:${T.texto};">${v}</td></tr>`;

/** Recorrido vertical origen → destino con línea punteada. */
export const lineaTiempo = (items: { titulo: string; sub: string; tipo: 'origen' | 'destino' }[]) => {
  let h = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">';
  items.forEach((it, i) => {
    const punto = it.tipo === 'origen'
      ? `<div style="width:14px;height:14px;border:3px solid ${T.tinta};border-radius:50%;" class="dot-o"></div>`
      : `<div style="width:14px;height:14px;background:${T.verdeVivo};border-radius:4px;"></div>`;
    h += `<tr><td width="30" valign="top" style="padding-top:2px;">${punto}</td>
      <td valign="top" style="padding-bottom:${i < items.length - 1 ? 0 : 0}px;">
        <div class="ink" style="font:700 15px/1.35 ${FUENTE};color:${T.texto};">${it.titulo}</div>
        <div style="font:500 12.5px/1.4 ${FUENTE};color:${T.gris};margin-top:2px;">${it.sub}</div></td></tr>`;
    if (i < items.length - 1) {
      h += `<tr><td width="30" valign="top"><div class="hair" style="width:0;height:22px;margin-left:6px;border-left:2px dotted #CBD0D8;"></div></td><td></td></tr>`;
    }
  });
  return h + '</table>';
};

/** Panel de vidrio esmerilado para el hero oscuro (cifras clave). */
export const vidrio = (tiles: { valor: string; etiqueta: string }[]) => {
  const w = Math.floor(100 / Math.max(tiles.length, 1));
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:22px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);border-radius:20px;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);"><tr>
    ${tiles.map((t, i) => `<td width="${w}%" align="center" style="padding:16px 6px;${i ? 'border-left:1px solid rgba(255,255,255,.14);' : ''}">
      <div style="font:800 20px/1.1 ${FUENTE};color:#FFFFFF;letter-spacing:-.02em;">${t.valor}</div>
      <div style="font:700 10px/1 ${FUENTE};color:rgba(255,255,255,.62);letter-spacing:.09em;text-transform:uppercase;margin-top:6px;">${esc(t.etiqueta)}</div></td>`).join('')}
  </tr></table>`;
};

/** Caja de código (verificación, ticket). */
export const cajaCodigo = (codigo: string, etiqueta: string) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" class="soft" style="background:${T.superficie};border:1px solid ${T.linea};border-radius:20px;padding:24px 12px;">
    <div style="font:700 11px/1 ${FUENTE};color:${T.gris};letter-spacing:.14em;text-transform:uppercase;margin-bottom:12px;">${esc(etiqueta)}</div>
    <div class="ink" style="font:800 34px/1 'SF Mono',ui-monospace,Menlo,Consolas,monospace;color:${T.texto};letter-spacing:.16em;">${esc(codigo)}</div></td></tr></table>`;

/** Tarjeta tonal (para el conductor, avisos, etc.). */
export const tonal = (contenido: string) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="soft" style="background:${T.superficie};border:1px solid ${T.linea};border-radius:18px;padding:16px 18px;">${contenido}</td></tr></table>`;

export const separador = (px = 22) => `<div style="height:${px}px;line-height:${px}px;font-size:1px;">&nbsp;</div>`;

/* ----------------------------- Armazón ----------------------------- */

/**
 * Correo completo.
 *  etiqueta : texto de la píldora del hero ("Recibo de viaje")
 *  titulo   : frase principal del hero
 *  subtitulo: línea secundaria del hero
 *  hero     : HTML extra dentro del hero (por ejemplo el panel de vidrio)
 *  cuerpo   : HTML de la tarjeta blanca
 *  pie      : línea de contexto al final ("Recibiste este correo porque…")
 */
export function armazon(o: { preheader: string; etiqueta: string; titulo: string; subtitulo?: string; hero?: string; cuerpo: string; pie?: string; sitio: string }) {
  return `<!DOCTYPE html>
<html lang="es" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">
<title>${esc(o.etiqueta)} · Domix</title>
<style>
  @media (max-width:620px){ .wrap{padding:14px 8px !important} .px{padding-left:20px !important;padding-right:20px !important} .h1{font-size:30px !important} }
  @media (prefers-color-scheme:dark){
    .bg{background:#0B0B0C !important}
    .card{background:#15171A !important;border-color:#262A30 !important}
    .ink{color:#F3F4F6 !important}
    .muted{color:#9CA3AF !important}
    .hair{border-color:#262A30 !important;color:#9CA3AF !important}
    .soft{background:#1B1E22 !important;border-color:#262A30 !important}
    .btn-primario{background:#F3F4F6 !important;border-color:#F3F4F6 !important}
    .btn-primario a{color:#0B0B0C !important}
    .btn-tonal{background:#262A30 !important;border-color:#262A30 !important}
    .btn-tonal a{color:#F3F4F6 !important}
    .dot-o{border-color:#F3F4F6 !important}
  }
</style>
</head>
<body class="bg" style="margin:0;padding:0;background:${T.fondo};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;color:${T.fondo};">${esc(o.preheader)}&#8203;&zwnj;&#8203;&zwnj;&#8203;&zwnj;&#8203;&zwnj;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="bg" style="background:${T.fondo};"><tr><td align="center" class="wrap" style="padding:32px 14px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">

  <!-- Marca -->
  <tr><td style="padding:0 6px 14px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
      <td style="font:900 22px/1 ${FUENTE};letter-spacing:-.04em;color:${T.tinta};" class="ink">Domi<span style="color:${T.verdeVivo};">X</span></td>
      <td align="right" style="font:600 12px/1 ${FUENTE};color:${T.gris};" class="muted">Buenaventura · Cali</td>
    </tr></table>
  </td></tr>

  <!-- Tarjeta -->
  <tr><td class="card" style="background:${T.tarjeta};border:1px solid ${T.linea};border-radius:28px;overflow:hidden;box-shadow:0 1px 2px rgba(16,24,40,.05),0 18px 40px rgba(16,24,40,.08);">

    <!-- Hero oscuro con brillo verde -->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
      <td class="px" bgcolor="#0B0B0C" style="background:#0B0B0C;background-image:radial-gradient(130% 160% at 100% 0%,rgba(95,191,69,.50) 0%,rgba(95,191,69,0) 58%),linear-gradient(165deg,#1A1D21 0%,#0B0B0C 70%);padding:34px 34px 30px;">
        <span style="display:inline-block;background:rgba(255,255,255,.10);border:1px solid rgba(255,255,255,.18);border-radius:99px;padding:7px 13px;font:700 11px/1 ${FUENTE};letter-spacing:.1em;text-transform:uppercase;color:rgba(255,255,255,.88);">${esc(o.etiqueta)}</span>
        <div class="h1" style="font:800 36px/1.1 ${FUENTE};color:#FFFFFF;letter-spacing:-.035em;margin-top:18px;">${o.titulo}</div>
        ${o.subtitulo ? `<div style="font:500 14.5px/1.5 ${FUENTE};color:rgba(255,255,255,.68);margin-top:10px;">${o.subtitulo}</div>` : ''}
        ${o.hero || ''}
      </td></tr></table>

    <!-- Cuerpo -->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
      <td class="px" style="padding:30px 34px 34px;font:400 15px/1.55 ${FUENTE};color:${T.texto};">${o.cuerpo}</td></tr></table>
  </td></tr>

  <!-- Pie -->
  <tr><td align="center" style="padding:22px 20px 6px;font:500 12px/1.65 ${FUENTE};color:${T.gris};" class="muted">
    ${o.pie ? `${o.pie}<br>` : ''}
    <a href="https://wa.me/573157924906" style="color:${T.verde};font-weight:700;text-decoration:none;">Soporte por WhatsApp</a>
    &nbsp;·&nbsp; <a href="${esc(o.sitio)}/terminos" style="color:${T.gris};text-decoration:underline;">Términos</a>
    &nbsp;·&nbsp; <a href="${esc(o.sitio)}/privacidad" style="color:${T.gris};text-decoration:underline;">Privacidad</a>
    <br>Domix Mensajería · Buenaventura, Valle del Cauca
  </td></tr>
</table>
</td></tr></table>
</body></html>`;
}
