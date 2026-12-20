import { caliAvisarme, caliGuardarEquipaje, caliReservar, iniciarPagoCaliWompi } from '@domix/api';
import {
  EQUIPAJE_CALI,
  copFormatter,
  liquidacionPuestoCali,
  normTel,
  tallaEquipaje,
  telefonoValido,
  textoEquipaje,
  type Equipaje,
} from '@domix/core';
import { PRECIO_PUESTO_REFERENCIA } from '@domix/core/pricing';
import { CampoCelular, Carro, trackDomixEvent, useDomixFeedback } from '@domix/ui';
import {
  ArrowLeft,
  ArrowRight,
  ArrowRightLeft,
  BellRing,
  Check,
  Lock,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  Ticket,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { BarraFlotante } from '../lib/BarraFlotante';
import {
  claveDia,
  etiquetaDia,
  guardarTicketCali,
  horaCorta,
  useSalidasCali,
  type TicketCali,
} from '../lib/cali';
import { useClientSession } from '../lib/ClientSessionProvider';
import { ActivarAvisos } from '../lib/pedidoActivo';
import styles from './CaliViaje.module.css';

const FRANJAS = [
  { id: 'cualquiera', nombre: 'A cualquier hora' },
  { id: 'manana', nombre: 'En la mañana' },
  { id: 'tarde', nombre: 'En la tarde' },
] as const;

const semana = () => {
  const b = new Date();
  return Array.from({ length: 7 }, (_, n) =>
    new Date(b.getFullYear(), b.getMonth(), b.getDate() + n).toISOString(),
  );
};
const fechaIso = (iso: string) => {
  const d = new Date(iso);
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
};
const fechaLarga = (iso: string) =>
  new Date(iso).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });

/**
 * Viajes a Cali en tres pasos. Si ese día hay carro publicado: viaje y puesto, datos y pago.
 * Si todavía no hay: viaje y puesto, datos y aviso apenas se publique.
 */
