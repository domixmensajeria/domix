import { copFormatter } from '@domix/core';
import { sonar, trackDomixEvent } from '@domix/ui';
import { LogoPago, LogosPago, type Marca } from '@domix/ui/medios';
import { Lock } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Asistente, estilosAsistente as a } from '../lib/Asistente';
import { useClientSession } from '../lib/ClientSessionProvider';
import { TarjetaSaldo } from '../lib/TarjetaSaldo';
import s from './Recargar.module.css';

const MONTOS = [20000, 50000, 100000, 200000];
const MINIMO = 10000;
const MAXIMO = 2_000_000;
const MEDIOS: Array<{ marcas: Marca[]; nombre: string; nota: string }> = [
  { marcas: ['nequi'], nombre: 'Nequi', nota: 'Apruebas en la app' },
  { marcas: ['pse'], nombre: 'PSE', nota: 'Desde cualquier banco' },
  { marcas: ['bancolombia'], nombre: 'Bancolombia', nota: 'Botón o código QR' },
  { marcas: ['daviplata'], nombre: 'DaviPlata', nota: 'Con tu celular' },
];

/** Recargar el Saldo Domix: cuánto, y se paga en la pasarela con el medio que cada uno prefiera. */
export function Recargar() {
  const navigate = useNavigate();
  const session = useClientSession();
  const [monto, setMonto] = useState(50000);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pagar = async () => {
    if (!session.verified) return void navigate('/acceso');
    if (monto < MINIMO) return setError(`La recarga mínima es de ${copFormatter(MINIMO)}.`);
    setOcupado(true);
    setError(null);
    trackDomixEvent({
      eventName: 'InitiateCheckout',
      value: monto,
      currency: 'COP',
      metadata: { wompi_flow: 'cliente_wallet' },
    });
    const url = await session
      .startWalletTopup(monto, localStorage.getItem('domix_cliente_nombre') || 'Cliente Domix')
      .catch(() => null);
    if (url) return window.location.assign(url);
    setOcupado(false);
    setError('No pudimos abrir el pago. Intenta en unos minutos.');
  };

  return (
    <Asistente
      titulo="¿Cuánto recargas?"
      paso={1}
      total={1}
      onVolver={() => navigate('/cuenta')}
      accion={{
        texto: ocupado
          ? 'Abriendo…'
          : session.verified
            ? `Pagar ${copFormatter(monto)}`
            : 'Iniciar sesión',
        onClick: () => void pagar(),
        disabled: ocupado,
        Icono: Lock,
      }}
      resumen={{ titulo: copFormatter(monto), texto: 'Recarga' }}
      lado={
        <div className={s.lado}>
          <TarjetaSaldo quieta />
        </div>
      }
    >
      <label className={`${a.campo} ${s.monto}`}>
        <span>Valor</span>
        <input
          inputMode="numeric"
          aria-label="Valor de la recarga"
          value={monto ? copFormatter(monto) : ''}
          placeholder="$0"
          onChange={(e) =>
            setMonto(Math.min(MAXIMO, Number(e.target.value.replace(/\D/g, '')) || 0))
          }
        />
      </label>
      <div className={s.montos} role="group" aria-label="Valores rápidos">
        {MONTOS.map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={monto === m}
            onClick={() => {
              sonar('toque');
              setMonto(m);
            }}
          >
            {copFormatter(m)}
          </button>
        ))}
      </div>
      <section className={s.medios} aria-label="Con qué puedes pagar">
        <h2>Con qué puedes pagar</h2>
        <div>
          <LogosPago marcas={['visa', 'mastercard', 'amex']} ancho={36} />
          <span>
            <b>Tarjeta</b>
            <small>Crédito o débito</small>
          </span>
        </div>
        {MEDIOS.map((m) => (
          <div key={m.nombre}>
            <LogoPago marca={m.marcas[0]!} />
            <span>
              <b translate="no">{m.nombre}</b>
              <small>{m.nota}</small>
            </span>
          </div>
        ))}
      </section>
      {error ? (
        <p role="alert" className={a.error}>
          {error}
        </p>
      ) : null}
    </Asistente>
  );
}
