// Sistema de diseño "fino" para los correos de onboarding: página clara tipo Notion, un panel de
// cristal suave tipo Apple arriba, tipografía del sistema, líneas de 1px y casi nada de color.
// Sin emojis ni dibujos: la jerarquía la hace la tipografía y el espacio.
import { esc } from './emailkit.ts';

const F = "-apple-system,BlinkMacSystemFont,'SF Pro Text','SF Pro Display','Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";
const M = "'SF Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";

export type Acento = 'verde' | 'ambar' | 'pizarra';
const AC: Record<Acento, { a: string; b: string; tinta: string; etiqueta: string }> = {
  verde: { a: 'rgba(95,191,69,.34)', b: 'rgba(95,191,69,.06)', tinta: '#2F7A24', etiqueta: '#E7F5E2' },
  ambar: { a: 'rgba(254,231,21,.42)', b: 'rgba(254,231,21,.07)', tinta: '#8A6D00', etiqueta: '#FFF6C2' },
  pizarra: { a: 'rgba(120,140,170,.30)', b: 'rgba(120,140,170,.06)', tinta: '#3F4C63', etiqueta: '#E9EDF4' },
};

export const parrafo = (t: string) =>
  `<p class="f-ink" style="margin:0 0 16px;font:400 16px/1.65 ${F};color:#2B2B2A;letter-spacing:-.005em;">${t}</p>`;

export const pequeno = (t: string) =>
  `<p class="f-mut" style="margin:18px 0 0;font:400 13px/1.6 ${F};color:#8A8A87;">${t}</p>`;

/** Lista numerada fina: "01", título y una línea gris, separados por un filete. */
export const pasos = (items: { t: string; s: string }[]) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 10px;">` +
  items.map((it, i) =>
    `<tr><td class="f-line" style="border-top:1px solid #ECECEA;padding:18px 0;">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>` +
    `<td width="46" valign="top" class="f-mut" style="font:500 12px/1.9 ${M};color:#A5A5A1;letter-spacing:.04em;">${String(i + 1).padStart(2, '0')}</td>` +
    `<td><div class="f-ink" style="font:600 15.5px/1.35 ${F};color:#1D1D1C;letter-spacing:-.01em;">${it.t}</div>` +
    `<div class="f-mut" style="font:400 14px/1.6 ${F};color:#7A7A77;margin-top:4px;">${it.s}</div></td></tr></table></td></tr>`).join('') +
  `<tr><td class="f-line" style="border-top:1px solid #ECECEA;font-size:1px;line-height:1px;">&nbsp;</td></tr></table>`;

/** Nota destacada: bloque gris muy claro con filete lateral. */
export const nota = (t: string, acento: Acento = 'verde') =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 18px;"><tr>` +
  `<td width="3" style="background:${AC[acento].tinta};border-radius:3px;font-size:1px;">&nbsp;</td>` +
  `<td class="f-soft" style="background:#F7F7F5;border-radius:0 12px 12px 0;padding:15px 18px;font:400 14.5px/1.65 ${F};color:#3A3A38;">${t}</td></tr></table>`;

/** Botón: píldora negra y fina. 'suave' es solo un enlace subrayado. */
export const boton = (texto: string, url: string, estilo: 'principal' | 'suave' = 'principal') =>
  estilo === 'suave'
    ? `<div style="margin:6px 0 0;"><a href="${esc(url)}" class="f-link" style="font:500 14.5px/1.4 ${F};color:#1D1D1C;text-decoration:underline;text-underline-offset:3px;text-decoration-color:#C9C9C5;">${esc(texto)} &nbsp;→</a></div>`
    : `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:10px 0 6px;"><tr><td class="f-btn" bgcolor="#111111" style="background:#111111;border-radius:99px;">` +
      `<a href="${esc(url)}" style="display:inline-block;padding:14px 26px;font:600 14.5px/1 ${F};color:#FFFFFF;text-decoration:none;letter-spacing:-.005em;">${esc(texto)}</a></td></tr></table>`;

export const firma = (texto = 'El equipo de Domix') =>
  `<p class="f-mut" style="margin:30px 0 0;font:400 15px/1.6 ${F};color:#5E5E5B;">Con cariño,<br><span class="f-ink" style="color:#1D1D1C;font-weight:600;">${esc(texto)}</span></p>`;

