import { datosResolver, datosSolicitudesLista } from '@domix/api/rpcs';
import { copFormatter } from '@domix/core';
import { useDomixFeedback } from '@domix/ui';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import styles from './AdminDatos.module.css';

interface Solicitud {
  codigo: string;
  tipo: 'copia' | 'corregir' | 'eliminar';
  nombre: string;
  telefono: string;
  correo: string | null;
  detalle: string | null;
  verificado: boolean;
  estado: 'abierta' | 'resuelta';
  creado_at: string;
  saldo: number;
}
const TIPO = { copia: 'Pide copia', corregir: 'Corregir', eliminar: 'Eliminar cuenta' };

/** Días hábiles (sin contar festivos) que lleva abierta; la ley da 15. */
function habiles(desde: string): number {
  let n = 0;
  for (let t = new Date(desde).getTime() + 864e5; t <= Date.now(); t += 864e5) {
    const d = new Date(t).getDay();
    if (d !== 0 && d !== 6) n++;
  }
  return n;
}

/** Solicitudes de datos personales: se cierran aquí y la eliminación borra la cuenta de verdad. */
export function AdminDatos() {
  const { openModal, toast } = useDomixFeedback();
  const [lista, setLista] = useState<Solicitud[] | null>(null);
  const cargar = useCallback(async () => {
    const { data } = await datosSolicitudesLista();
    setLista(Array.isArray(data) ? (data as Solicitud[]) : []);
  }, []);
  useEffect(() => {
    const t = window.setTimeout(() => void cargar(), 0);
    return () => window.clearTimeout(t);
  }, [cargar]);

  const cerrar = (s: Solicitud) =>
    openModal({
      title: s.tipo === 'eliminar' ? '¿Eliminar esta cuenta?' : '¿Ya la respondiste?',
      subtitle:
        s.tipo === 'eliminar'
          ? `Se borran los datos de ${s.nombre}. No se puede deshacer.`
          : 'La solicitud queda cerrada.',
      danger: s.tipo === 'eliminar',
      confirmLabel: s.tipo === 'eliminar' ? 'Sí, eliminar' : 'Sí, cerrar',
      onConfirm: async () => {
        const { error } = await datosResolver(s.codigo);
        if (error) throw new Error(error.message);
        toast(s.tipo === 'eliminar' ? 'Cuenta eliminada.' : 'Solicitud cerrada.', 'success');
        await cargar();
      },
    });

  return (
    <main className={styles.pagina}>
      <Link to="/">Inicio del panel</Link>
      <h1>Datos personales</h1>
      <p>Hay 15 días hábiles para responder cada solicitud.</p>
      {lista === null ? <p>Cargando…</p> : null}
      {lista?.length === 0 ? <p>No hay solicitudes.</p> : null}
      <ul>
        {lista?.map((s) => (
          <li key={s.codigo} data-cerrada={s.estado === 'resuelta' || undefined}>
            <div>
              <b>
                {TIPO[s.tipo]} · {s.nombre}
              </b>
              <span>
                {s.codigo} · {s.telefono}
                {s.correo ? ` · ${s.correo}` : ''}
              </span>
              {s.detalle ? <span>{s.detalle}</span> : null}
              <small>
                {s.estado === 'resuelta'
                  ? 'Resuelta'
                  : `${s.verificado ? 'Celular confirmado' : 'Sin confirmar el celular'} · día ${habiles(s.creado_at)} de 15`}
                {Number(s.saldo) > 0 ? ` · tiene ${copFormatter(Number(s.saldo))} de saldo` : ''}
              </small>
            </div>
            {s.estado === 'abierta' ? (
              <button type="button" onClick={() => cerrar(s)}>
                {s.tipo === 'eliminar' ? 'Eliminar' : 'Cerrar'}
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    </main>
  );
}
