import { opinionesPanel, opinionMostrar, type OpinionPanel } from '@domix/api/rpcs';
import { useDomixFeedback } from '@domix/ui';
import { Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import s from './AdminEmpresas.module.css';

/** Calificaciones de entregas reales; aquí se elige cuáles salen en las páginas. */
export function AdminOpiniones() {
  const { toast } = useDomixFeedback();
  const [lista, setLista] = useState<OpinionPanel[] | null>(null);
  useEffect(() => {
    let vivo = true;
    void opinionesPanel().then(({ data }) => vivo && setLista(Array.isArray(data) ? data : []));
    return () => {
      vivo = false;
    };
  }, []);
  const cambiar = async (o: OpinionPanel) => {
    const { data } = await opinionMostrar(o.id, !o.visible);
    if (!data?.ok) return toast('No se guardó el cambio.', 'warn');
    setLista((v) => v?.map((x) => (x.id === o.id ? { ...x, visible: !o.visible } : x)) ?? v);
  };
  return (
    <div role="main" className={s.pagina}>
      <h1>Opiniones</h1>
      <div className={s.fila}>
        {(lista ?? []).map((o) => (
          <article key={o.id}>
            <span className={s.estrellas} aria-label={`${o.estrellas} de 5 estrellas`}>
              {Array.from({ length: o.estrellas }, (_, i) => (
                <Star key={i} size={17} fill="currentColor" aria-hidden="true" />
              ))}
            </span>
            <b>{o.nombre}</b>
            <p>{o.texto ?? 'Sin comentario'}</p>
            {o.texto && o.permite ? (
              <button type="button" aria-pressed={o.visible} onClick={() => void cambiar(o)}>
                {o.visible ? 'Quitar de la web' : 'Mostrar en la web'}
              </button>
            ) : (
              <small>{o.texto ? 'No dio permiso para publicarla' : ''}</small>
            )}
          </article>
        ))}
        {lista && !lista.length ? (
          <p className={s.nada}>Aparecen cuando un cliente califica su entrega.</p>
        ) : null}
      </div>
    </div>
  );
}
