#!/usr/bin/env node
/**
 * Domix design → React transpiler (one-shot bootstrap tool).
 *
 * Reads the exported Claude-design `.dc.html` screens in /design and emits, per screen:
 *   - <Screen>.tsx          typed React component (JSX, 1:1 with the design DOM)
 *   - <Screen>.module.css   static styles extracted from inline `style=""` + page CSS
 *   - <Screen>.logic.ts     the original `renderVals()` ported mechanically to a hook
 * plus the shared asset package index and per-app route tables.
 *
 * Fidelity first: the output is validated against the design by the visual-regression
 * suite in tools/visual before any hand refactor.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { icons as lucideIcons } from 'lucide';
import { parseFragment } from 'parse5';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../..');
const designDir = path.join(repo, 'design');
const config = JSON.parse(fs.readFileSync(path.join(here, 'screens.config.json'), 'utf8'));

// ───────────────────────── lucide icon matching ─────────────────────────
const sig = (nodes) =>
  JSON.stringify(
    nodes.map(([tag, attrs]) => [
      tag,
      Object.entries(attrs)
        .filter(([k]) => k !== 'key')
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => [k, String(v)]),
    ]),
  );
const iconBySig = new Map();
for (const [name, nodes] of Object.entries(lucideIcons)) {
  const s = sig(nodes);
  if (!iconBySig.has(s)) iconBySig.set(s, name);
}

// ───────────────────────── helpers ─────────────────────────
const SCREEN_OWNER = new Map(); // screen → { app, route }
for (const [app, def] of Object.entries(config.apps)) {
  for (const [screen, route] of Object.entries(def.screens))
    SCREEN_OWNER.set(screen, { app, route });
}

const HTML_ATTR = {
  class: 'className',
  for: 'htmlFor',
  tabindex: 'tabIndex',
  maxlength: 'maxLength',
  minlength: 'minLength',
  readonly: 'readOnly',
  autocomplete: 'autoComplete',
  inputmode: 'inputMode',
  colspan: 'colSpan',
  rowspan: 'rowSpan',
  srcset: 'srcSet',
  crossorigin: 'crossOrigin',
  enterkeyhint: 'enterKeyHint',
  autofocus: 'autoFocus',
  spellcheck: 'spellCheck',
  contenteditable: 'contentEditable',
  fetchpriority: 'fetchPriority',
  referrerpolicy: 'referrerPolicy',
  datetime: 'dateTime',
  novalidate: 'noValidate',
  allowfullscreen: 'allowFullScreen',
  charset: 'charSet',
};
const BOOL_ATTRS = new Set([
  'disabled',
  'open',
  'required',
  'checked',
  'hidden',
  'multiple',
  'selected',
  'autofocus',
  'readonly',
  'controls',
  'autoplay',
  'loop',
  'muted',
  'playsinline',
  'novalidate',
]);
const VOID = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'source',
  'track',
  'wbr',
]);
const NUM_ATTRS = new Set([
  'rows',
  'cols',
  'tabindex',
  'maxlength',
  'minlength',
  'span',
  'colspan',
  'rowspan',
  'size',
  'start',
]);

const toCamel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const cssProp = (p) => {
  if (p.startsWith('--')) return JSON.stringify(p);
  if (p.startsWith('-ms-')) return `ms${toCamel(p.slice(4)).replace(/^./, (c) => c.toUpperCase())}`;
  if (p.startsWith('-')) return toCamel(p.slice(1)).replace(/^./, (c) => c.toUpperCase());
  return toCamel(p);
};

const INTERP = /\{\{\s*([^}]*?)\s*\}\}/g;
const hasInterp = (s) => s.includes('{{');
const isSingleInterp = (s) => /^\s*\{\{\s*[^}]*?\s*\}\}\s*$/.test(s);
const interpExpr = (s) => s.replace(/^\s*\{\{\s*/, '').replace(/\s*\}\}\s*$/, '');
const toTemplateLiteral = (s) =>
  `\`${s
    .replace(/\\/g, '\\\\')
    .replace(/`/g, '\\`')
    .replace(/\$\{/g, '\\${')
    .replace(INTERP, (_, e) => `\${${e}}`)}\``;