export function CaliViaje() {
  const session = useClientSession();
  const navigate = useNavigate();
  const { toast } = useDomixFeedback();
  const [ida, setIda] = useState(true);
  const de = ida ? 'Buenaventura' : 'Cali';
  const a = ida ? 'Cali' : 'Buenaventura';
  const { salidas, error } = useSalidasCali(de);

  const [base] = useState(semana);
  const [diaElegido, setDia] = useState<string | null>(null);
  const [salidaId, setSalidaId] = useState<number | null>(null);
  const [franja, setFranja] = useState<(typeof FRANJAS)[number]['id']>('cualquiera');
  const [puestoElegido, setPuesto] = useState<number | null>(1);
  const [paso, setPaso] = useState(0);
  const [nombre, setNombre] = useState(() => localStorage.getItem('domix_cliente_nombre') ?? '');
  const [celular, setCelular] = useState(() => localStorage.getItem('domix_cliente_phone') ?? '');
  const [personas, setPersonas] = useState(1);
  const [equipaje, setEquipaje] = useState<Equipaje>({});
  const [nota, setNota] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  // La semana siempre se ve; las salidas publicadas más adelante agregan su día.
  const dias = [
    ...new Map([...base, ...(salidas ?? []).map((x) => x.hora)].map((i) => [claveDia(i), i])),
  ].sort((x, y) => +new Date(x[1]) - +new Date(y[1]));
  const conCarro = new Set((salidas ?? []).map((x) => claveDia(x.hora)));
  const dia = diaElegido ?? dias.find(([k]) => conCarro.has(k))?.[0] ?? dias[1]![0];
  const iso = dias.find(([k]) => k === dia)?.[1] ?? dias[1]![1];
  const delDia = (salidas ?? []).filter((x) => claveDia(x.hora) === dia);
  const salida = delDia.find((x) => x.id === salidaId) ?? delDia[0] ?? null;

  const ocupados = salida?.ocupados ?? [];
  const puesto =
    puestoElegido !== null &&
    puestoElegido <= (salida?.puestos_totales ?? 4) &&
    !ocupados.includes(puestoElegido)
      ? puestoElegido
      : null;
  const libres = salida ? Math.max(0, salida.puestos_totales - ocupados.length) : 4;
  const liq = liquidacionPuestoCali(salida?.precio ?? PRECIO_PUESTO_REFERENCIA);
  const telefono = session.verified && session.phone ? session.phone : celular;
  const maletas = textoEquipaje(equipaje);
  const pasos = ['Viaje', 'Tus datos', salida ? 'Pago' : 'Aviso'];
  const titulo = aviso
    ? 'Te avisamos'
    : paso === 0
      ? `Viaja a ${a}`
      : paso === 1
        ? '¿Quién viaja?'
        : 'Confirma y paga';

  const recordar = () => {
    localStorage.setItem('domix_cliente_phone', normTel(telefono));
    localStorage.setItem('domix_cliente_nombre', nombre.trim());
  };

  const pedirAviso = async () => {
    setEnviando(true);
    recordar();
    const { data, error: fallo } = await caliAvisarme({
      origen: de,
      fecha: fechaIso(iso),
      franja,
      puesto,
      personas,
      nombre: nombre.trim(),
      telefono: normTel(telefono),
    });
    setEnviando(false);
    if (fallo || !data?.ok || !data.codigo) {
      toast(data?.error ?? 'No pudimos guardar tu aviso. Intenta de nuevo.', 'warn');
      return;
    }
    trackDomixEvent({ eventName: 'Lead', metadata: { service: 'cali_aviso' } });
    setAviso(data.codigo);
  };

  const pagar = async () => {
    if (!salida || !puesto) return;
    recordar();
    setEnviando(true);
    const { data, error: fallo } = await caliReservar({
      salida_id: salida.id,
      nombre: nombre.trim(),
      telefono: normTel(telefono),
      puesto,
      equipaje: tallaEquipaje(equipaje),
      metodo_pago: 'wompi',
      device_token: session.deviceToken,
    });
    const r = data as (Partial<TicketCali> & { ok?: boolean; error?: string }) | null;
    if (fallo || !r || r.ok === false || !r.codigo) {
      setEnviando(false);
      toast(
        r?.error ?? fallo?.message ?? 'No pudimos apartar el puesto. Intenta con otro.',
        'warn',
      );
      setPaso(0);
      return;
    }
    const detalle = await caliGuardarEquipaje({
      p_codigo: r.codigo,
      p_telefono: normTel(telefono),
      p_detalle: equipaje,
      p_nota: nota,
    });
    if (detalle.error) toast('No guardamos el detalle del equipaje. Díselo al conductor.', 'warn');
    guardarTicketCali({ ...(r as TicketCali), equipaje_detalle: equipaje, nota: nota.trim() });
    trackDomixEvent({
      eventName: 'InitiateCheckout',
      value: liq.abono30,
      metadata: { service: 'cali' },
    });
    const pago = await iniciarPagoCaliWompi(r.codigo, telefono);
    if (pago.data?.url) {
      window.location.assign(pago.data.url);
      return;
    }
    setEnviando(false);
    toast(
      'Tu puesto está apartado 30 minutos, pero el pago no abrió. Inténtalo desde tu ticket.',
      'warn',
    );
    navigate('/cali/ticket');
  };

  const seguir = () => {
    if (enviando) return;
    if (paso === 0) {
      if (!puesto) return void toast('Toca un asiento libre del carro.', 'warn');
      setPaso(1);
    } else if (paso === 1) {
      if (nombre.trim().length < 2) return void toast('Escribe tu nombre.', 'warn');
      if (!telefonoValido(telefono))
        return void toast('Escribe un celular colombiano de 10 dígitos.', 'warn');
      if (salida) setPaso(2);
      else void pedirAviso();
    } else void pagar();
  };

  const volver = () => {
    if (aviso) {
      setAviso(null);
      setPaso(0);
    } else setPaso(paso - 1);
  };

  const barraPasos = (
    <ol
      className={styles.pasos}
      aria-label={`Paso ${aviso ? 3 : paso + 1} de 3: ${pasos[aviso ? 2 : paso]}`}
    >
      {pasos.map((t, i) => {
        const n = aviso ? 2 : paso;
        return (
          <li key={t} data-hecho={i < n || Boolean(aviso)} data-ahora={i === n && !aviso}>
            <i>{i < n || aviso ? <Check size={13} strokeWidth={3} aria-hidden="true" /> : i + 1}</i>
            {t}
          </li>
        );
      })}
    </ol>
  );

  return (
    <div className={styles.pantalla} data-paso={aviso ? 'listo' : paso}>
      <div className={styles.contenido}>
        <section className={styles.escena} aria-label="Tu carro">
          <header className={styles.cabeza}>
            {paso > 0 || aviso ? (
              <button type="button" aria-label="Volver al paso anterior" onClick={volver}>
                <ArrowLeft size={20} />
              </button>
            ) : (
              <Link to="/logistica" aria-label="Volver">
                <ArrowLeft size={20} />
              </Link>
            )}
            <Link to="/cali/ticket" className={styles.tickets}>
              <Ticket size={18} aria-hidden="true" /> Mis tickets
            </Link>
          </header>
          {aviso ? (
            <img
              src="/intro/camioneta-via.webp"
              alt="Camioneta blanca en la vía a Cali"
              className={styles.foto}
            />
          ) : paso > 0 ? (
            <img
              src="/intro/camioneta.webp"
              alt="Camioneta blanca de placa blanca"
              className={styles.foto}
            />
          ) : (
            <>
              <div className={styles.carro}>
                <Carro
                  recorte
                  luces={false}
                  total={salida?.puestos_totales ?? 4}
                  ocupados={ocupados}
                  elegido={puesto}
                  onElegir={setPuesto}
                />
              </div>
              {ocupados.length ? (
                <p className={styles.leyenda}>Los asientos oscuros ya están reservados</p>
              ) : null}
            </>
          )}
        </section>

        <section className={styles.hoja}>
          {barraPasos}

          {aviso ? (
            <div className={styles.cuerpo}>
              <h1>Listo, {nombre.trim().split(' ')[0]}. Nosotros te avisamos</h1>
              <p className={styles.suave}>
                Quieres viajar de {de} a {a} el {fechaLarga(iso)}.
              </p>
              <ol className={styles.sigue}>
                <li data-hecho="true">
                  <b>Tu aviso quedó guardado</b>
                  <span>Código {aviso}</span>
                </li>
                <li>
                  <b>Un conductor publica la salida</b>
                  <span>Te escribimos al WhatsApp {normTel(telefono)}</span>
                </li>
                <li>
                  <b>Apartas el puesto con {copFormatter(liq.abono30)}</b>
                  <span>Pago seguro en línea (30%)</span>
                </li>
                <li>
                  <b>Subes, dictas tu PIN y viajas</b>
                  <span>Le pagas {copFormatter(liq.saldo70)} al conductor · ruta monitoreada</span>
                </li>
              </ol>
              <div className={styles.acciones}>
                <ActivarAvisos
                  codigo={aviso}
                  className={styles.seguir}
                  texto="Avisarme también en este celular"
                />
                <a
                  className={styles.otro}
                  href={`https://wa.me/573157924906?text=${encodeURIComponent(
                    `Hola Domix, quiero viajar de ${de} a ${a} el ${fechaLarga(iso)}. Mi código es ${aviso}.`,
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MessageCircle size={18} aria-hidden="true" /> Hablar con Domix
                </a>
                <button type="button" className={styles.otro} onClick={volver}>
                  Elegir otro día
                </button>
              </div>
            </div>
          ) : (
            <form
              className={styles.cuerpo}
              onSubmit={(e) => {
                e.preventDefault();
                seguir();
              }}
            >
              <h1>{titulo}</h1>

              {paso === 0 ? (
                <>
                  <div className={styles.ruta}>
                    <div>
                      <span>Sales de</span>
                      <b>{de}</b>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIda(!ida);
                        setDia(null);
                        setSalidaId(null);
                      }}
                      aria-label="Invertir sentido"
                    >
                      <ArrowRightLeft size={18} aria-hidden="true" />
                    </button>
                    <div>
                      <span>Llegas a</span>
                      <b>{a}</b>
                    </div>
                  </div>

                  <h2>¿Qué día viajas?</h2>
                  <div role="group" aria-label="Día" className={styles.dias}>
                    {dias.map(([k, i]) => {
                      const d = etiquetaDia(i);
                      return (
                        <button
                          key={k}
                          type="button"
                          aria-pressed={k === dia}
                          aria-label={`${fechaLarga(i)}${conCarro.has(k) ? ', hay carro' : ''}`}
                          onClick={() => {
                            setDia(k);
                            setSalidaId(null);
                          }}
                        >
                          <span>{d.dia}</span>
                          <b>{d.num}</b>
                          {conCarro.has(k) ? <i aria-hidden="true" /> : null}
                        </button>
                      );
                    })}
                  </div>

                  <h2>¿A qué hora?</h2>
                  {delDia.length ? (
                    <div role="group" aria-label="Salidas" className={styles.horas}>
                      {delDia.map((x) => {
                        const n = Math.max(0, x.puestos_totales - x.ocupados.length);
                        return (
                          <button
                            key={x.id}
                            type="button"
                            disabled={!n}
                            aria-pressed={salida?.id === x.id}
                            onClick={() => setSalidaId(x.id)}
                          >
                            <b>{horaCorta(x.hora)}</b>
                            <span>
                              {n === 1
                                ? '¡Falta 1 puesto para salir!'
                                : n > 1
                                  ? `Faltan ${n} puestos`
                                  : 'Carro lleno'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <>
                      <div role="group" aria-label="Hora preferida" className={styles.horas}>
                        {FRANJAS.map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            aria-pressed={franja === f.id}
                            onClick={() => setFranja(f.id)}
                          >
                            <b>{f.nombre}</b>
                          </button>
                        ))}
                      </div>
                      <p className={styles.nota} aria-live="polite">
                        <BellRing size={18} aria-hidden="true" />
                        {error
                          ? 'No pudimos cargar las salidas. Déjanos tus datos y te avisamos.'
                          : salidas === null
                            ? 'Buscando carros para ese día…'
                            : 'Todavía no hay carro publicado ese día. Déjanos tus datos y te escribimos apenas salga.'}
                      </p>
                    </>
                  )}

                  <div className={styles.eleccion} aria-live="polite">
                    <div>
                      <b>
                        {puesto ? `Puesto ${puesto}` : libres ? 'Elige tu puesto' : 'Carro lleno'}
                      </b>
                      <span>
                        {puesto === 1
                          ? 'Adelante, junto al conductor'
                          : puesto
                            ? 'Atrás'
                            : 'Toca un asiento del carro'}
                      </span>
                    </div>
                    <strong>{copFormatter(liq.precio)}</strong>
                  </div>
                </>
              ) : null}

              {paso === 1 ? (
                <>
                  <p className={styles.suave}>
                    {fechaLarga(iso)}
                    {salida ? `, ${horaCorta(salida.hora)}` : ''} · {de} a {a} · Puesto {puesto}
                  </p>
                  <label className={styles.campo}>
                    Nombre y apellido
                    <input
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                      autoComplete="name"
                    />
                  </label>
                  {session.verified ? null : (
                    <CampoCelular
                      etiqueta="Celular con WhatsApp"
                      value={celular}
                      onChange={setCelular}
                    />
                  )}
                  {salida ? (
                    <>
                      <h2>¿Qué llevas?</h2>
                      <ul className={styles.articulos}>
                        {EQUIPAJE_CALI.map((x) => {
                          const n = equipaje[x.id] ?? 0;
                          const cambiar = (v: number) =>
                            setEquipaje((e) => ({ ...e, [x.id]: Math.min(3, Math.max(0, v)) }));
                          return (
                            <li key={x.id}>
                              <i aria-hidden="true">{x.icono}</i>
                              <div>
                                <b>{x.nombre}</b>
                                <small>{x.nota}</small>
                              </div>
                              <Contador
                                valor={n}
                                min={0}
                                max={3}
                                nombre={x.nombre}
                                cambiar={cambiar}
                              />
                            </li>
                          );
                        })}
                      </ul>
                      <label className={styles.campo}>
                        Algo que el conductor deba saber (opcional)
                        <input
                          value={nota}
                          maxLength={140}
                          onChange={(e) => setNota(e.target.value)}
                        />
                      </label>
                    </>
                  ) : (
                    <div className={styles.fila}>
                      <div>
                        <b>¿Cuántos viajan?</b>
                        <span>{copFormatter(liq.precio * personas)} en total</span>
                      </div>
                      <Contador
                        valor={personas}
                        min={1}
                        max={4}
                        nombre="persona"
                        cambiar={setPersonas}
                      />
                    </div>
                  )}
                </>
              ) : null}

              {paso === 2 && salida ? (
                <>
                  <dl className={styles.resumen}>
                    <div>
                      <dt>Sale</dt>
                      <dd>
                        {etiquetaDia(salida.hora).dia} {etiquetaDia(salida.hora).num},{' '}
                        {horaCorta(salida.hora)}
                      </dd>
                    </div>
                    <div>
                      <dt>Puesto</dt>
                      <dd>{puesto ?? '—'}</dd>
                    </div>
                    <div>
                      <dt>Pasajero</dt>
                      <dd>{nombre.trim()}</dd>
                    </div>
                    <div>
                      <dt>Vehículo</dt>
                      <dd>{salida.placa ?? 'Por asignar'}</dd>
                    </div>
                  </dl>
                  {maletas.length ? <p className={styles.suave}>{maletas.join('   ')}</p> : null}
                  {salida.punto_encuentro ? (
                    <a
                      className={styles.punto}
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${salida.punto_encuentro}, ${salida.origen}`)}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MapPin size={16} aria-hidden="true" /> {salida.punto_encuentro}
                    </a>
                  ) : null}
                  <ol className={styles.pagos}>
                    <li data-hecho="true">
                      <div>
                        <b>Abono ahora</b>
                        <span>Asegura tu puesto</span>
                      </div>
                      <strong>{copFormatter(liq.abono30)}</strong>
                    </li>
                    <li>
                      <div>
                        <b>Al subir</b>
                        <span>Directo al conductor</span>
                      </div>
                      <strong>{copFormatter(liq.saldo70)}</strong>
                    </li>
                  </ol>
                  <p className={styles.medios}>
                    <Lock size={14} aria-hidden="true" /> Pasarela segura: tarjeta, PSE, Nequi,
                    Daviplata o Bancolombia · Monitoreo en vivo en ruta
                  </p>
                </>
              ) : null}

              <div className={styles.pie}>
                <button type="submit" className={styles.seguir} disabled={enviando || !libres}>
                  {enviando
                    ? salida
                      ? 'Abriendo pago seguro…'
                      : 'Guardando…'
                    : paso === 0
                      ? 'Continuar'
                      : paso === 2
                        ? `Pagar ${copFormatter(liq.abono30)}`
                        : salida
                          ? 'Ir al pago'
                          : 'Avisarme cuando haya carro'}
                  {enviando ? null : paso === 1 && !salida ? (
                    <BellRing size={19} aria-hidden="true" />
                  ) : (
                    <ArrowRight size={19} aria-hidden="true" />
                  )}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
      {paso === 0 && !aviso ? <BarraFlotante /> : null}
    </div>
  );
}

function Contador({
  valor,
  min,
  max,
  nombre,
  cambiar,
}: {
  valor: number;
  min: number;
  max: number;
  nombre: string;
  cambiar: (n: number) => void;
}) {
  return (
    <div className={styles.contador}>
      <button
        type="button"
        onClick={() => cambiar(valor - 1)}
        disabled={valor <= min}
        aria-label={`Quitar ${nombre}`}
      >
        <Minus size={17} />
      </button>
      <output>{valor}</output>
      <button
        type="button"
        onClick={() => cambiar(valor + 1)}
        disabled={valor >= max}
        aria-label={`Agregar ${nombre}`}
      >
        <Plus size={17} />
      </button>
    </div>
  );
}
