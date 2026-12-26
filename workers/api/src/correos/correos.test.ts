import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { ARTICULOS } from '@domix/core/blog';
import { afterEach, describe, expect, it, vi } from 'vitest';
import app from '../index';
import { correoDe, nombrePortada, SECUENCIAS, type RolCorreo } from './contenido';
import { armarCorreo, procesarSecuencias } from './envio';

const ENV = {
  SUPABASE_URL: 'https://db.test',
  SUPABASE_ANON_KEY: 'anon',
  SUPABASE_SERVICE_ROLE_KEY: 'srv',
  WEBHOOK_SECRET: 'hook',
  RESEND_API_KEY: 'k',
  ALLOWED_ORIGINS: '',
} as unknown as Env;
const CTX = {
  waitUntil() {},
  passThroughOnException() {},
  props: {},
} as unknown as ExecutionContext;
const pedir = (ruta: string, init?: RequestInit) =>
  app.fetch(new Request(`https://api.domixmensajeria.com${ruta}`, init), ENV, CTX);
const todos = (Object.keys(SECUENCIAS) as RolCorreo[]).flatMap((r) =>
  Object.keys(SECUENCIAS[r]).map((p) => [r, p] as const),
);
const PUB = resolve(import.meta.dirname, '../../../../apps/cliente/public/correo');

afterEach(() => vi.unstubAllGlobals());

describe('correos por rol', () => {
  it.each(todos)('%s/%s está completo', (rol, paso) => {
    const c = correoDe(rol, paso, { nombre: 'Ana Ruiz', empresa: 'Moda', baja: 'https://x.co/b' })!;
    const { subject, html, text } = armarCorreo(rol, paso, {
      nombre: 'Ana Ruiz',
      baja: 'https://x.co/b',
    })!;
    expect(subject.length).toBeLessThan(62);
    expect(html + text).not.toMatch(/\{nombre\}|\{empresa\}|undefined|\*/);
    expect(html).toContain('Dejar de recibir estos correos');
    expect(html).toContain('utm_campaign=');
    expect(html.length).toBeLessThan(100_000); // Gmail corta los correos más pesados
    expect(c.blog!.articulos).toHaveLength(2);
    expect(existsSync(`${PUB}/${nombrePortada(rol, paso)}.jpg`)).toBe(true);
    for (const [, f] of html.matchAll(/correo\/f\/([\w-]+)\.jpg/g))
      expect(existsSync(`${PUB}/f/${f}.jpg`), f).toBe(true);
    for (const b of SECUENCIAS[rol][paso]!.blog)
      expect(ARTICULOS.some((a) => a.slug === b)).toBe(true);
  });
  it('sin nombre no queda una coma suelta', () => {
    expect(armarCorreo('repartidor', 'hola')!.subject).toBe('Ya casi arrancas con Domix');
    expect(correoDe('cliente', 'hola')!.titulo).toBe('Hola. ¿Qué te llevamos hoy?');
  });
  it('el nombre no puede meter código en el correo', () => {
    expect(armarCorreo('cliente', 'hola', { nombre: '<img/src=x>' })!.html).not.toContain(
      '<img/src',
    );
  });
  it('se abre en el navegador, y lo que no existe da 404', async () => {
    expect((await pedir('/api/correos/ver/empresa/hola')).status).toBe(200);
    expect((await pedir('/api/correos/ver/empresa/nada')).status).toBe(404);
    expect((await pedir('/api/correos/ver/constructor/name')).status).toBe(404);
  });
  it('la prueba exige sesión del equipo', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json([])),
    );
    expect((await pedir('/api/correos/prueba', { method: 'POST', body: '{}' })).status).toBe(401);
  });
});

function base(filas: object[], extra: Record<string, unknown> = {}) {
  const enviados: Array<{ to: string[]; headers?: Record<string, string> }> = [];
  const cambios: string[] = [];
  const consultas: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (u: string, i?: RequestInit) => {
      const url = String(u);
      consultas.push(url);
      if (url.includes('resend')) {
        enviados.push(JSON.parse(String(i?.body)));
        return Response.json({ id: '1' });
      }
      if (i?.method === 'PATCH') {
        cambios.push(String(i.body));
        return new Response(null, { status: 204 });
      }
      if (url.includes('secuencia_correos?enviado_at')) return Response.json(filas);
      for (const [k, v] of Object.entries(extra)) if (url.includes(k)) return Response.json(v);
      return Response.json([]);
    }),
  );
  return { enviados, cambios, consultas };
}
const fila = (o: object) => ({
  id: 'f1',
  email: 'a@x.co',
  nombre: 'Ana',
  rol: 'empresa',
  paso: 'dia2',
  ref: 'r1',
  baja_token: 'ab12',
  ...o,
});
const LUNES = new Date('2026-12-28T15:00:00Z');
const NOCHE = new Date('2026-12-28T04:00:00Z');

describe('envío de secuencias', () => {
  it('envía con botón de baja y marca la fila', async () => {
    const b = base([fila({})], { cuentas_empresa: [{ nombre_comercio: 'Moda', is_active: true }] });
    expect(await procesarSecuencias(ENV, LUNES)).toEqual({ enviados: 1, omitidos: 0, fallos: 0 });
    expect(b.enviados[0]!.headers!['List-Unsubscribe']).toContain('/api/correos/baja?t=ab12');
    expect(b.cambios[0]).toContain('enviado_at');
  });
  it('de noche solo pide las bienvenidas', async () => {
    const b = base([]);
    await procesarSecuencias(ENV, NOCHE);
    expect(b.consultas[0]).toContain('paso=eq.hola');
  });
  it('respeta la baja, el permiso del cliente y el registro ya terminado', async () => {
    const baja = base([fila({})], { correos_baja: [{ email: 'a@x.co' }] });
    expect((await procesarSecuencias(ENV, LUNES)).omitidos).toBe(1);
    expect(baja.enviados).toHaveLength(0);
    const cliente = base([fila({ rol: 'cliente', paso: 'cliente_dia3' })], {
      acepta_promociones: false,
    });
    expect((await procesarSecuencias(ENV, LUNES)).omitidos).toBe(1);
    expect(cliente.enviados).toHaveLength(0);
    const listo = base([fila({ rol: 'repartidor', paso: 'terminar_1' })], {
      solicitudes_conductor: [{ estado: 'aprobada' }],
    });
    expect((await procesarSecuencias(ENV, LUNES)).omitidos).toBe(1);
    expect(listo.enviados).toHaveLength(0);
  });
  it('abrir el enlace de baja no da de baja; confirmarlo sí', async () => {
    const t = 'a'.repeat(64);
    const b = base([], { 'baja_token=eq': [{ email: 'a@x.co' }] });
    expect((await pedir(`/api/correos/baja?t=${t}`)).status).toBe(200);
    expect(b.consultas.some((x) => x.includes('/correos_baja'))).toBe(false);
    expect((await pedir(`/api/correos/baja?t=${t}`, { method: 'POST' })).status).toBe(200);
    expect(b.consultas.some((x) => x.includes('/correos_baja'))).toBe(true);
  });
});