function splitDecls(str) {
  const out = [];
  let cur = '';
  let paren = 0;
  let brace = 0;
  let quote = null;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (quote) {
      cur += ch;
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
      continue;
    }
    if (ch === '(') paren++;
    if (ch === ')') paren--;
    if (ch === '{') brace++;
    if (ch === '}') brace--;
    if (ch === ';' && paren === 0 && brace === 0) {
      out.push(cur);
      cur = '';
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) out.push(cur);
  return out
    .map((d) => d.trim())
    .filter(Boolean)
    .map((d) => {
      const i = d.indexOf(':');
      return { prop: d.slice(0, i).trim(), value: d.slice(i + 1).trim() };
    });
}

const jsxTextEscape = (s) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\{/g, '{"{"}')
    .replace(/\}/g, '{"}"}')
    .replace(/\u00a0/g, '&nbsp;');

const ev = (name) => `on${name[2].toUpperCase()}${name.slice(3)}`;

// ───────────────────────── per-screen transpile ─────────────────────────
const BOILER_END = 'input[type=range]{accent-color:#6E8F52}';

function transpileScreen(file, artboard, ownerOverride) {
  const name = file.replace(/\.dc\.html$/, '');
  const src = fs.readFileSync(path.join(designDir, file), 'utf8');
  const owner = ownerOverride ?? SCREEN_OWNER.get(name);
  const warnings = [];

  // helmet CSS
  const styleMatch = /<style>([\s\S]*?)<\/style>/.exec(src);
  let pageCss = '';
  if (styleMatch) {
    const css = styleMatch[1];
    const k = css.indexOf(BOILER_END);
    if (k === -1) warnings.push('boilerplate CSS marker not found');
    pageCss = (k === -1 ? css : css.slice(k + BOILER_END.length)).trim();
  }

  // template
  const tplStart = src.indexOf('</helmet>') + '</helmet>'.length;
  const tplEnd = src.indexOf('</x-dc>');
  const template = src.slice(tplStart, tplEnd).trim();
  const frag = parseFragment(template);

  // script
  const scriptMatch =
    /<script type="text\/x-dc"[^>]*data-props='([^']*)'[^>]*>([\s\S]*?)<\/script>/.exec(src);
  const scriptSrc = scriptMatch ? scriptMatch[2] : '';

  // page classes (module-local)
  const pageClasses = new Set();
  if (pageCss) for (const m of pageCss.matchAll(/\.([A-Za-z_][\w-]*)/g)) pageClasses.add(m[1]);

  const ctx = {
    name,
    owner,
    warnings,
    lucide: new Set(),
    assets: new Set(),
    needsLink: false,
    externals: new Set(),
    imports: new Set(),
    rootIds: new Set(),
    classCss: new Map(), // css text → class name
    classOrder: [],
    pageClasses,
    usedPageClass: false,
    loopVars: [],
    rootHandled: false,
    artboard,
  };

  const jsx = emitChildren(
    frag.childNodes.filter((n) => n.nodeName !== 'sc-helmet' && n.nodeName !== 'helmet'),
    ctx,
    true,
  );

  return { name, ctx, jsx, pageCss, scriptSrc };
}

function trackExpr(expr, ctx) {
  const m = /^[A-Za-z_$][\w$]*/.exec(expr.trim());
  if (m && !ctx.loopVars.includes(m[0])) ctx.rootIds.add(m[0]);
}
function trackAllExprs(str, ctx) {
  for (const m of str.matchAll(INTERP)) trackExpr(m[1], ctx);
}

