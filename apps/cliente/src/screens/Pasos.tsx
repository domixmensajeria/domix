import { copFormatter, normTel, telefonoValido } from '@domix/core';
import { CampoCelular, sonar, useDomixFeedback } from '@domix/ui';
import { ArrowRight, Lock } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { Asistente, estilosAsistente as s, FotoPaso, Opciones, type Foto } from '../lib/Asistente';
import { useClientSession } from '../lib/ClientSessionProvider';
import { NotaUsd } from '../lib/dolares';
import { MetodosPago } from '../lib/MetodosPago';
import { AVISO_NECESIDAD, faltaNecesidad, MAXIMO, PREGUNTA } from '../lib/necesita';
import { usePedidoLogic } from '../lib/pedidoDraft';
import { NOMBRE_SERVICIO } from '../lib/resumenPedido';
import { useConfirmarPedido } from '../lib/useConfirmarPedido';
import { useMetodosPago } from '../lib/useMetodosPago';
import { useRuta } from '../lib/useRuta';
import { useAutorizo } from '../legal/useAutorizo';

type Paso = 'necesita' | 'tu' | 'recibe' | 'pago' | 'codigo';
const TAMANO = ['Chico', 'Mediano', 'Grande'] as const;
const NOTA_TAMANO = ['Cabe en la mano', 'Hasta 10 kg', 'Hasta 20 kg'];
/** Una por pregunta: qué va, quién pide, quién recibe y cómo paga. */
const FOTOS: Record<string, readonly Foto[]> = {
  domicilio: [
    ['farmacia', '50% 22%'],
    ['en-casa', '50% 26%'],
    ['entrega-puerta', '60% 24%'],
    ['entrega-sol', '50% 24%'],
  ],
  mandado: [
    ['mercado', '50% 22%'],
    ['en-casa', '50% 26%'],
    ['mercado-casa', '50% 26%'],
    ['entrega-sol', '50% 24%'],
  ],
  mensajeria: [
    ['equipo', '50% 42%'],
    ['tienda', '50% 22%'],
    ['entrega-puerta', '60% 24%'],
    ['reparto', '50% 22%'],
  ],
  encomienda: [
    ['encomienda', '50% 24%'],
    ['en-casa', '50% 26%'],
    ['entrega-sol', '50% 24%'],
    ['van', '50% 56%'],
  ],
};
const corto = (t: string) => t.split(',')[0] ?? t;

