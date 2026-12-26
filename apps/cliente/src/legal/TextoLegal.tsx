import type { DocumentoLegal } from './documentos';
import styles from './legal.module.css';

export function TextoLegal({ doc }: { doc: DocumentoLegal }) {
  return (
    <div className={styles.texto}>
      {doc.secciones.map((s) => (
        <section key={s.t}>
          <h2>{s.t}</h2>
          {s.c.map((b, i) =>
            Array.isArray(b) ? (
              <ul key={i}>
                {b.map((x) => {
                  // «Nombre: explicación» resalta el nombre para leer por encima.
                  const k = x.indexOf(': ');
                  return (
                    <li key={x}>
                      {k > 0 && k < 60 ? (
                        <>
                          <b>{x.slice(0, k)}:</b>
                          {x.slice(k + 1)}
                        </>
                      ) : (
                        x
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p key={i}>{b}</p>
            ),
          )}
        </section>
      ))}
    </div>
  );
}
