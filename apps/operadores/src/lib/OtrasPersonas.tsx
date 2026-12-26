import { hilosDelServicio, type OtroHilo } from '@domix/api/hilos';
import { useLlamar } from '@domix/ui/llamada';
import { MessageCircle, Phone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import s from './app.module.css';

/** Quien recibe y la empresa que vende: cada uno con su propia conversación. */
export function OtrasPersonas({ hilo }: { hilo: string }) {
  const llamar = useLlamar();
  const [lista, setLista] = useState<OtroHilo[]>([]);
  useEffect(() => {
    let vivo = true;
    void hilosDelServicio(hilo).then(({ data }) => {
      if (vivo) setLista(Array.isArray(data) ? data : []);
    });
    return () => {
      vivo = false;
    };
  }, [hilo]);
  return lista.map((p) => (
    <div className={s.item} key={p.hilo}>
      <div>
        <b>{p.nombre}</b>
        <small>{p.papel === 'Recibe' ? 'Quien recibe' : 'La empresa'}</small>
      </div>
      <Link to={`/chat/${p.hilo}`} aria-label={`Escribir a ${p.nombre}`} className={s.redondo}>
        <MessageCircle size={21} aria-hidden="true" />
      </Link>
      {llamar ? (
        <button
          type="button"
          onClick={() => llamar(p.hilo, p.nombre)}
          aria-label={`Llamar a ${p.nombre}`}
          className={s.redondo}
        >
          <Phone size={21} aria-hidden="true" />
        </button>
      ) : null}
    </div>
  ));
}
