/** Correo por bloques: tablas y estilos en línea para que se vea igual en Gmail, Outlook y el celular. */
export const SITIO = 'https://domixmensajeria.com';
export const NEGOCIOS = 'https://negocios.domixmensajeria.com';
export const OPERADORES = 'https://app.domixmensajeria.com';
const IMG = `${SITIO}/correo`;
const WA = 'https://wa.me/573157924906';

const T = {
  tinta: '#111112',
  suave: '#5c5c61',
  hoja: '#ffffff',
  fondo: '#efede8',
  crema: '#f6f2ea',
  salvia: '#e9f1df',
  durazno: '#fae8dc',
  arena: '#f7ecd2',
  lima: '#b9ee5c',
  verde: '#3f7a1c',
  negro: '#0b0b0c',
} as const;
export type Tono = 'crema' | 'salvia' | 'durazno' | 'arena';
const FUENTE = "Manrope,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif";

export interface Tarjeta {
  foto: string;
  titulo: string;
  texto: string;
  boton?: [texto: string, url: string];
}
export type Bloque =
  | { t: 'pasos'; titulo: string; pasos: Array<[titulo: string, texto: string]> }
  | { t: 'duo'; titulo?: string; tarjetas: [Tarjeta, Tarjeta] }
  | { t: 'franja'; filas: Tarjeta[] }
  | { t: 'lista'; titulo: string; puntos: string[] }
  | { t: 'cifra'; cifra: string; titulo: string; texto: string }
  | { t: 'codigo'; etiqueta: string; valor: string };

export interface Correo {
  previa: string;
  /** Portada diseñada (`/correo/<nombre>.jpg`) o foto suelta (`f/<foto>`). */
  portada?: { img: string; alt: string };
  titulo: string;
  /** Texto principal. Si ya viene en HTML seguro, usar `html`. */
  texto?: string;
  html?: string;
  cta?: [texto: string, url: string];
  tono?: Tono;
  bloques?: Bloque[];
  blog?: { titulo: string; url: string; articulos: Array<Tarjeta & { url: string }> };
  /** Firma de Manuelle Angulo; un texto agrega una frase corta suya encima. */
  firma?: true | string;
  enlaces?: Array<[texto: string, url: string]>;
  /** Solo los correos de una secuencia llevan baja y enlace para verlos en el navegador. */
  baja?: string;
  ver?: string;
  motivo?: string;
}

/** Modo oscuro de Apple Mail, Outlook y los demás que leen el tema. Gmail oscurece por su cuenta. */
const REGLAS_OSCURO: Array<[string, string]> = [
  ['.f0', 'background-color:#0b0b0c!important'],
  ['.h', 'background-color:#161618!important'],
  ['.n', 'background-color:#1e1e21!important'],
  ['.k', 'background-color:#29292d!important'],
  ['.t', 'color:#f5f5f4!important'],
  ['.g', 'color:#b4b4ba!important'],
  [
    '.bl',
    'background-color:#b9ee5c!important;border-color:#b9ee5c!important;color:#0b0b0c!important',
  ],
  [
    '.bv',
    'background-color:transparent!important;border-color:#77777d!important;color:#f5f5f4!important',
  ],
  ['.ln', 'display:none!important'],
  ['.lb', 'display:block!important;max-height:none!important'],
];
const OSCURO = `@media (prefers-color-scheme:dark){${REGLAS_OSCURO.map(([k, r]) => `${k}{${r}}`).join('')}}${REGLAS_OSCURO.map(([k, r]) => `[data-ogsc] ${k}{${r}}`).join('')}`;

