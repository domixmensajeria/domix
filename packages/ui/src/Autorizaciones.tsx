import { useId, useState, type ReactNode } from 'react';
import styles from './Autorizaciones.module.css';

const CLAVE = 'domix_autoriza';
const SITIO = 'https://domixmensajeria.com';
export type DocAutoriza = 'terminos' | 'privacidad';

export interface RegistroAutorizacion {
  telefono?: string;
  correo?: string;
  tipo: 'datos' | 'promociones';
  version: string;
  origen: string;
  acepta: boolean;
}

const yaAcepto = (version: string) => {
  try {
    return localStorage.getItem(CLAVE) === version;
  } catch {
    return false;
  }
};

/**
 * Autorizaciones antes de guardar datos: términos, tratamiento de datos y, aparte y opcional,
 * promociones. Nunca vienen marcadas. Una vez aceptadas no se vuelven a pedir hasta que cambie la versión.
 */
export function useAutorizaciones(
  origen: string,
  /** Versión vigente de los textos (`VERSION_LEGAL`). */
  version: string,
  registrar: (r: RegistroAutorizacion) => PromiseLike<{ data?: { ok?: boolean } | null }>,
  abrir?: (doc: DocAutoriza) => void,
) {
  const id = useId();
  const [hecho, setHecho] = useState(() => yaAcepto(version));
  const [terminos, setTerminos] = useState(false);
  const [datos, setDatos] = useState(false);
  const [promos, setPromos] = useState(false);
  const [falta, setFalta] = useState(false);

  const enlace = (doc: DocAutoriza, texto: string) => (
    <a
      href={`${SITIO}/${doc}`}
      target="_blank"
      rel="noreferrer"
      onClick={(e) => {
        if (!abrir) return;
        e.preventDefault();
        abrir(doc);
      }}
    >
      {texto}
    </a>
  );
  const casilla = (
    k: string,
    valor: boolean,
    poner: (v: boolean) => void,
    texto: ReactNode,
    requerida = true,
  ) => (
    <div className={styles.fila} data-falta={(requerida && falta && !valor) || undefined}>
      <input
        id={`${id}${k}`}
        type="checkbox"
        checked={valor}
        required={requerida}
        aria-invalid={(requerida && falta && !valor) || undefined}
        onChange={(e) => poner(e.target.checked)}
      />
      <label htmlFor={`${id}${k}`}>{texto}</label>
    </div>
  );

  return {
    /** Devuelve el aviso que hay que mostrar, o `null` si todo está aceptado. */
    revisar(): string | null {
      if (hecho || (terminos && datos)) return null;
      setFalta(true);
      return 'Marca las dos casillas para continuar.';
    },
    /** Deja la prueba de la autorización junto al celular. */
    guardar(persona: { telefono?: string; correo?: string }) {
      if (hecho) return;
      const base = { ...persona, version, origen };
      // Solo se deja de preguntar cuando la prueba quedó guardada en la base.
      void registrar({ ...base, tipo: 'datos', acepta: true }).then(({ data }) => {
        if (!data?.ok) return;
        try {
          localStorage.setItem(CLAVE, version);
        } catch {
          /* se vuelve a pedir la próxima vez */
        }
      });
      if (promos)
        void registrar({ ...base, tipo: 'promociones', acepta: true }).then(() => undefined);
      setHecho(true);
    },
    nodo: hecho ? null : (
      <fieldset className={styles.grupo}>
        <legend>Tus autorizaciones</legend>
        {casilla('t', terminos, setTerminos, <>Acepto los {enlace('terminos', 'términos')}</>)}
        {casilla(
          'd',
          datos,
          setDatos,
          <>Autorizo el {enlace('privacidad', 'tratamiento de mis datos')} (Ley 1581 de 2012)</>,
        )}
        {casilla(
          'p',
          promos,
          setPromos,
          'Quiero recibir consejos y promociones por correo (opcional)',
          false,
        )}
      </fieldset>
    ),
  };
}
