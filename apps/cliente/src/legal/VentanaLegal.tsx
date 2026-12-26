import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { documento, FECHA, type IdLegal } from './documentos';
import styles from './legal.module.css';
import { TextoLegal } from './TextoLegal';

/** Documento en ventana: se lee sin perder lo que se estaba llenando. */
export default function VentanaLegal({ id, cerrar }: { id: IdLegal; cerrar: () => void }) {
  const ref = useRef<HTMLDialogElement | null>(null);
  const doc = documento(id);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  if (!doc) return null;
  return createPortal(
    <dialog
      ref={ref}
      className={styles.ventana}
      aria-label={doc.titulo}
      onClose={cerrar}
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close();
      }}
    >
      <header>
        <h1>{doc.titulo}</h1>
        <button type="button" aria-label="Cerrar" onClick={() => ref.current?.close()}>
          <X size={19} />
        </button>
      </header>
      <div className={styles.cuerpo} tabIndex={0} role="region" aria-label={doc.titulo}>
        <p className={styles.fecha}>Vigente desde el {FECHA}</p>
        <TextoLegal doc={doc} />
      </div>
      <button type="button" className={styles.listo} onClick={() => ref.current?.close()}>
        Entendido
      </button>
    </dialog>,
    document.body,
  );
}
