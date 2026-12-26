import { correoPrueba, correosLista, verCorreo, type RolCorreos } from '@domix/api/functions';
import { correosPanel } from '@domix/api/rpcs';
import { useDomixFeedback } from '@domix/ui';
import { ExternalLink, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import s from './AdminCorreos.module.css';

const CUANDO = (paso: string) =>
  paso === 'hola'
    ? 'Al registrarse'
    : paso === 'terminar_1'
      ? 'Un día sin terminar el registro'
      : paso === 'terminar_2'
        ? 'Tres días sin terminar el registro'
        : `Día ${paso.replace('dia', '')}`;

/** Los correos que recibe cada rol, en orden, con su portada y cuántos han salido. */
export function AdminCorreos() {
  const { toast } = useDomixFeedback();
  const [roles, setRoles] = useState<RolCorreos[] | null>(null);
  const [cuentas, setCuentas] = useState<Record<string, { enviados: number; esperan: number }>>({});
  const [bajas, setBajas] = useState(0);
  const [rol, setRol] = useState('cliente');
  const [enviando, setEnviando] = useState('');

  useEffect(() => {
    let vivo = true;
    void correosLista().then(({ data }) => vivo && setRoles(Array.isArray(data) ? data : []));
    void correosPanel().then(({ data }) => {
      if (!vivo || !data) return;
      setBajas(data.bajas);
      setCuentas(Object.fromEntries(data.pasos.map((p) => [`${p.rol}:${p.paso}`, p])));
    });
    return () => {
      vivo = false;
    };
  }, []);

  const probar = async (paso: string) => {
    setEnviando(paso);
    const { data } = await correoPrueba(rol, paso);
    setEnviando('');
    toast(
      data?.ok ? 'Enviado al correo de Domix.' : 'No se pudo enviar. Intenta de nuevo.',
      data?.ok ? 'success' : 'warn',
    );
  };
  const actual = roles?.find((r) => r.rol === rol);

  return (
    <div role="main" className={s.pagina}>
      <h1>Correos</h1>
      <div className={s.roles} role="group" aria-label="Rol">
        {(roles ?? []).map((r) => (
          <button
            key={r.rol}
            type="button"
            aria-pressed={r.rol === rol}
            onClick={() => setRol(r.rol)}
          >
            {r.nombre}
          </button>
        ))}
      </div>
      {roles && !roles.length ? <p>No pudimos cargar los correos. Recarga la página.</p> : null}
      <ol className={s.lista}>
        {actual?.pasos.map((p) => {
          const c = cuentas[`${rol}:${p.paso}`];
          return (
            <li key={p.paso}>
              <a href={verCorreo(rol, p.paso)} target="_blank" rel="noreferrer">
                <img src={p.portada} alt="" width="600" height="675" loading="lazy" />
                <span>
                  Ver <ExternalLink size={15} aria-hidden="true" />
                </span>
              </a>
              <small>{CUANDO(p.paso)}</small>
              <b>{p.asunto}</b>
              <footer>
                <span>
                  {c?.enviados ?? 0} enviados
                  {c?.esperan ? `, ${c.esperan} en espera` : ''}
                </span>
                <button
                  type="button"
                  disabled={enviando === p.paso}
                  onClick={() => void probar(p.paso)}
                  aria-label={`Enviarme una prueba: ${p.asunto}`}
                  title="Enviarme una prueba"
                >
                  <Send size={17} aria-hidden="true" />
                </button>
              </footer>
            </li>
          );
        })}
      </ol>
      <p className={s.bajas}>{bajas} personas pidieron no recibir más consejos.</p>
    </div>
  );
}