export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`).replace(/\*([^*]+)\*/g, '<b>$1</b>');

const claseDe = (fondo: string) => (fondo === T.hoja ? 'h' : 'n');
const fila = (html: string, fondo: string = T.hoja, relleno = '34px 34px') =>
  `<tr><td class="p ${claseDe(fondo)}" bgcolor="${fondo}" style="background-color:${fondo};padding:${relleno}">${html}</td></tr>`;
const h2 = (t: string, centro = false) =>
  `<h2 class="t" style="margin:0 0 18px;font-size:24px;line-height:1.15;font-weight:800;letter-spacing:-.03em;color:${T.tinta};${centro ? 'text-align:center' : ''}">${esc(t)}</h2>`;
const parrafo = (t: string, extra = '') =>
  `<p class="g" style="margin:0;font-size:15.5px;line-height:1.6;color:${T.suave};${extra}">${esc(t)}</p>`;
const boton = ([t, u]: [string, string], lleno = true) =>
  `<table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td class="${lleno ? 'bl' : 'bv'}" bgcolor="${lleno ? T.negro : T.hoja}" style="border-radius:999px;background-color:${lleno ? T.negro : T.hoja};border:1.5px solid ${T.negro}"><a class="${lleno ? 'bl' : 'bv'}" href="${esc(u)}" style="display:inline-block;padding:${lleno ? '15px 32px' : '10px 20px'};font-size:${lleno ? 16 : 14}px;font-weight:700;color:${lleno ? T.hoja : T.negro};text-decoration:none;border-radius:999px;font-family:${FUENTE}">${esc(t)}</a></td></tr></table>`;
const foto = (f: string, w: number, alt = '') =>
  `<img src="${IMG}/f/${f}.jpg" width="${w}" alt="${esc(alt)}" style="display:block;width:100%;height:auto;border:0;border-radius:20px">`;

/** Dos columnas que en el celular quedan una debajo de la otra. */
const columnas = (a: string, b: string) =>
  `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr><td class="c" width="50%" valign="top" style="padding-right:9px">${a}</td><td class="c c2" width="50%" valign="top" style="padding-left:9px">${b}</td></tr></table>`;
const tarjeta = (x: Tarjeta) =>
  `${foto(x.foto, 257, x.titulo)}<div style="padding:14px 2px 0"><b class="t" style="display:block;font-size:17px;line-height:1.25;font-weight:800;letter-spacing:-.02em;color:${T.tinta}">${esc(x.titulo)}</b><p class="g" style="margin:6px 0 ${x.boton ? 14 : 0}px;font-size:14.5px;line-height:1.55;color:${T.suave}">${esc(x.texto)}</p>${x.boton ? boton(x.boton, false) : ''}</div>`;

function bloque(b: Bloque, tono: string): string {
  switch (b.t) {
    case 'pasos':
      return fila(
        h2(b.titulo) +
          b.pasos
            .map(
              ([t, x], i) =>
                `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:${i ? 10 : 0}px"><tr><td class="k" bgcolor="${T.hoja}" style="background-color:${T.hoja};border-radius:20px;padding:16px 18px"><table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td valign="top" width="52"><div style="width:38px;height:38px;border-radius:19px;background-color:${T.lima};text-align:center;font-size:17px;line-height:38px;font-weight:800;color:${T.negro}">${i + 1}</div></td><td><b class="t" style="font-size:16px;font-weight:800;color:${T.tinta}">${esc(t)}</b><div class="g" style="margin-top:3px;font-size:14.5px;line-height:1.5;color:${T.suave}">${esc(x)}</div></td></tr></table></td></tr></table>`,
            )
            .join(''),
        tono,
      );
    case 'duo':
      return fila(
        (b.titulo ? h2(b.titulo) : '') + columnas(...(b.tarjetas.map(tarjeta) as [string, string])),
      );
    case 'franja':
      return fila(
        b.filas
          .map((x, i) => {
            const txt = `<b class="t" style="display:block;font-size:20px;line-height:1.2;font-weight:800;letter-spacing:-.025em;color:${T.tinta}">${esc(x.titulo)}</b><p class="g" style="margin:8px 0 ${x.boton ? 14 : 0}px;font-size:14.5px;line-height:1.55;color:${T.suave}">${esc(x.texto)}</p>${x.boton ? boton(x.boton, false) : ''}`;
            const im = foto(x.foto, 257, x.titulo);
            const cel = (h: string, c: string, r: string) =>
              `<td class="c ${c}" width="50%" valign="middle" style="${r}">${h}</td>`;
            return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:${i ? 26 : 0}px"${i % 2 ? ' dir="rtl"' : ''}><tr>${cel(im, '', i % 2 ? 'padding-left:12px' : 'padding-right:12px')}${cel(`<div dir="ltr">${txt}</div>`, 'c2', i % 2 ? 'padding-right:12px' : 'padding-left:12px')}</tr></table>`;
          })
          .join(''),
      );
    case 'lista':
      return fila(
        h2(b.titulo) +
          b.puntos
            .map(
              (x) =>
                `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:8px"><tr><td class="k t" bgcolor="${T.hoja}" style="background-color:${T.hoja};border-radius:16px;padding:14px 16px;font-size:15px;line-height:1.45;color:${T.tinta}"><span style="color:${T.verde};font-weight:800">&#10003;</span>&nbsp;&nbsp;${esc(x)}</td></tr></table>`,
            )
            .join(''),
        tono,
      );
    case 'cifra':
      return fila(
        `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr><td align="center" bgcolor="${T.negro}" style="background-color:${T.negro};border-radius:28px;padding:34px 26px"><div style="font-size:54px;line-height:1;font-weight:800;letter-spacing:-.05em;color:${T.lima}">${esc(b.cifra)}</div><div style="margin-top:12px;font-size:20px;line-height:1.25;font-weight:800;letter-spacing:-.02em;color:#ffffff">${esc(b.titulo)}</div><div style="margin-top:8px;font-size:14.5px;line-height:1.55;color:#b8b8bd">${esc(b.texto)}</div></td></tr></table>`,
        T.hoja,
        '6px 34px 34px',
      );
    case 'codigo':
      return fila(
        `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr><td align="center" bgcolor="${T.salvia}" style="background-color:${T.salvia};border-radius:24px;padding:22px"><div style="font-size:13px;font-weight:700;color:${T.suave}">${esc(b.etiqueta)}</div><div style="margin-top:6px;font-size:34px;font-weight:800;letter-spacing:.16em;color:${T.tinta}">${esc(b.valor)}</div></td></tr></table>`,
        T.hoja,
        '0 34px 34px',
      );
  }
}

