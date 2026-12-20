import { telIntl } from '@domix/core/format';
import { caliInteresesLista } from '@domix/api/rpcs';
import { MessageCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import styles from './QuierenViajar.module.css';

interface Interes {
  codigo: string;
  origen: string;
  fecha: string;
  franja: string;
  personas: number;
  nombre: string;
  telefono: string;
  avisado_at: string | null;
}

const FRANJA: Record<string, string> = { manana: 'en la mañana', tarde: 'en la tarde' };

/** Pasajeros que pidieron aviso desde la app: sirve para decidir qué salida publicar. */
export function QuierenViajar() {
  const [lista, setLista] = useState<Interes[]>([]);
  useEffect(() => {
    let vivo = true;
    void caliInteresesLista().then(({ data }) => {
      if (vivo && Array.isArray(data)) setLista(data as Interes[]);
    });
    return () => {
      vivo = false;
    };
  }, []);

  return (
    <section className={styles.caja}>
      <h2>Quieren viajar</h2>
      {lista.length ? (
        <ul>
          {lista.map((x) => {
            const dia = new Date(`${x.fecha}T12:00:00`).toLocaleDateString('es-CO', {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
            });
            const destino = x.origen === 'Cali' ? 'Buenaventura' : 'Cali';
            return (
              <li key={x.codigo}>
                <strong>{x.personas}</strong>
                <div>
                  <b>{x.nombre}</b>
                  <span>
                    {dia}
                    {FRANJA[x.franja] ? ` ${FRANJA[x.franja]}` : ''}, a {destino}
                    {x.avisado_at ? ' · ya avisado' : ''}
                  </span>
                </div>
                <a
                  href={`https://wa.me/${telIntl(x.telefono).slice(1)}?text=${encodeURIComponent(`Hola ${x.nombre}, te escribimos de Domix por tu viaje a ${destino} el ${dia}.`)}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Escribir a ${x.nombre}`}
                >
                  <MessageCircle size={19} aria-hidden="true" />
                </a>
              </li>
            );
          })}
        </ul>
      ) : (
        <p>Cuando alguien pida aviso en Viajes a Cali, aparece aquí.</p>
      )}
    </section>
  );
}
