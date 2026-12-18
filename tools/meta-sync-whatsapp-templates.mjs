#!/usr/bin/env node
/**
 * Sincroniza las 6 plantillas oficiales UTILITY de Domix Mensajería con Meta Graph API.
 * Lee el catálogo directamente desde `/api/notificaciones/plantillas` (única fuente de verdad).
 *
 * Uso:
 *   node tools/meta-sync-whatsapp-templates.mjs --dry-run
 *   WHATSAPP_ACCESS_TOKEN="EAA..." node tools/meta-sync-whatsapp-templates.mjs
 */

import fs from 'node:fs';
import path from 'node:path';

function loadDevVars(devVarsPath) {
  const vars = {};
  if (!fs.existsSync(devVarsPath)) return vars;
  const raw = fs.readFileSync(devVarsPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed
      .slice(eq + 1)
      .trim()
      .replace(/^["']|["']$/g, '');
    vars[k] = v;
  }
  return vars;
}

const args = new Set(process.argv.slice(2));
const dryRun = args.has('--dry-run');
const apiArg = process.argv.find((a) => a.startsWith('--api-url='));
const apiUrl = (
  apiArg ? apiArg.split('=')[1] : process.env.DOMIX_API_URL || 'https://api.domixmensajeria.com'
).replace(/\/$/, '');

const repoRoot = path.resolve(import.meta.dirname, '..');
const devVars = loadDevVars(path.join(repoRoot, 'workers', 'api', '.dev.vars'));
const accessToken = process.env.WHATSAPP_ACCESS_TOKEN || devVars.WHATSAPP_ACCESS_TOKEN || '';

const catalogRes = await fetch(`${apiUrl}/api/notificaciones/plantillas`);
if (!catalogRes.ok) {
  console.error(`Error consultando catalogo en ${apiUrl}: HTTP ${catalogRes.status}`);
  process.exit(1);
}
const catalog = await catalogRes.json();
const wabaId = process.env.WHATSAPP_WABA_ID || catalog.waba_id || '2748057355667871';
const graphVersion = catalog.graph_version || 'v21.0';

console.log(`Domix Meta WABA ID   : ${wabaId}`);
console.log(`Phone Number ID      : ${catalog.phone_number_id}`);
console.log(`Graph API Version    : ${graphVersion}`);
console.log(`Plantillas UTILITY   : ${catalog.templates.length}`);

if (dryRun) {
  console.log('\n[DRY RUN] Payloads que se enviaran a Meta Graph API:\n');
  for (const tpl of catalog.templates) {
    console.log(`--- ${tpl.name} (${tpl.category}) ---`);
    console.log(JSON.stringify(tpl.meta_payload, null, 2));
  }
  process.exit(0);
}

if (!accessToken) {
  console.error(
    '\nFalta WHATSAPP_ACCESS_TOKEN. Exporta tu token de System User (EAA...) o definelo en workers/api/.dev.vars y vuelve a ejecutar.',
  );
  process.exit(1);
}

const existingRes = await fetch(
  `https://graph.facebook.com/${graphVersion}/${wabaId}/message_templates?fields=id,name,status,category,language&limit=100`,
  { headers: { Authorization: `Bearer ${accessToken}` } },
);
const existingJson = await existingRes.json();
if (!existingRes.ok) {
  console.error('Error listando plantillas en Meta:', JSON.stringify(existingJson));
  process.exit(1);
}

const existingMap = new Map((existingJson.data || []).map((t) => [`${t.name}:${t.language}`, t]));

for (const tpl of catalog.templates) {
  const key = `${tpl.name}:${tpl.language}`;
  const current = existingMap.get(key);
  if (current) {
    if (current.status === 'REJECTED') {
      const updateRes = await fetch(`https://graph.facebook.com/${graphVersion}/${current.id}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          category: tpl.meta_payload.category,
          components: tpl.meta_payload.components,
        }),
      });
      const updateJson = await updateRes.json();
      if (!updateRes.ok) {
        console.error(`[ERROR_UPDATE] ${tpl.name}:`, JSON.stringify(updateJson));
        process.exitCode = 1;
      } else {
        console.log(`[ACTUALIZADA] ${tpl.name} -> id=${current.id} success=${updateJson.success}`);
      }
      continue;
    }
    console.log(`[EXISTE] ${tpl.name} -> status=${current.status} category=${current.category}`);
    continue;
  }

  const createRes = await fetch(
    `https://graph.facebook.com/${graphVersion}/${wabaId}/message_templates`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(tpl.meta_payload),
    },
  );
  const createJson = await createRes.json();
  if (!createRes.ok) {
    console.error(`[ERROR] ${tpl.name}:`, JSON.stringify(createJson));
    process.exitCode = 1;
  } else {
    console.log(`[CREADA] ${tpl.name} -> id=${createJson.id} status=${createJson.status}`);
  }
}