export function renderCorreo(c: Correo): string {
  const tono = T[c.tono ?? 'crema'];
  const portada = c.portada
    ? `<tr><td class="q h" bgcolor="${T.hoja}" style="background-color:${T.hoja};padding:0 14px;line-height:0">${c.cta ? `<a href="${esc(c.cta[1])}">` : ''}<img src="${IMG}/${c.portada.img}.jpg" width="572" alt="${esc(c.portada.alt)}" style="display:block;width:100%;height:auto;border:0;border-radius:26px;background-color:${T.negro};color:#ffffff;font-size:22px;line-height:1.3;font-weight:800">${c.cta ? '</a>' : ''}</td></tr>`
    : '';
  const cuerpo = fila(
    `<h1 class="t z" style="margin:0 0 12px;font-size:30px;line-height:1.1;font-weight:800;letter-spacing:-.04em;color:${T.tinta}">${esc(c.titulo)}</h1>${c.html ? `<div class="g" style="font-size:15.5px;line-height:1.6;color:${T.suave}">${c.html}</div>` : parrafo(c.texto ?? '')}${c.cta ? `<div style="margin-top:22px">${boton(c.cta)}</div>` : ''}`,
  );
  const nota = (x: Tarjeta & { url: string }) =>
    `<a href="${esc(x.url)}" style="text-decoration:none">${foto(x.foto, 257, x.titulo)}<b class="t" style="display:block;padding:12px 2px 0;font-size:15.5px;line-height:1.25;font-weight:800;letter-spacing:-.02em;color:${T.tinta}">${esc(x.titulo)}</b></a>`;
  const blog = c.blog
    ? fila(
        `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr><td>${h2(c.blog.titulo)}</td><td align="right" valign="top" style="padding-top:4px;white-space:nowrap"><a class="t" href="${c.blog.url}" style="font-size:14px;font-weight:700;color:${T.tinta}">Ver el blog</a></td></tr></table><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>${c.blog.articulos
          .slice(0, 2)
          .map(
            (x, i) =>
              `<td width="50%" valign="top" style="padding-${i ? 'left' : 'right'}:7px">${nota(x)}</td>`,
          )
          .join('')}</tr></table>`,
        tono,
        '28px 34px 32px',
      )
    : '';
  const firma = c.firma
    ? fila(
        `<table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td valign="middle" width="58"><div style="width:44px;height:44px;border-radius:22px;background-color:${T.lima};text-align:center;font-size:15px;line-height:44px;font-weight:800;letter-spacing:-.02em;color:${T.negro}">MA</div></td><td valign="middle">${c.firma === true ? '' : `<div class="g" style="margin-bottom:3px;font-size:15px;line-height:1.45;color:${T.suave}">${esc(c.firma)}</div>`}<b class="t" style="font-size:16px;font-weight:800;letter-spacing:-.02em;color:${T.tinta}">Manuelle Angulo</b><div class="g" style="font-size:13.5px;line-height:1.45;color:${T.suave}">CEO y Founder de Domix Mensajería y Logística</div></td></tr></table>`,
        T.hoja,
        '26px 34px',
      )
    : '';
  const enlaces = (c.enlaces ?? [
    ['Pedir', SITIO],
    ['Empresas', `${NEGOCIOS}/empresas`],
    ['Trabaja con Domix', `${NEGOCIOS}/repartidores`],
  ]) as Array<[string, string]>;
  const gris = 'color:#9b9ba1;text-decoration:underline';
  const pie = `<tr><td class="p" bgcolor="${T.negro}" style="background-color:${T.negro};padding:34px;border-radius:0 0 30px 30px"><img src="${IMG}/logo-blanco.png" width="104" alt="Domix Mensajería y Logística" style="display:block;border:0;color:#ffffff;font-size:22px;font-weight:800"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:20px">${enlaces
    .map(
      ([t, u]) =>
        `<tr><td style="border-top:1px solid #29292c"><a href="${esc(u)}" style="display:block;padding:13px 0;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none">${esc(t)}<span style="float:right;color:${T.lima}">&#8594;</span></a></td></tr>`,
    )
    .join(
      '',
    )}</table><p style="margin:20px 0 0;font-size:13.5px;line-height:1.7;color:#ffffff"><a href="${WA}" style="color:#ffffff;font-weight:700;text-decoration:none">WhatsApp</a> &nbsp;&nbsp; <a href="https://www.instagram.com/domixmensajeria" style="color:#ffffff;font-weight:700;text-decoration:none">Instagram</a> &nbsp;&nbsp; <a href="https://www.facebook.com/domixmensajeria" style="color:#ffffff;font-weight:700;text-decoration:none">Facebook</a></p><p style="margin:14px 0 0;font-size:12px;line-height:1.7;color:#9b9ba1">Domix Mensajería &amp; Logística S.A.S. Buenaventura, Valle del Cauca, Colombia.<br>${c.motivo ? `${esc(c.motivo)} ` : ''}<a href="${SITIO}/privacidad" style="${gris}">Privacidad</a>${c.ver ? ` &nbsp; <a href="${esc(c.ver)}" style="${gris}">Ver en el navegador</a>` : ''}${c.baja ? ` &nbsp; <a href="${esc(c.baja)}" style="${gris}">Dejar de recibir estos correos</a>` : ''}</p></td></tr>`;
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><meta name="x-apple-disable-message-reformatting"><title>${esc(c.titulo).replace(/<\/?b>/g, '')}</title><style>:root{color-scheme:light dark;supported-color-schemes:light dark}${OSCURO}@media (max-width:560px){.p{padding-left:22px!important;padding-right:22px!important}.q{padding-left:8px!important;padding-right:8px!important}.c{display:block!important;width:100%!important;padding:0!important;box-sizing:border-box}.c2{padding-top:20px!important}.z{font-size:27px!important}.f{padding:0!important}}</style></head><body class="f0" style="margin:0;padding:0;background-color:${T.fondo};font-family:${FUENTE};color:${T.tinta};-webkit-font-smoothing:antialiased"><div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(c.previa)}${'&#8199;&#847; '.repeat(40)}</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="f0" bgcolor="${T.fondo}"><tr><td class="f" align="center" style="padding:24px 10px"><table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px"><tr><td class="p h" bgcolor="${T.hoja}" style="background-color:${T.hoja};border-radius:30px 30px 0 0;padding:20px 34px 16px"><a href="${SITIO}"><img class="ln" src="${IMG}/logo-negro.png" width="82" alt="Domix" style="display:block;border:0;font-size:22px;font-weight:800;color:${T.tinta}"><!--[if !mso]><!--><span class="lb" style="display:none;max-height:0;overflow:hidden;font-size:0"><img src="${IMG}/logo-claro.png" width="82" alt="" style="display:block;border:0"></span><!--<![endif]--></a></td></tr>${portada}${cuerpo}${(c.bloques ?? []).map((b) => bloque(b, tono)).join('')}${firma}${blog}${pie}</table></td></tr></table></body></html>`;
}

