import { empresaRegistrar } from '@domix/api/empresa';
import { datosAutorizar } from '@domix/api/rpcs';
import { normTel, telefonoValido, VERSION_LEGAL } from '@domix/core';
import { CampoCelular, sonar, trackDomixEvent, useAutorizaciones } from '@domix/ui';
import { ArrowLeft } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import s from '../lib/app.module.css';
import { FotoPaso, type Toma } from '../lib/Escena';
import { useCourierSession } from '../lib/CourierSessionProvider';
import { Elegir } from './EmpresaCajas';
import e from './Empresa.module.css';
import c from './RepRegistro.module.css';

const NICHOS = [
  ['moda', 'Moda'],
  ['belleza', 'Belleza'],
  ['alimentos', 'Alimentos'],
  ['salud', 'Salud'],
  ['tecnologia', 'Tecnología'],
  ['repuestos', 'Repuestos'],
  ['importador', 'Importación'],
  ['otro', 'Otro'],
] as const;
const PASOS = [
  '¿Qué vende tu empresa?',
  '¿Cómo se llama?',
  '¿Con quién hablamos?',
  'Crea tu clave',
];

const FOTOS: readonly Toma[] = [
  ['farmacia', '50% 20%'],
  ['bodega', '50% 12%'],
  ['empaque', '50% 16%'],
  ['encomienda', '50% 22%'],
];

/** Alta de empresas, una pregunta por pantalla. */
export function EmpresaRegistro() {
  const navigate = useNavigate();
  const { login } = useCourierSession();
  const pedido = new URLSearchParams(window.location.search).get('nicho');
  const conocido = NICHOS.some(([k]) => k === pedido);
  const [paso, setPaso] = useState(conocido ? 1 : 0);
  const [f, setF] = useState({
    nicho: conocido ? pedido! : 'moda',
    empresa: '',
    nit: '',
    ciudad: 'Buenaventura',
    contacto: '',
    telefono: '',
    correo: '',
    clave: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const autorizo = useAutorizaciones('empresa', VERSION_LEGAL, datosAutorizar);
  const pon = (k: keyof typeof f) => (x: { target: { value: string } }) =>
    setF({ ...f, [k]: x.target.value });

  const seguir = async (x: FormEvent) => {
    x.preventDefault();
    setError(null);
    if (paso === 1 && f.empresa.trim().length < 2) return setError('Escribe el nombre.');
    if (paso === 2) {
      if (f.contacto.trim().length < 2) return setError('Escribe tu nombre.');
      if (!telefonoValido(f.telefono)) return setError('Revisa el celular.');
    }
    if (paso < 3) {
      sonar('toque');
      return setPaso(paso + 1);
    }
    if (f.clave.length < 8) return setError('Usa al menos 8 caracteres.');
    const falta = autorizo.revisar();
    if (falta) return setError(falta);
    setOcupado(true);
    const telefono = normTel(f.telefono);
    autorizo.guardar({ telefono });
    const { data, error: fallo } = await empresaRegistrar({ ...f, telefono });
    if (fallo || !data?.ok) {
      setOcupado(false);
      return setError(data?.error ?? 'No pudimos crear la cuenta. Intenta de nuevo.');
    }
    trackDomixEvent({ eventName: 'CompleteRegistration', metadata: { tipo: 'empresa' } });
    const motivo = await login(telefono, f.clave);
    setOcupado(false);
    void navigate(motivo ? '/' : '/empresa');
  };
  const campo = (k: keyof typeof f, t: string, extra: Record<string, string> = {}) => (
    <label className={s.campo}>
      {t}
      <span>
        <input value={f[k]} onChange={pon(k)} {...extra} />
      </span>
    </label>
  );
  return (
    <div className={s.app}>
      <div role="main" className={c.datos}>
        <section className={`${s.foto} ${c.lado}`}>
          <FotoPaso fotos={FOTOS} paso={paso + 1} />
          <button
            type="button"
            onClick={() => (paso ? setPaso(paso - 1) : navigate('/registro'))}
            aria-label="Volver"
            className={`${s.redondo} ${c.volver}`}
          >
            <ArrowLeft size={21} aria-hidden="true" />
          </button>
          <b>Tu bodega y tus envíos, en un solo lugar</b>
        </section>
        <form className={c.forma} onSubmit={(x) => void seguir(x)} noValidate>
          <ol className={c.pasos} aria-label={`Paso ${paso + 1} de 4`}>
            {PASOS.map((p, i) => (
              <li key={p} data-hecho={i <= paso || undefined} />
            ))}
          </ol>
          <h1 className={s.titulo}>{PASOS[paso]}</h1>
          {paso === 0 ? (
            <div className={e.nichos}>
              <Elegir
                etiqueta="Tu nicho"
                valor={f.nicho}
                opciones={NICHOS}
                onElegir={(n) => setF({ ...f, nicho: n })}
              />
            </div>
          ) : paso === 1 ? (
            <>
              {campo('empresa', 'Nombre de la empresa', { autoComplete: 'organization' })}
              {campo('nit', 'NIT (opcional)', { inputMode: 'numeric' })}
              <Elegir
                etiqueta="Ciudad"
                valor={f.ciudad}
                opciones={[
                  ['Buenaventura', 'Buenaventura'],
                  ['Cali', 'Cali'],
                ]}
                onElegir={(x) => setF({ ...f, ciudad: x })}
              />
            </>
          ) : paso === 2 ? (
            <>
              {campo('contacto', 'Tu nombre', { autoComplete: 'name' })}
              <CampoCelular
                oscuro
                etiqueta="Celular"
                value={f.telefono}
                onChange={(v) => setF({ ...f, telefono: v })}
              />
              {campo('correo', 'Correo (opcional)', { type: 'email', autoComplete: 'email' })}
            </>
          ) : (
            <>
              {campo('clave', 'Mínimo 8 caracteres', {
                type: 'password',
                autoComplete: 'new-password',
              })}
              {autorizo.nodo}
            </>
          )}
          {error ? (
            <p role="alert" className={s.error}>
              {error}
            </p>
          ) : null}
          <button type="submit" disabled={ocupado} className={s.boton}>
            {ocupado ? 'Creando…' : paso < 3 ? 'Continuar' : 'Crear mi cuenta'}
          </button>
          <p className={`${s.suave} ${c.legal}`}>
            ¿Ya tienes cuenta? <Link to="/">Inicia sesión</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
