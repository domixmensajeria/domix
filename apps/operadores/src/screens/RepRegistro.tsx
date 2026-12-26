import { registroConductor } from '@domix/api';
import { datosAutorizar } from '@domix/api/rpcs';
import { normTel, telefonoValido, VERSION_LEGAL } from '@domix/core';
import { domix_logo_blanco } from '@domix/assets';
import { CampoCelular, trackDomixEvent, useAutorizaciones, useDomixFeedback } from '@domix/ui';
import { ArrowLeft, Copy } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { FotoPaso, type Toma } from '../lib/Escena';
import s from '../lib/app.module.css';
import c from './RepRegistro.module.css';

const ERRORES: Record<string, string> = {
  nombre_invalido: 'Escribe tu nombre completo.',
  celular_invalido: 'Escribe un celular válido (10 dígitos en Colombia o con indicativo +).',
  clave_corta: 'La clave debe tener al menos 6 caracteres.',
  telefono_registrado: 'Ese celular ya tiene cuenta. Entra con tu clave.',
  inscripcion_existente: 'Ese celular ya tiene una inscripción en revisión.',
  demasiadas_solicitudes: 'Hay muchas solicitudes ahora mismo. Intenta en unos minutos.',
  verificacion_invalida: 'Falta verificar tu celular.',
  no_encontrada: 'No encontramos ese ticket con ese celular.',
};

type Respuesta = { ok?: boolean; error?: string; ticket?: string; estado?: string; notas?: string };
type Tipo = 'moto' | 'placa_blanca';

const OFICIOS: Record<
  Tipo,
  { foto: string; foco: string; dato: string; nombre: string; texto: string }
> = {
  moto: {
    foto: 'domi-moto',
    foco: '55% 26%',
    dato: '60% de cada servicio',
    nombre: 'Reparto en moto',
    texto: 'Domicilios, mandados y trámites en Buenaventura.',
  },
  placa_blanca: {
    foto: 'equipaje',
    foco: '50% 22%',
    dato: 'Hasta $67.500 por pasajero',
    nombre: 'Conduzco placa blanca',
    texto: 'Viajes y encomiendas entre Buenaventura y Cali.',
  },
};

/** Una por pregunta, y la última al terminar. */
const FOTOS: Record<Tipo, readonly Toma[]> = {
  moto: [
    ['domi-moto', '55% 26%'],
    ['reparto', '50% 20%'],
    ['equipo', '50% 40%'],
    ['entrega-sol', '50% 24%'],
  ],
  placa_blanca: [
    ['camioneta-via', '50% 62%'],
    ['equipaje', '50% 16%'],
    ['viajeros', '50% 22%'],
    ['pasajera', '50% 22%'],
  ],
};