/** La misma información sin formato, para lectores de pantalla y filtros de correo. */
export function textoCorreo(c: Correo): string {
  const plano = (s: string) => s.replace(/\*/g, '');
  const partes = [plano(c.titulo), plano(c.texto ?? c.previa)];
  if (c.cta) partes.push(`${c.cta[0]}: ${c.cta[1]}`);
  for (const b of c.bloques ?? []) {
    if (b.t === 'pasos')
      partes.push([b.titulo, ...b.pasos.map(([t, x], i) => `${i + 1}. ${t}: ${x}`)].join('\n'));
    else if (b.t === 'lista')
      partes.push([b.titulo, ...b.puntos.map((x) => `- ${plano(x)}`)].join('\n'));
    else if (b.t === 'codigo') partes.push(`${b.etiqueta}: ${b.valor}`);
    else if (b.t === 'cifra') partes.push(`${b.cifra}. ${b.titulo}. ${b.texto}`);
  }
  if (c.firma)
    partes.push(
      `${c.firma === true ? '' : `${c.firma}\n`}Manuelle Angulo\nCEO y Founder de Domix Mensajería y Logística`,
    );
  for (const a of c.blog?.articulos ?? []) partes.push(`${a.titulo}: ${a.url}`);
  if (c.baja) partes.push(`Dejar de recibir estos correos: ${c.baja}`);
  return partes.join('\n\n');
}