/** El pedido después de las direcciones: una pregunta por pantalla hasta que sale a repartidor. */
export function Pasos() {
  const session = useClientSession();
  const navigate = useNavigate();
  const lugar = useLocation();
  const { toast } = useDomixFeedback();
  const { draft, update, cot } = usePedidoLogic();
  const { calculando, cruzaCiudad } = useRuta();
  const autorizo = useAutorizo('pedido');
  const { confirmar, enviando } = useConfirmarPedido(draft, cot);
  const { metodos, valor, elegir } = useMetodosPago(draft, update, cot.total);
  const [nombre, setNombre] = useState(() => localStorage.getItem('domix_cliente_nombre') ?? '');
  const [celular, setCelular] = useState(() => localStorage.getItem('domix_cliente_phone') ?? '');
  const [yo, setYo] = useState(!draft.receiverName);
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [espera, setEspera] = useState(0);
  // Se decide al entrar: el paso no desaparece mientras la persona escribe.
  const [pideDatos] = useState(
    () => !session.verified || nombre.trim().length < 2 || autorizo.nodo !== null,
  );
  const mandado = draft.svc === 'mandado';
  const pregunta = PREGUNTA[draft.svc];
  const telefono = session.verified && session.phone ? session.phone : celular;

  const pasos: Paso[] = ['necesita', ...(pideDatos ? (['tu'] as const) : []), 'recibe', 'pago'];
  const pedido = (lugar.state as { paso?: Paso } | null)?.paso ?? 'necesita';
  const actual: Paso = pedido === 'codigo' || pasos.includes(pedido) ? pedido : 'necesita';
  const n = actual === 'codigo' ? pasos.length : pasos.indexOf(actual) + 1;
  const ir = (p: Paso) => {
    setError(null);
    void navigate(lugar.pathname, { state: { paso: p } });
  };

  const detalle = () => (mandado ? '' : (TAMANO[draft.tam] ?? ''));
  // Con el celular confirmado el pedido sale solo.
  const [saliendo, setSaliendo] = useState(false);
  const enviado = useRef(false);
  useEffect(() => {
    if (!saliendo || !session.verified || enviado.current) return;
    enviado.current = true;
    void confirmar({ nombre, celular: telefono, metodo: valor, detalle: detalle() }).finally(() => {
      enviado.current = false;
      setSaliendo(false);
      setOcupado(false);
    });
    // Solo cuando el celular queda confirmado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saliendo, session.verified]);
  useEffect(() => {
    if (espera <= 0) return;
    const t = window.setTimeout(() => setEspera(espera - 1), 1000);
    return () => window.clearTimeout(t);
  }, [espera]);

  if (!enviando && !saliendo && (!draft.pickup || !draft.dropoff))
    return <Navigate to="/pedir" replace />;
  if (cruzaCiudad) return <Navigate to="/pedir" replace />;

  const pedirCodigo = async (canal?: 'sms') => {
    const r = await session.sendOtp(normTel(telefono), canal).catch(() => 'error' as const);
    if (r === 'ok') setEspera(45);
    return r;
  };
  const mandar = async () => {
    // Con pago en línea el celular se confirma al pagar; en efectivo o saldo, antes de salir.
    if (valor === 'card' || session.verified) {
      void confirmar({ nombre, celular: telefono, metodo: valor, detalle: detalle() });
      return;
    }
    setOcupado(true);
    const r = await pedirCodigo();
    if (r === 'ok') {
      setOcupado(false);
      setCodigo('');
      ir('codigo');
    } else if (r === 'omitido') {
      session.acceptPhoneWithoutOtp(telefono);
      setSaliendo(true);
    } else {
      setOcupado(false);
      setError('No pudimos enviarte el código. Intenta de nuevo o paga en línea.');
    }
  };
  const revisarCodigo = async (c: string) => {
    if (c.length < 6 || ocupado) return;
    setOcupado(true);
    setError(null);
    const ok = await session.confirmOtp(normTel(telefono), c).catch(() => false);
    if (ok) return setSaliendo(true);
    setOcupado(false);
    setCodigo('');
    setError('Ese código no es correcto o ya venció.');
  };

  const seguir = () => {
    setError(null);
    if (actual === 'necesita') {
      if (faltaNecesidad(draft)) return setError(AVISO_NECESIDAD);
      ir(pideDatos ? 'tu' : 'recibe');
    } else if (actual === 'tu') {
      if (nombre.trim().length < 2) return setError('Escribe tu nombre.');
      if (!telefonoValido(telefono)) return setError('Revisa tu celular.');
      const falta = autorizo.revisar();
      if (falta) return setError(falta);
      autorizo.guardar({ telefono: normTel(telefono) });
      localStorage.setItem('domix_cliente_nombre', nombre.trim());
      localStorage.setItem('domix_cliente_phone', normTel(telefono));
      ir('recibe');
    } else if (actual === 'recibe') {
      if (yo) update({ receiverName: nombre.trim(), receiverPhone: normTel(telefono) });
      else {
        if (draft.receiverName.trim().length < 2) return setError('Escribe quién recibe.');
        if (!telefonoValido(draft.receiverPhone))
          return setError('Revisa el celular de quien recibe.');
      }
      ir('pago');
    } else if (actual === 'pago') void mandar();
    else void revisarCodigo(codigo);
  };

  const total = cot.listo && !calculando ? copFormatter(cot.total) : '…';
  const ultimo = actual === 'pago' || actual === 'codigo';
  const trabajando = enviando || ocupado || saliendo;
  const texto = trabajando
    ? 'Un momento…'
    : actual === 'codigo'
      ? 'Confirmar'
      : actual === 'pago'
        ? valor === 'card'
          ? 'Pagar'
          : 'Pedir ahora'
        : 'Continuar';
  const volver = () => {
    if (actual === 'necesita') void navigate('/pedir');
    else void navigate(-1);
  };
  const atajo = (x: string) => {
    sonar('toque');
    const antes = draft.necesita.trim();
    if (!antes.includes(x))
      update({ necesita: `${antes ? `${antes}, ` : ''}${x}: `.slice(0, MAXIMO) });
  };

  const TITULOS: Record<Paso, [string, string?]> = {
    necesita: [pregunta.titulo],
    tu: ['¿Quién pide?', 'Te escribimos solo por este pedido.'],
    recibe: ['¿Quién recibe?'],
    pago: ['¿Cómo pagas?'],
    codigo: ['Confirma tu celular', `Escribe el código que enviamos al ${telefono}.`],
  };
  const [titulo, ayuda] = TITULOS[actual];
  const fotos = FOTOS[draft.svc]!;
  const cual = { necesita: 1, tu: 2, recibe: 3, pago: 4, codigo: 2 }[actual];

  return (
    <Asistente
      titulo={titulo}
      {...(ayuda ? { ayuda } : {})}
      paso={n}
      total={pasos.length}
      fotos={fotos}
      foto={cual}
      onVolver={volver}
      accion={{
        texto,
        onClick: seguir,
        disabled: trabajando || (ultimo && !cot.listo),
        Icono: ultimo ? Lock : ArrowRight,
      }}
      resumen={{ titulo: total, texto: cot.listo ? `Llega en ${cot.etaMin} min` : 'Calculando' }}
      lado={
        <div className={s.foto}>
          <FotoPaso fotos={fotos} paso={cual} />
          <h2>{NOMBRE_SERVICIO[draft.svc]}</h2>
          <dl>
            <div>
              <dt>{mandado ? 'Vamos a' : 'Recogemos'}</dt>
              <dd>{corto(draft.pickupText)}</dd>
            </div>
            <div>
              <dt>Entregamos</dt>
              <dd>{corto(draft.dropoffText)}</dd>
            </div>
            {n > 1 && draft.necesita ? (
              <div>
                <dt>Detalle</dt>
                <dd>{draft.necesita}</dd>
              </div>
            ) : null}
            <div>
              <dt>Llega en</dt>
              <dd>{cot.listo ? `${cot.etaMin} min` : '…'}</dd>
            </div>
          </dl>
          <strong>{total}</strong>
        </div>
      }
    >
      {actual === 'necesita' ? (
        <>
          <label className={s.campo}>
            <span>{NOMBRE_SERVICIO[draft.svc]}</span>
            <textarea
              rows={4}
              maxLength={MAXIMO}
              aria-required="true"
              aria-label={pregunta.titulo}
              placeholder={pregunta.ejemplo}
              value={draft.necesita}
              onChange={(e) => update({ necesita: e.target.value })}
            />
          </label>
          <div className={s.atajos}>
            {pregunta.atajos.map((x) => (
              <button key={x} type="button" onClick={() => atajo(x)}>
                {x}
              </button>
            ))}
          </div>
          {mandado ? (
            <label className={s.fila}>
              <span>
                <b>¿Hay que comprar algo?</b>
                <small>Valor aproximado, va aparte</small>
              </span>
              <input
                inputMode="numeric"
                aria-label="Valor aproximado de la compra"
                placeholder="$0"
                value={draft.compra ? copFormatter(draft.compra) : ''}
                onChange={(e) =>
                  update({
                    compra: Math.min(2_000_000, Number(e.target.value.replace(/\D/g, '')) || 0),
                  })
                }
              />
            </label>
          ) : (
            <Opciones
              etiqueta="Tamaño"
              valor={TAMANO[draft.tam] ?? null}
              opciones={TAMANO.map((t, i) => ({ id: t, nombre: t, nota: NOTA_TAMANO[i]! }))}
              onElegir={(t) => update({ tam: TAMANO.indexOf(t) })}
            />
          )}
        </>
      ) : actual === 'tu' ? (
        <>
          <label className={s.campo}>
            <span>Tu nombre</span>
            <input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              autoComplete="name"
              placeholder="Nombre y apellido"
            />
          </label>
          {session.verified ? null : (
            <CampoCelular etiqueta="Tu WhatsApp" value={celular} onChange={setCelular} />
          )}
          {autorizo.nodo}
        </>
      ) : actual === 'recibe' ? (
        <>
          <Opciones
            etiqueta="Quién recibe"
            valor={yo ? 'yo' : 'otra'}
            opciones={[
              { id: 'yo', nombre: 'Yo' },
              { id: 'otra', nombre: 'Otra persona' },
            ]}
            onElegir={(v) => {
              setYo(v === 'yo');
              if (v === 'otra' && draft.receiverName === nombre.trim())
                update({ receiverName: '', receiverPhone: '' });
            }}
          />
          {yo ? null : (
            <>
              <label className={s.campo}>
                <span>Su nombre</span>
                <input
                  value={draft.receiverName}
                  onChange={(e) => update({ receiverName: e.target.value })}
                  placeholder="Quién recibe"
                />
              </label>
              <CampoCelular
                etiqueta="Su celular"
                value={draft.receiverPhone}
                onChange={(v) => update({ receiverPhone: v })}
              />
            </>
          )}
          <label className={s.campo}>
            <span>Señas de {corto(draft.dropoffText)} (opcional)</span>
            <input
              value={draft.notes}
              maxLength={160}
              onChange={(e) => update({ notes: e.target.value })}
              placeholder="Casa azul, segundo piso"
            />
          </label>
        </>
      ) : actual === 'pago' ? (
        <>
          <MetodosPago metodos={metodos} valor={valor} onElegir={elegir} />
          <button
            type="button"
            role="switch"
            aria-checked={draft.turbo}
            className={s.fila}
            onClick={() => {
              sonar('toque');
              update({ turbo: !draft.turbo });
            }}
          >
            <span>
              <b>Turbo</b>
              <small>Sale de primero por $3.500</small>
            </span>
            <i aria-hidden="true" />
          </button>
          <NotaUsd />
        </>
      ) : (
        <>
          <input
            className={s.codigo}
            inputMode="numeric"
            autoComplete="one-time-code"
            aria-label="Código de 6 dígitos"
            value={codigo}
            onChange={(e) => {
              const c = e.target.value.replace(/\D/g, '').slice(0, 6);
              setCodigo(c);
              if (c.length === 6) void revisarCodigo(c);
            }}
          />
          <button
            type="button"
            className={s.enlace}
            disabled={espera > 0}
            onClick={() =>
              void pedirCodigo('sms').then((r) =>
                toast(
                  r === 'ok'
                    ? 'Te lo enviamos por mensaje de texto.'
                    : 'No pudimos enviarlo ahora.',
                  r === 'ok' ? 'success' : 'warn',
                ),
              )
            }
          >
            {espera > 0 ? `Reenviar en ${espera} s` : 'No me llegó, enviar por SMS'}
          </button>
        </>
      )}
      {error ? (
        <p role="alert" className={s.error}>
          {error}
        </p>
      ) : null}
      {actual === 'necesita' ? (
        <Link to="/pedir?servicio=1" className={s.enlace}>
          Cambiar servicio
        </Link>
      ) : null}
    </Asistente>
  );
}