function emitChildren(nodes, ctx, isRootList = false) {
  let out = '';
  for (const n of nodes) out += emitNode(n, ctx, isRootList);
  return out;
}

function emitText(value, ctx) {
  if (/^\s*$/.test(value)) return value.includes('\n') ? '' : '{" "}';
  const collapsed = value.replace(/[ \t\r\n]+/g, ' ');
  let out = '';
  let last = 0;
  const pieces = [];
  for (const m of collapsed.matchAll(INTERP)) {
    pieces.push({ t: 'text', v: collapsed.slice(last, m.index) });
    pieces.push({ t: 'expr', v: m[1] });
    trackExpr(m[1], ctx);
    last = m.index + m[0].length;
  }
  pieces.push({ t: 'text', v: collapsed.slice(last) });
  for (const p of pieces) {
    if (p.t === 'expr') out += `{${p.v}}`;
    else if (p.v) {
      if (/^\s|\s$/.test(p.v)) out += `{${JSON.stringify(p.v)}}`;
      else out += jsxTextEscape(p.v);
    }
  }
  return out;
}

function emitNode(n, ctx, isRootList = false) {
  if (n.nodeName === '#text') return emitText(n.value, ctx);
  if (n.nodeName === '#comment') return '';
  const tag = n.tagName;

  if (tag === 'sc-if') {
    const valAttr = n.attrs.find((a) => a.name === 'value')?.value ?? '';
    trackAllExprs(valAttr, ctx);
    const cond = isSingleInterp(valAttr) ? interpExpr(valAttr) : toTemplateLiteral(valAttr);
    const inner = emitChildren(n.childNodes, ctx);
    return `{(${cond}) ? (<>${inner}</>) : null}`;
  }
  if (tag === 'sc-for') {
    const listAttr = n.attrs.find((a) => a.name === 'list')?.value ?? '';
    const as = n.attrs.find((a) => a.name === 'as')?.value ?? 'item';
    trackAllExprs(listAttr, ctx);
    const list = interpExpr(listAttr);
    ctx.loopVars.push(as);
    const inner = emitChildren(n.childNodes, ctx);
    ctx.loopVars.pop();
    return `{(${list} as any[]).map((${as}: any, _i: number) => (<Fragment key={_i}>${inner}</Fragment>))}`;
  }
  if (tag === 'dc-import' || tag === 'x-import') {
    const nm = n.attrs.find((a) => a.name === 'name')?.value;
    ctx.imports.add(nm);
    return `<${nm} />`;
  }

  // ── icon (lucide) detection ──
  if (tag === 'svg' && isLucide(n)) {
    const nodes = n.childNodes
      .filter((c) => c.nodeName !== '#text')
      .map((c) => [c.tagName, Object.fromEntries(c.attrs.map((a) => [a.name, a.value]))]);
    const iconName = iconBySig.get(sig(nodes));
    if (iconName) {
      const get = (k) => n.attrs.find((a) => a.name === k)?.value;
      ctx.lucide.add(iconName);
      const props = [];
      const size = get('width');
      if (size && size !== '24') props.push(`size={${Number(size)}}`);
      const sw = get('stroke-width');
      props.push(`strokeWidth={${Number(sw)}}`);
      props.push('aria-hidden="true"');
      const style = get('style');
      if (style) props.push(styleProps(style, n, ctx));
      return `<${iconName} ${props.filter(Boolean).join(' ')} />`;
    }
  }

  // ── regular element ──
  const isSvgEl = n.namespaceURI === 'http://www.w3.org/2000/svg';
  const attrs = [];
  const attrMap = Object.fromEntries(n.attrs.map((a) => [a.name, a.value]));
  const hasChange = 'onchange' in attrMap || 'oninput' in attrMap;
  const classAttr = attrMap.class;
  const classTokens = classAttr ? classAttr.trim().split(/\s+/) : [];
  const usesPageClass = classTokens.some((t) => ctx.pageClasses.has(t));
  let rootFix = false;

  // root normalisation
  let styleAttr = attrMap.style;
  if (isRootList && !ctx.rootHandled && styleAttr) {
    ctx.rootHandled = true;
    rootFix = true;
    const pw = config.phoneArtboard;
    if (styleAttr.includes(`width:${pw.width}px`) && styleAttr.includes(`height:${pw.height}px`)) {
      ctx.kind = 'phone';
      styleAttr = styleAttr
        .replace(`width:${pw.width}px`, 'width:100%')
        .replace(`height:${pw.height}px`, 'height:100%');
    } else {
      ctx.kind = 'desktop';
      styleAttr = styleAttr.replace(/min-height:\d+px/, 'min-height:100dvh');
    }
  }

  for (const a of n.attrs) {
    const nm = a.name;
    let val = a.value;
    if (nm === 'style' || nm === 'class') continue;
    if (
      /^(data-props|data-dc-|data-picture-slot|hint-|sc-name|dc-slot)/.test(nm) ||
      nm === 'hint-size'
    )
      continue;
    let jsxName = nm;
    if (/^on[a-z]+$/.test(nm)) jsxName = ev(nm);
    else if (isSvgEl) {
      if (nm === 'xlink:href') jsxName = 'xlinkHref';
      else if (!/^(aria|data)-/.test(nm) && nm.includes('-')) jsxName = toCamel(nm);
    } else if (HTML_ATTR[nm]) jsxName = HTML_ATTR[nm];

    // uncontrolled inputs when no change handler
    if ((tag === 'input' || tag === 'textarea' || tag === 'select') && !hasChange) {
      if (nm === 'value') jsxName = 'defaultValue';
      if (nm === 'checked') jsxName = 'defaultChecked';
    }

    // asset refs
    const assetM = /^\.\/assets\/([^/]+)$/.exec(val);
    if (assetM) {
      const id = assetId(assetM[1]);
      ctx.assets.add(id);
      attrs.push(`${jsxName}={${id}}`);
      continue;
    }

    // internal links
    if (tag === 'a' && nm === 'href') {
      const lm = /^(?:\.\/)?([A-Za-z0-9]+)\.dc\.html$/.exec(val);
      if (lm) {
        const tgt = SCREEN_OWNER.get(lm[1]);
        if (!tgt) {
          ctx.warnings.push(`link to unknown screen ${lm[1]}`);
        } else if (tgt.app === ctx.owner?.app) {
          ctx.needsLink = true;
          ctx.linkTags = true;
          attrs.push(`to=${JSON.stringify(tgt.route)}`);
          attrs.__link = true;
          continue;
        } else {
          ctx.externals.add(tgt.app);
          attrs.push(`href={appUrl(${JSON.stringify(tgt.app)}, ${JSON.stringify(tgt.route)})}`);
          continue;
        }
      }
    }

    if (BOOL_ATTRS.has(nm) && val === '') {
      attrs.push(jsxName);
      continue;
    }
    if (NUM_ATTRS.has(nm) && /^\d+$/.test(val)) {
      attrs.push(`${jsxName}={${Number(val)}}`);
      continue;
    }
    if (hasInterp(val)) {
      trackAllExprs(val, ctx);
      if (isSingleInterp(val)) attrs.push(`${jsxName}={${interpExpr(val)}}`);
      else attrs.push(`${jsxName}={${toTemplateLiteral(val)}}`);
    } else if (/["\\&<>{}\n]/.test(val)) {
      attrs.push(`${jsxName}={${JSON.stringify(val)}}`);
    } else {
      attrs.push(`${jsxName}="${val}"`);
    }
  }

  // class + style
  const classParts = [];
  for (const t of classTokens) {
    if (ctx.pageClasses.has(t)) {
      ctx.usedPageClass = true;
      classParts.push(/^[A-Za-z_]\w*$/.test(t) ? `styles.${t}` : `styles[${JSON.stringify(t)}]`);
    } else classParts.push(JSON.stringify(t));
  }
  if (styleAttr) {
    const dynamic = hasInterp(styleAttr);
    if (dynamic || usesPageClass) {
      attrs.push(styleProps(styleAttr, n, ctx));
    } else {
      const cls = staticClass(styleAttr, ctx);
      classParts.push(`styles.${cls}`);
    }
  }
  if (classParts.length === 1 && !classParts[0].startsWith('"'))
    attrs.push(`className={${classParts[0]}}`);
  else if (classParts.length === 1) attrs.push(`className=${classParts[0]}`);
  else if (classParts.length > 1) attrs.push(`className={[${classParts.join(', ')}].join(' ')}`);

  const jsxTag = tag === 'a' && attrs.__link ? 'RouterLink' : tag;
  if (tag === 'a' && attrs.__link) {
    ctx.needsLink = true;
  }
  if (tag === 'textarea') {
    const raw = n.childNodes.map((c) => (c.nodeName === '#text' ? c.value : '')).join('');
    const prop = hasChange ? 'value' : 'defaultValue';
    if (hasInterp(raw)) {
      trackAllExprs(raw, ctx);
      attrs.push(
        isSingleInterp(raw)
          ? `${prop}={${interpExpr(raw)}}`
          : `${prop}={${toTemplateLiteral(raw)}}`,
      );
    } else if (raw) {
      attrs.push(`${prop}={${JSON.stringify(raw)}}`);
    }
    return `<textarea${attrs.length ? ' ' + attrs.join(' ') : ''} />`;
  }
  const open = `<${jsxTag}${attrs.length ? ' ' + attrs.join(' ') : ''}`;
  if (VOID.has(tag)) return `${open} />`;
  const kids = emitChildren(tag === 'template' ? n.content.childNodes : n.childNodes, ctx);
  if (!kids) return `${open} />`.replace(' />', `></${jsxTag}>`);
  return `${open}>${kids}</${jsxTag}>`;
}

function isLucide(n) {
  const get = (k) => n.attrs.find((a) => a.name === k)?.value;
  return (
    get('viewBox') === '0 0 24 24' &&
    get('stroke') === 'currentColor' &&
    get('fill') === 'none' &&
    n.attrs.some((a) => a.name === 'aria-hidden')
  );
}

function styleProps(styleAttr, node, ctx) {
  const decls = splitDecls(styleAttr);
  const byKey = new Map();
  for (const { prop, value } of decls) {
    const key = cssProp(prop);
    const expr = hasInterp(value)
      ? (trackAllExprs(value, ctx), toTemplateLiteral(value))
      : JSON.stringify(value);
    byKey.delete(key);
    byKey.set(key, `${key}: ${expr}`);
  }
  return `style={{ ${[...byKey.values()].join(', ')} }}`;
}

function staticClass(styleAttr, ctx) {
  const css = splitDecls(styleAttr)
    .map((d) => `${d.prop}:${d.value}`)
    .join(';');
  let cls = ctx.classCss.get(css);
  if (!cls) {
    cls = `s${ctx.classCss.size + 1}`;
    ctx.classCss.set(css, cls);
    ctx.classOrder.push([cls, css]);
  }
  return cls;
}

function assetId(file) {
  const base = file.replace(/\.[^.]+$/, '');
  return `img_${base.slice(0, 8)}`;
}

// ───────────────────────── logic port ─────────────────────────
function portLogic(name, scriptSrc) {
  if (!scriptSrc) return null;
  const body = scriptSrc
    .replace(/^\s*class Component extends DCLogic \{/, '')
    .replace(/\}\s*$/, '');
  const stateM =
    /state\s*=\s*(\{[\s\S]*?\});\s*renderVals\(\)/.exec(body) ??
    /state\s*=\s*(\{[\s\S]*?\});\s*\n/.exec(body);
  const rvIdx = body.indexOf('renderVals()');
  if (rvIdx === -1) return null;
  const open = body.indexOf('{', rvIdx);
  let depth = 0;
  let end = -1;
  for (let i = open; i < body.length; i++) {
    if (body[i] === '{') depth++;
    else if (body[i] === '}') {
      depth--;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  let rv = body.slice(open + 1, end).trim();
  if (/^return \{\s*\};?$/.test(rv)) return null;
  const rvNoopObj = /^return \{\s*\}\s*;?$/.test(rv);
  if (rvNoopObj) return null;
  rv = rv
    .replace(/this\.state/g, 'state')
    .replace(/this\.setState/g, 'setState')
    .replace(/this\.props/g, 'props');
  const usesProps = /\bprops\b/.test(rv);
  const state = stateM ? stateM[1] : null;
  const hook = `use${name}Logic`;
  const lines = [];
  lines.push(
    '// @ts-nocheck — mechanical port of the design `renderVals()`; being replaced by typed hooks.',
  );
  lines.push("import { useState } from 'react';");
  lines.push('');
  lines.push(
    `export function ${hook}(${usesProps ? 'props: Record<string, any> = {}' : ''}): Record<string, any> {`,
  );
  if (state) {
    lines.push(`  const [state, setRawState] = useState(${state});`);
    lines.push('  const setState = (patch) => setRawState((prev) => ({ ...prev, ...patch }));');
  }
  lines.push(
    rv
      .split('\n')
      .map((l) => '  ' + l)
      .join('\n'),
  );
  lines.push('}');
  lines.push('');
  return { hook, code: lines.join('\n') };
}

// ───────────────────────── emit ─────────────────────────
function pascal(s) {
  return s;
}

function emitScreenFiles(res, outDir) {
  const { name, ctx, jsx, pageCss, scriptSrc } = res;
  const logic = portLogic(name, scriptSrc);
  const roots = [...ctx.rootIds].filter((id) => id !== 'undefined');

  const imports = [];
  if (usesFragment(jsx)) imports.push("import { Fragment } from 'react';");
  if (ctx.needsLink) imports.push("import { Link as RouterLink } from 'react-router';");
  if (ctx.lucide.size)
    imports.push(`import { ${[...ctx.lucide].sort().join(', ')} } from 'lucide-react';`);
  if (ctx.assets.size)
    imports.push(`import { ${[...ctx.assets].sort().join(', ')} } from '@domix/assets';`);
  if (ctx.externals.size) imports.push("import { appUrl } from '@domix/core/links';");
  for (const im of ctx.imports) imports.push(`import { ${im} } from './${im}';`);
  const hasCss = ctx.classOrder.length > 0 || pageCss;
  if (hasCss) imports.push(`import styles from './${name}.module.css';`);
  if (logic) imports.push(`import { ${logic.hook} } from './${name}.logic';`);

  const destructure =
    logic && roots.length ? `  const { ${roots.sort().join(', ')} } = ${logic.hook}();\n` : '';
  if (!logic && roots.length) ctx.warnings.push(`expressions without logic: ${roots.join(',')}`);

  const tsx = `${imports.filter(Boolean).join('\n')}

export function ${pascal(name)}() {
${destructure}  return (
    <>${jsx}</>
  );
}
`;

  // CSS
  let css = '';
  for (const [cls, body] of ctx.classOrder)
    css += `.${cls} {\n${body
      .split(';')
      .filter(Boolean)
      .map((d) => `  ${d};`)
      .join('\n')}\n}\n\n`;
  if (pageCss)
    css += `/* page rules */\n${pageCss.replace(/\bsummary::marker/g, ':global(summary)::marker')}\n`;

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, `${name}.tsx`), tsx);
  if (hasCss) fs.writeFileSync(path.join(outDir, `${name}.module.css`), css);
  if (logic) fs.writeFileSync(path.join(outDir, `${name}.logic.ts`), logic.code);
  return { hasLogic: !!logic, kind: ctx.kind, warnings: ctx.warnings };
}

const usesFragment = (jsx) => jsx.includes('<Fragment');

// ───────────────────────── assets package ─────────────────────────
function emitAssets() {
  const dir = path.join(repo, 'packages/assets/src');
  fs.mkdirSync(dir, { recursive: true });
  const files = fs.readdirSync(path.join(designDir, 'assets')).sort();
  const lines = [
    '// Generated by tools/transpile — design assets (hash-named, see design/assets).',
  ];
  const seen = new Set();
  for (const f of files) {
    fs.copyFileSync(path.join(designDir, 'assets', f), path.join(dir, f));
    const id = assetId(f);
    if (seen.has(id)) throw new Error(`asset id collision ${id}`);
    seen.add(id);
    lines.push(`export { default as ${id} } from './${f}';`);
  }
  fs.writeFileSync(path.join(dir, 'index.ts'), lines.join('\n') + '\n');
}

// ───────────────────────── main ─────────────────────────
function main() {
  const canvas = JSON.parse(fs.readFileSync(path.join(designDir, 'canvas.json'), 'utf8'));
  const boards = Object.fromEntries(canvas.artboards.map((a) => [a.file, a]));
  const report = [];
  emitAssets();
  for (const [app, def] of Object.entries(config.apps)) {
    const outDir = path.join(repo, 'apps', app, 'src/screens');
    const kinds = {};
    const emitted = new Set();
    const pendingImports = new Set();
    for (const screen of Object.keys(def.screens)) {
      const file = `${screen}.dc.html`;
      const res = transpileScreen(file, boards[file]);
      const info = emitScreenFiles(res, outDir);
      report.push({ app, screen, ...info });
      kinds[screen] = info.kind;
      emitted.add(screen);
      for (const im of res.ctx.imports) pendingImports.add(im);
    }
    // Transpile any embedded <dc-import> screens owned by another app (e.g. phone previews in Landing)
    for (const screen of pendingImports) {
      if (emitted.has(screen)) continue;
      emitted.add(screen);
      const file = `${screen}.dc.html`;
      const res = transpileScreen(file, boards[file], { app, route: '' });
      emitScreenFiles(res, outDir);
      for (const im of res.ctx.imports) pendingImports.add(im);
    }
    // route table
    const routes = Object.entries(def.screens).map(([s, r]) => ({ s, r }));
    const lines = [
      '// Generated by tools/transpile — edit freely afterwards.',
      "import { type ComponentType, type LazyExoticComponent, lazy } from 'react';",
      '',
      ...routes.map(
        ({ s }) =>
          `export const ${s} = lazy(() => import('./screens/${s}').then((m) => ({ default: m.${s} })));`,
      ),
      '',
      'export interface ScreenRoute {',
      '  readonly path: string;',
      '  readonly Component: LazyExoticComponent<ComponentType>;',
      "  readonly layout: 'phone' | 'desktop';",
      '}',
      '',
      'export const screenRoutes: readonly ScreenRoute[] = [',
      ...routes.map(
        ({ s, r }) =>
          `  { path: ${JSON.stringify(r)}, Component: ${s}, layout: ${JSON.stringify(kinds[s])} },`,
      ),
      '];',
      '',
    ];
    fs.mkdirSync(path.join(repo, 'apps', app, 'src'), { recursive: true });
    fs.writeFileSync(path.join(repo, 'apps', app, 'src/screen-routes.ts'), lines.join('\n'));
  }
  const warn = report.filter((r) => r.warnings.length);
  console.log(`screens: ${report.length}, with logic: ${report.filter((r) => r.hasLogic).length}`);
  console.log(
    `desktop: ${report
      .filter((r) => r.kind === 'desktop')
      .map((r) => r.screen)
      .join(', ')}`,
  );
  for (const w of warn) console.log('WARN', w.screen, w.warnings.join('; '));
}

main();
