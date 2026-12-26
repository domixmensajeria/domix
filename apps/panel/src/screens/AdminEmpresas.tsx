import {
  empresaDespachoMover,
  empresaIngresoRecibir,
  empresasPanel,
  type DespachoEmpresa,
  type EmpresaPanel,
  type EstadoDespacho,
  type IngresoEmpresa,
} from '@domix/api/empresa';
import { escucharVivo } from '@domix/api/vivo';
import { copFormatter } from '@domix/core';
import { useDomixFeedback } from '@domix/ui';
import { ArrowRight, PackageCheck, Phone } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import s from './AdminEmpresas.module.css';

const PASOS: Array<{ id: EstadoDespacho; n: string; sigue?: [EstadoDespacho, string] }> = [
  { id: 'nuevo', n: 'Por empacar', sigue: ['empacado', 'Ya está empacado'] },
  { id: 'empacado', n: 'Empacados', sigue: ['en_camino', 'Salió a entrega'] },
  { id: 'en_camino', n: 'En camino', sigue: ['entregado', 'Entregado'] },
  { id: 'entregado', n: 'Entregados' },
];
const EMPAQUE = { sobre: 'Sobre', bolsa: 'Bolsa', caja: 'Caja', fragil: 'Caja frágil' };
const dia = (f: string) =>
  new Date(`${f}T12:00:00`).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric' });

/** Empresas: cajas que llegan a la bodega y envíos por empacar y entregar. */
export function AdminEmpresas() {
  const { openModal, toast } = useDomixFeedback();
  const [d, setD] = useState<{
    empresas: EmpresaPanel[];
    ingresos: IngresoEmpresa[];
    despachos: DespachoEmpresa[];
  } | null>(null);
  const cargar = useCallback(async () => {
    const { data } = await empresasPanel();
    if (data) setD(data);
  }, []);
  useEffect(() => {
    const t0 = window.setTimeout(() => void cargar(), 0);
    const t = window.setInterval(() => void cargar(), 20000);
    const callar = escucharVivo(['panel'], () => void cargar());
    return () => {
      window.clearTimeout(t0);
      window.clearInterval(t);
      callar();
    };
  }, [cargar]);

  const recibir = (i: IngresoEmpresa) => {
    const total = new Map<number, { n: string; c: number }>();
    for (const x of i.cajas.flatMap((c) => c.items))
      total.set(x.id, { n: x.nombre, c: (total.get(x.id)?.c ?? 0) + x.cantidad });
    openModal({
      title: `Recibir ${i.codigo}`,
      subtitle: `${i.empresa ?? ''}: cuenta lo que llegó. Eso entra al inventario.`,
      fields: [
        ...[...total].map(([id, x]) => ({
          name: `p${id}`,
          label: `${x.n} (anunció ${x.c})`,
          type: 'number' as const,
          defaultValue: String(x.c),
          required: true,
        })),
        { name: 'nota', label: 'Novedades', placeholder: 'Caja golpeada, faltó algo…' },
      ],
      confirmLabel: 'Recibir en bodega',
      onConfirm: async (v) => {
        const contado = Object.fromEntries(
          [...total.keys()].map((id) => [String(id), Math.max(0, Number(v[`p${id}`]) || 0)]),
        );
        const { data, error } = await empresaIngresoRecibir(i.codigo, contado, v.nota);
        if (error || !data?.ok) throw new Error(data?.error ?? 'No se guardó.');
        await cargar();
        toast('Listo, ya está en su inventario.', 'success');
      },
    });
  };
  const mover = async (x: DespachoEmpresa, estado: EstadoDespacho, seguimiento?: string) => {
    const { data, error } = await empresaDespachoMover(x.codigo, estado, seguimiento);
    if (error || !data?.ok) throw new Error(data?.error ?? 'No se guardó el cambio.');
    await cargar();
  };
  const avanzar = (x: DespachoEmpresa, sigue: [EstadoDespacho, string]) => {
    if (sigue[0] !== 'en_camino')
      return void mover(x, sigue[0]).catch((e: Error) => toast(e.message, 'warn'));
    openModal({
      title: 'Salió a entrega',
      subtitle:
        'Si lo lleva un repartidor, escribe el código del pedido: la empresa lo verá en el mapa.',
      fields: [{ name: 'codigo', label: 'Código del pedido (opcional)' }],
      confirmLabel: 'Guardar',
      onConfirm: (v) => mover(x, 'en_camino', v.codigo),
    });
  };

  return (
    <div role="main" className={s.pagina}>
      <h1>Empresas</h1>
      {d?.ingresos.length ? (
        <section>
          <h2>Cajas por llegar</h2>
          <div className={s.fila}>
            {d.ingresos.map((i) => (
              <article key={i.codigo}>
                <small>
                  {i.codigo}, {dia(i.fecha)}
                </small>
                <b>{i.empresa}</b>
                <p>
                  {i.cajas.length} {i.cajas.length === 1 ? 'caja' : 'cajas'} a {i.bodega}.{' '}
                  {i.modo === 'recogen' ? `Recoger en ${i.direccion}` : 'Las lleva la empresa'}
                </p>
                <button type="button" onClick={() => recibir(i)}>
                  <PackageCheck size={18} aria-hidden="true" /> Recibir
                </button>
              </article>
            ))}
          </div>
        </section>
      ) : null}
      <section>
        <h2>Envíos</h2>
        <div className={s.tablero}>
          {PASOS.map((p) => {
            const lista = (d?.despachos ?? []).filter((x) => x.estado === p.id);
            return (
              <div key={p.id}>
                <h3>
                  {p.n} <span>{lista.length}</span>
                </h3>
                {lista.map((x) => (
                  <article key={x.codigo}>
                    <small>
                      {x.empresa}, {x.codigo}
                    </small>
                    <b>{x.destinatario}</b>
                    <p>
                      {x.direccion}, {x.ciudad}
                    </p>
                    <ul>
                      {x.items.map((i) => (
                        <li key={i.id}>
                          {i.cantidad} {i.nombre}
                        </li>
                      ))}
                    </ul>
                    <p>
                      {EMPAQUE[x.empaque]}
                      {x.nota ? `. ${x.nota}` : ''}
                    </p>
                    <footer>
                      <a href={`tel:+57${x.telefono}`} aria-label={`Llamar a ${x.destinatario}`}>
                        <Phone size={17} aria-hidden="true" />
                      </a>
                      {p.sigue ? (
                        <button type="button" onClick={() => avanzar(x, p.sigue!)}>
                          {p.sigue[1]} <ArrowRight size={16} aria-hidden="true" />
                        </button>
                      ) : null}
                    </footer>
                  </article>
                ))}
                {!lista.length ? <p className={s.nada}>Nada aquí</p> : null}
              </div>
            );
          })}
        </div>
      </section>
      <section>
        <h2>Cuentas</h2>
        <div className={s.cuentas}>
          {(d?.empresas ?? []).map((e) => (
            <div key={e.id}>
              <span>
                <b>{e.nombre}</b>
                <small>
                  {e.contacto}, {e.telefono}
                </small>
              </span>
              <span>
                <b>{e.unidades}</b>
                <small>en bodega</small>
              </span>
              <span>
                <b>{e.envios_mes}</b>
                <small>envíos este mes</small>
              </span>
              <span>
                <b>{copFormatter(e.tarifa)}</b>
                <small>por envío</small>
              </span>
            </div>
          ))}
          {d && !d.empresas.length ? <p className={s.nada}>Todavía no hay empresas.</p> : null}
        </div>
      </section>
    </div>
  );
}
