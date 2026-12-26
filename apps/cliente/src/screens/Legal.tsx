import { datosAutorizar, datosSolicitar } from '@domix/api/rpcs';
import { normTel, telefonoValido, VERSION_LEGAL } from '@domix/core';
import { CampoCelular, decidirMedicion, sonar, useDomixFeedback } from '@domix/ui';
import { ChevronRight } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { DOCUMENTOS, documento, FECHA } from '../legal/documentos';
import styles from '../legal/legal.module.css';
import { TextoLegal } from '../legal/TextoLegal';
import { Ajustes } from '../lib/Ajustes';
import { useClientSession } from '../lib/ClientSessionProvider';
import { Volver } from '../lib/Volver';

/** Centro legal: índice y cada documento, con sus controles reales al lado del texto. */
export function Legal() {
  const { pathname } = useLocation();
  const { doc: parametro } = useParams();
  const id = parametro ?? (pathname === '/legal' ? undefined : pathname.slice(1));
  const doc = documento(id);
  return (
    <div className={styles.pantalla}>
      <div className={styles.cabeza}>
        <Volver a={doc ? '/legal' : '/cuenta'} />
        <Ajustes movil />
      </div>
      {doc ? (
        <>
          <h1>{doc.titulo}</h1>
          <p className={styles.resumen}>{doc.resumen}</p>
          <p className={styles.fecha}>Vigente desde el {FECHA}</p>
          {doc.id === 'mis-datos' ? (
            <>
              <MisDatos />
              <Promociones />
            </>
          ) : null}
          {doc.id === 'cookies' ? <Cookies /> : null}
          <TextoLegal doc={doc} />
        </>
      ) : (
        <>
          <h1>Legal y mis datos</h1>
          <p className={styles.resumen}>Todo claro, en palabras sencillas.</p>
          <ul className={styles.lista}>
            {DOCUMENTOS.map((d) => (
              <li key={d.id}>
                <Link to={`/legal/${d.id}`}>
                  <span>
                    <b>{d.titulo}</b>
                    <small>{d.resumen}</small>
                  </span>
                  <ChevronRight size={18} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

const TIPOS = [
  ['eliminar', 'Eliminar'],
  ['corregir', 'Corregir'],
  ['copia', 'Copia'],
] as const;

function MisDatos() {
  const session = useClientSession();
  const [tipo, setTipo] = useState<(typeof TIPOS)[number][0]>('eliminar');
  const [nombre, setNombre] = useState(() => localStorage.getItem('domix_cliente_nombre') ?? '');
  const [celular, setCelular] = useState(() => localStorage.getItem('domix_cliente_phone') ?? '');
  const [detalle, setDetalle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [codigo, setCodigo] = useState<string | null>(null);
  const telefono = session.verified && session.phone ? session.phone : celular;

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (enviando) return;
    if (nombre.trim().length < 2) return setError('Escribe tu nombre.');
    if (!telefonoValido(telefono)) return setError('Revisa tu celular.');
    if (tipo === 'corregir' && detalle.trim().length < 4)
      return setError('Cuéntanos qué dato corregimos.');
    setError(null);
    setEnviando(true);
    const { data } = await datosSolicitar({
      tipo,
      nombre: nombre.trim(),
      telefono: normTel(telefono),
      detalle: detalle.trim(),
      device_token: session.deviceToken,
    });
    setEnviando(false);
    if (!data?.ok || !data.codigo)
      return setError(data?.error ?? 'No pudimos guardar tu solicitud. Intenta de nuevo.');
    sonar('listo');
    setCodigo(data.codigo);
  };

  if (codigo)
    return (
      <div className={styles.caja} role="status">
        <h2>Recibimos tu solicitud</h2>
        <p>
          Tu número es <b translate="no">{codigo}</b>. Te respondemos en máximo 15 días hábiles.
        </p>
      </div>
    );
  return (
    <form className={styles.caja} onSubmit={(e) => void enviar(e)} noValidate>
      <h2>¿Qué necesitas?</h2>
      <div className={styles.opciones} role="group" aria-label="Tipo de solicitud">
        {TIPOS.map(([k, t]) => (
          <button key={k} type="button" aria-pressed={tipo === k} onClick={() => setTipo(k)}>
            {t}
          </button>
        ))}
      </div>
      <label>
        Nombre
        <input value={nombre} autoComplete="name" onChange={(e) => setNombre(e.target.value)} />
      </label>
      {session.verified ? null : (
        <CampoCelular etiqueta="Celular de tu cuenta" value={celular} onChange={setCelular} />
      )}
      {tipo === 'eliminar' ? null : (
        <label>
          {tipo === 'corregir' ? '¿Qué corregimos?' : 'Detalle (opcional)'}
          <textarea
            rows={2}
            maxLength={500}
            value={detalle}
            onChange={(e) => setDetalle(e.target.value)}
          />
        </label>
      )}
      {tipo === 'eliminar' && !session.verified ? (
        <p>
          Para eliminar la cuenta necesitamos saber que eres tú.{' '}
          <Link to="/acceso">Inicia sesión</Link> y vuelve aquí.
        </p>
      ) : null}
      {error ? <p role="alert">{error}</p> : null}
      <button
        type="submit"
        className={styles.boton}
        data-principal
        disabled={enviando || (tipo === 'eliminar' && !session.verified)}
      >
        {enviando ? 'Enviando…' : 'Enviar solicitud'}
      </button>
    </form>
  );
}

function Cookies() {
  return (
    <div className={styles.caja}>
      <h2>Tu decisión</h2>
      <p>Puedes cambiarla cuando quieras.</p>
      <button type="button" className={styles.boton} onClick={() => decidirMedicion(null)}>
        Cambiar cookies
      </button>
    </div>
  );
}

function Promociones() {
  const session = useClientSession();
  const { toast } = useDomixFeedback();
  const [celular, setCelular] = useState(() => localStorage.getItem('domix_cliente_phone') ?? '');
  const telefono = session.verified && session.phone ? session.phone : celular;
  const salir = async () => {
    if (!telefonoValido(telefono)) return void toast('Revisa tu celular.', 'warn');
    const { data } = await datosAutorizar({
      telefono: normTel(telefono),
      correo: localStorage.getItem('domix_cliente_correo') ?? undefined,
      tipo: 'promociones',
      version: VERSION_LEGAL,
      origen: 'baja',
      acepta: false,
    });
    toast(
      data?.ok ? 'Listo. No te enviaremos promociones.' : 'No pudimos guardarlo. Intenta de nuevo.',
      data?.ok ? 'success' : 'warn',
    );
  };
  return (
    <div className={styles.caja}>
      <h2>Dejar de recibir promociones</h2>
      {session.verified ? null : (
        <CampoCelular etiqueta="Tu celular" value={celular} onChange={setCelular} />
      )}
      <button type="button" className={styles.boton} onClick={() => void salir()}>
        Darme de baja
      </button>
    </div>
  );
}