/**
 * Correo completo.
 *  etiqueta : texto pequeño sobre el título ("Taxi · Primer día")
 *  titulo   : frase principal, en grande
 *  entrada  : párrafo corto bajo el título
 */
export function shellFino(o: {
  preheader: string; etiqueta: string; titulo: string; entrada?: string; cuerpo: string;
  acento?: Acento; marca?: string; pie?: string; sitio: string;
}) {
  const ac = AC[o.acento ?? 'verde'];
  return `<!DOCTYPE html>
<html lang="es"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">
<title>${esc(o.etiqueta)} · Domix</title>
<style>
  @media (max-width:620px){ .f-pad{padding-left:24px !important;padding-right:24px !important} .f-h1{font-size:30px !important} .f-glass{padding:30px 24px !important} }
  @media (prefers-color-scheme:dark){
    .f-bg{background:#0E0E0F !important}
    .f-ink{color:#F2F2F0 !important}
    .f-mut{color:#9A9A96 !important}
    .f-line{border-color:#262628 !important}
    .f-soft{background:#171718 !important;color:#D6D6D2 !important}
    .f-btn{background:#F2F2F0 !important}
    .f-btn a{color:#111111 !important}
    .f-link{color:#F2F2F0 !important}
    .f-glass{border-color:#2A2A2C !important}
  }
</style></head>
<body class="f-bg" style="margin:0;padding:0;background:#FFFFFF;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;color:#FFFFFF;">${esc(o.preheader)}&#8203;&zwnj;&#8203;&zwnj;&#8203;&zwnj;&#8203;&zwnj;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="f-bg" style="background:#FFFFFF;"><tr><td align="center" style="padding:28px 14px 40px;">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;">

  <tr><td class="f-pad" style="padding:6px 6px 22px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
      <td class="f-ink" style="font:800 19px/1 ${F};letter-spacing:-.045em;color:#111111;">Domi<span style="color:#5FBF45;">X</span></td>
      ${o.marca ? `<td align="right"><span style="display:inline-block;background:${ac.etiqueta};color:${ac.tinta};border-radius:99px;padding:6px 12px;font:600 11px/1 ${F};letter-spacing:.06em;text-transform:uppercase;">${esc(o.marca)}</span></td>` : ''}
    </tr></table>
  </td></tr>

  <!-- Panel de cristal -->
  <tr><td class="f-glass" style="border:1px solid rgba(17,17,17,.07);border-radius:26px;padding:40px 36px 38px;background-color:#FBFBFA;background-image:radial-gradient(120% 140% at 0% 0%,${ac.a} 0%,${ac.b} 55%,rgba(255,255,255,0) 100%),linear-gradient(180deg,rgba(255,255,255,.9),rgba(255,255,255,.55));">
    <div style="font:600 11.5px/1 ${F};letter-spacing:.14em;text-transform:uppercase;color:${ac.tinta};">${esc(o.etiqueta)}</div>
    <div class="f-h1 f-ink" style="font:700 36px/1.12 ${F};letter-spacing:-.04em;color:#111111;margin-top:16px;">${o.titulo}</div>
    ${o.entrada ? `<div class="f-mut" style="font:400 16.5px/1.6 ${F};color:#55554F;margin-top:14px;letter-spacing:-.005em;">${o.entrada}</div>` : ''}
  </td></tr>

  <!-- Contenido -->
  <tr><td class="f-pad" style="padding:34px 8px 6px;">${o.cuerpo}</td></tr>

  <!-- Pie -->
  <tr><td class="f-pad f-mut" style="padding:34px 8px 0;border-top:1px solid #ECECEA;font:400 12px/1.75 ${F};color:#9A9A96;">
    ${o.pie ? `${o.pie}<br>` : ''}
    <a href="https://wa.me/573157924906" style="color:#5E5E5B;text-decoration:underline;">WhatsApp 315 792 4906</a> &nbsp;·&nbsp;
    <a href="${esc(o.sitio)}/terminos" style="color:#9A9A96;text-decoration:underline;">Términos</a> &nbsp;·&nbsp;
    <a href="${esc(o.sitio)}/privacidad" style="color:#9A9A96;text-decoration:underline;">Privacidad</a><br>
    Domix Mensajería · Buenaventura y Cali, Colombia
  </td></tr>
</table></td></tr></table>
</body></html>`;
}
