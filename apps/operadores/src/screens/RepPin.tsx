import { copFormatter } from '@domix/core/format';
import { sonar, useDomixFeedback } from '@domix/ui';
import { Delete } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import s from '../lib/app.module.css';
import { useCourierSession } from '../lib/CourierSessionProvider';
import { aTuFavor, usePorcentajes, useTrabajos } from '../lib/jobs';
import { Marco, Portada, Volver } from '../lib/Marco';
import c from './RepPin.module.css';

const TECLAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];

export function RepPin() {
  const { verifyDeliveryPin } = useCourierSession();
  const { activo } = useTrabajos(false);
  const pct = usePorcentajes();
  const { toast } = useDomixFeedback();
  const [pin, setPin] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [hecho, setHecho] = useState<number | null>(null);

  const teclear = (t: string) =>
    setPin((v) => (t === '⌫' ? v.slice(0, -1) : /^\d$/.test(t) ? (v + t).slice(0, 4) : v));

  const entregar = async () => {
    if (pin.length !== 4 || !activo || enviando) return;
    setEnviando(true);
    const bien = await verifyDeliveryPin(activo.id, pin);
    setEnviando(false);
    if (!bien) {
      toast('PIN incorrecto. Pídeselo de nuevo al cliente.', 'warn');
      setPin('');
      return;
    }
    sonar('llegada');
    setHecho(aTuFavor(activo, pct));
  };

  // En computador también se puede escribir con el teclado.
  const alTeclear = useRef<(k: string) => void>(() => undefined);
  useEffect(() => {
    alTeclear.current = (k) => {
      if (k === 'Enter') void entregar();
      else teclear(k === 'Backspace' ? '⌫' : k);
    };
  });
  useEffect(() => {
    const t = (e: KeyboardEvent) => alTeclear.current(e.key);
    window.addEventListener('keydown', t);
    return () => window.removeEventListener('keydown', t);
  }, []);

  if (hecho != null) {
    return (
      <Marco menu={false}>
        <div role="main" className={c.listo}>
          <img src="/fotos/entrega-puerta.webp" alt="" />
          <div>
            <p>Entrega confirmada</p>
            <h1 className={s.cifra}>+{copFormatter(hecho)}</h1>
            <p>Ya suma a tus ganancias. Buen trabajo.</p>
            <Link to="/home" className={s.boton}>
              Seguir recibiendo pedidos
            </Link>
            <Link to="/ganancias" className={s.enlace}>
              Ver mis ganancias
            </Link>
          </div>
        </div>
      </Marco>
    );
  }

  return (
    <Marco menu={false}>
      <div role="main" className={c.pagina}>
        <div className={c.lado}>
          <Portada
            foto="entrega-puerta"
            foco="50% 24%"
            titulo="Pídele el PIN al cliente"
            texto="Lo tiene en la app y en su mensaje de confirmación."
          />
          <div className={c.volver}>
            <Volver a="/home/entrega" />
          </div>
        </div>
        <div className={c.teclado}>
          <div aria-live="polite" aria-label={`${pin.length} de 4 números`} className={c.casillas}>
            {[0, 1, 2, 3].map((i) => (
              <span key={i} data-on={i === pin.length || undefined}>
                {pin[i] ?? ''}
              </span>
            ))}
          </div>
          <div className={c.teclas}>
            {TECLAS.map((t, i) =>
              t ? (
                <button
                  key={t}
                  type="button"
                  onClick={() => teclear(t)}
                  aria-label={t === '⌫' ? 'Borrar' : t}
                  data-borrar={t === '⌫' || undefined}
                >
                  {t === '⌫' ? <Delete size={26} aria-hidden="true" /> : t}
                </button>
              ) : (
                <span key={`vacio${i}`} />
              ),
            )}
          </div>
          <button
            type="button"
            onClick={() => void entregar()}
            disabled={pin.length !== 4 || enviando}
            className={s.boton}
          >
            {enviando ? 'Confirmando…' : pin.length === 4 ? 'Entregar' : 'Escribe los 4 números'}
          </button>
        </div>
      </div>
    </Marco>
  );
}