export function RepRegistro() {
  const { openModal, toast } = useDomixFeedback();
  const [tipo, setTipo] = useState<Tipo | null>(() => {
    const t = new URLSearchParams(window.location.search).get('tipo');
    return t === 'moto' || t === 'placa_blanca' ? t : null;
  });
  const [paso, setPaso] = useState(0);
  const [nombre, setNombre] = useState('');
  const [celular, setCelular] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [ticket, setTicket] = useState('');
  const autorizo = useAutorizaciones('conductor', VERSION_LEGAL, datosAutorizar);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!tipo || enviando) return;
    const tel = normTel(celular);
    if (paso === 0 && nombre.trim().length < 3) return setError(ERRORES.nombre_invalido!);
    if (paso === 1 && !telefonoValido(celular)) return setError(ERRORES.celular_invalido!);
    if (paso < 2) {
      setError('');
      return setPaso(paso + 1);
    }
    if (clave.length < 6) return setError(ERRORES.clave_corta!);
    const falta = autorizo.revisar();
    if (falta) return setError(falta);
    setError('');
    setEnviando(true);
    autorizo.guardar({ telefono: tel });
    const { data, error: fallo } = await registroConductor('iniciar_rapido', {
      tipo,
      nombre: nombre.trim(),
      telefono: tel,
      clave,
    });
    setEnviando(false);
    const r = data as Respuesta | null;
    if (r?.error === 'telefono_registrado' || r?.error === 'inscripcion_existente') setPaso(1);
    if (fallo || !r?.ok || !r.ticket)
      return setError(ERRORES[r?.error ?? ''] ?? 'No pudimos crear tu cuenta. Intenta de nuevo.');
    trackDomixEvent({ eventName: 'CompleteRegistration', metadata: { tipo } });
    setTicket(r.ticket);
  };

  const consultar = () =>
    openModal({
      title: 'Consultar mi inscripción',
      subtitle: 'Escribe tu ticket y el celular con el que te inscribiste.',
      fields: [
        { name: 'ticket', label: 'Código del ticket', placeholder: 'INS-', required: true },
        { name: 'celular', label: 'Celular', type: 'tel', required: true },
      ],
      confirmLabel: 'Consultar',
      onConfirm: async (v) => {
        const { data, error: fallo } = await registroConductor('estado', {
          ticket: (v.ticket ?? '').trim().toUpperCase(),
          telefono: (v.celular ?? '').replace(/\D/g, '').slice(-10),
        });
        const r = data as Respuesta | null;
        if (fallo || !r?.ok)
          throw new Error(ERRORES[r?.error ?? ''] ?? 'No pudimos consultar el ticket.');
        toast(
          `Ticket ${r.ticket ?? v.ticket}: ${r.estado ?? 'en revisión'}${r.notas ? ` · ${r.notas}` : ''}.`,
          'info',
        );
      },
    });

  if (!tipo) {
    return (
      <div className={s.app}>
        <div role="main" className={c.elegir}>
          <header>
            <Link to="/" aria-label="Volver" className={s.redondo}>
              <ArrowLeft size={21} aria-hidden="true" />
            </Link>
            <img
              src={domix_logo_blanco}
              alt="Domix Mensajería y Logística"
              width="900"
              height="616"
            />
          </header>
          <h1 className={s.titulo}>¿Cómo quieres usar Domix?</h1>
          <div className={c.oficios}>
            {(Object.keys(OFICIOS) as Tipo[]).map((k) => {
              const o = OFICIOS[k];
              return (
                <button key={k} type="button" onClick={() => setTipo(k)} className={s.foto}>
                  <img src={`/fotos/${o.foto}.webp`} alt="" style={{ objectPosition: o.foco }} />
                  <span className={s.dato}>{o.dato}</span>
                  <b>{o.nombre}</b>
                  <p>{o.texto}</p>
                </button>
              );
            })}
            <Link to="/registro/empresa" className={s.foto}>
              <img src="/fotos/bodega.webp" alt="" style={{ objectPosition: '50% 14%' }} />
              <span className={s.dato}>Bodega y envíos</span>
              <b>Tengo una empresa</b>
              <p>Guarda tu inventario y despacha cada venta.</p>
            </Link>
          </div>
          <button type="button" onClick={consultar} className={s.enlace}>
            Ya me inscribí, consultar mi ticket
          </button>
          <p className={`${s.suave} ${c.legal}`} style={{ textAlign: 'center' }}>
            ¿Ya tienes cuenta? <Link to="/">Inicia sesión</Link>
          </p>
        </div>
      </div>
    );
  }

  const o = OFICIOS[tipo];
  return (
    <div className={s.app}>
      <div role="main" className={c.datos}>
        <section className={`${s.foto} ${c.lado}`}>
          <FotoPaso fotos={FOTOS[tipo]} paso={ticket ? 4 : paso + 1} />
          {ticket ? null : (
            <button
              type="button"
              onClick={() => {
                setError('');
                if (paso) setPaso(paso - 1);
                else setTipo(null);
              }}
              aria-label="Volver"
              className={`${s.redondo} ${c.volver}`}
            >
              <ArrowLeft size={21} aria-hidden="true" />
            </button>
          )}
          <span className={s.dato}>{o.dato}</span>
          <b>{o.nombre}</b>
        </section>
        {ticket ? (
          <div className={c.forma}>
            <h1 className={s.titulo}>¡Listo, {nombre.trim().split(' ')[0]}!</h1>
            <p className={s.suave}>Guarda este código. Con él consultas cómo va tu inscripción.</p>
            <button
              type="button"
              className={c.ticket}
              onClick={() =>
                void navigator.clipboard
                  .writeText(ticket)
                  .then(() => toast('Código copiado.', 'success'))
              }
            >
              <b>{ticket}</b> <Copy size={20} aria-label="Copiar" />
            </button>
            <p className={s.suave}>
              Ya puedes entrar a conocer tu panel y ver qué documentos pendientes (SOAT, licencia)
              debes cargar para empezar a recibir servicios.
            </p>
            <Link to="/" className={s.boton}>
              Entrar a mi panel
            </Link>
          </div>
        ) : (
          <form className={c.forma} onSubmit={(e) => void enviar(e)} noValidate>
            <ol className={c.pasos} aria-label={`Paso ${paso + 1} de 3`}>
              {[0, 1, 2].map((i) => (
                <li key={i} data-hecho={i <= paso || undefined} />
              ))}
            </ol>
            <h1 className={s.titulo}>
              {['¿Cómo te llamas?', '¿Cuál es tu celular?', 'Crea tu clave'][paso]}
            </h1>
            {paso === 0 ? (
              <label className={s.campo}>
                Nombre completo
                <span>
                  <input
                    key="nombre"
                    autoFocus
                    autoComplete="name"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                  />
                </span>
              </label>
            ) : paso === 1 ? (
              <CampoCelular oscuro etiqueta="Celular" value={celular} onChange={setCelular} />
            ) : (
              <>
                <label className={s.campo}>
                  Mínimo 6 caracteres
                  <span>
                    <input
                      key="clave"
                      type="password"
                      autoFocus
                      autoComplete="new-password"
                      value={clave}
                      onChange={(e) => setClave(e.target.value)}
                    />
                  </span>
                </label>
                {autorizo.nodo}
              </>
            )}
            {error ? (
              <p role="alert" className={s.error}>
                {error}
              </p>
            ) : null}
            <button type="submit" disabled={enviando} className={s.boton}>
              {enviando ? 'Creando…' : paso < 2 ? 'Continuar' : 'Crear mi cuenta'}
            </button>
            <p className={`${s.suave} ${c.legal}`}>
              ¿Ya tienes cuenta? <Link to="/">Inicia sesión</Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
