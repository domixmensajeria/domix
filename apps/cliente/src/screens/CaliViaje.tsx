import {
  caliAvisarme,
  caliGuardarEquipaje,
  caliReservar,
  iniciarPagoCaliWompi,
  suscribirPush,
} from '@domix/api';
import {
  copFormatter,
  diaColombia,
  EQUIPAJE_CALI,
  liquidacionPuestoCali,
  normTel,
  tallaEquipaje,
  telefonoValido,
  textoEquipaje,
  type Equipaje,
} from '@domix/core';
import { CampoCelular, precargarCabina, sonar, trackDomixEvent, useDomixFeedback } from '@domix/ui';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  BellRing,
  Check,
  ChevronRight,
  Lock,
  Minus,
  Package,
  Ticket,
  UserRound,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Ajustes } from '../lib/Ajustes';
import { BarraFlotante } from '../lib/BarraFlotante';
import { NotaUsd, Usd } from '../lib/dolares';
import { Franjas, SubePrecio } from '../lib/Franjas';
import {
  etiquetaDia,
  faltan,
  guardarTicketCali,
  horaCorta,
  useAhora,
  useBloques,
  useDiaDeSalida,
  type Bloque,
  type TicketCali,
} from '../lib/cali';
import { useClientSession } from '../lib/ClientSessionProvider';
import { EscenaCarro, type Toma } from '../lib/EscenaCarro';
import { Maleta } from '../lib/Maleta';
import { LogosPago } from '@domix/ui/medios';
import styles from './CaliViaje.module.css';
import { useAutorizo } from '../legal/useAutorizo';

const PASOS = ['Salida', 'Puesto', 'Datos', 'Equipaje', 'Pago'];
const PUNTO: Record<string, string> = {
  Buenaventura: 'Muelle El Piñal',
  Cali: 'Terminal de Transportes',
};
const correoValido = (c: string) => !c.trim() || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.trim());
const TOMAS: Toma[] = ['salida', 'puesto', 'datos', 'equipaje', 'pago'];
const BORRADOR = 'domix_cali_equipaje';
/** Ejemplos para no pensar en kilos: se toca el que más se parece y listo. */
const EJEMPLOS: Array<{ nombre: string; ejemplo: string; lleva: Equipaje }> = [
  { nombre: 'Solo yo', ejemplo: 'Bolso o nada', lleva: {} },
  { nombre: 'Ida y vuelta', ejemplo: 'Una mochila', lleva: { mochila: 1 } },
  { nombre: 'Fin de semana', ejemplo: 'Mochila y maleta de mano', lleva: { mochila: 1, mano: 1 } },
  { nombre: 'Varios días', ejemplo: 'Mochila y maleta grande', lleva: { mochila: 1, maleta: 1 } },
];
const mismoEquipaje = (a: Equipaje, b: Equipaje) =>
  EQUIPAJE_CALI.every((x) => (a[x.id] ?? 0) === (b[x.id] ?? 0));
const leerBorrador = (): Equipaje => {
  try {
    return JSON.parse(localStorage.getItem(BORRADOR) ?? '{}') as Equipaje;
  } catch {
    return {};
  }
};
const clave = (b: Bloque) => (b.salida ? `s${b.salida.id}` : `h${b.hora}`);
const iso = (ms: number) => new Date(ms).toISOString();

/**
 * Viajes Buenaventura ⇄ Cali. Un solo carro acompaña todo el recorrido:
 * hora, puesto, datos, equipaje y abono en Wompi.
 */
export function CaliViaje() {
  const session = useClientSession();
  const navigate = useNavigate();
  const lugar = useLocation();
  const { toast } = useDomixFeedback();
  const autorizo = useAutorizo('cali');
  const ahora = useAhora();
  useEffect(precargarCabina, []);
  const [inicio] = useState(() => new URLSearchParams(window.location.search));
  const [de, setDe] = useState(
    () => inicio.get('de') ?? localStorage.getItem('domix_city') ?? 'Buenaventura',
  );
  const a = de === 'Cali' ? 'Buenaventura' : 'Cali';
  const [diaElegido, setDia] = useState<string | null>(null);
  // El turno se elige aunque todavía no tenga carro: si un conductor lo toma, sigue ahí mismo.
  const [turno, setTurno] = useState<{ hora: number; salida: number | null } | null>(null);
  const [pideAviso, setPideAviso] = useState<number | null>(() => {
    const h = Number(inicio.get('aviso'));
    return h > Date.now() ? h : null;
  });
  const { dia, hoy, manana } = useDiaDeSalida(ahora, diaElegido);
  const { bloques, tablero, cargando, error } = useBloques(de, dia, ahora);
  const [puestoElegido, setPuesto] = useState<number | null>(null);
  const [nombre, setNombre] = useState(() => localStorage.getItem('domix_cliente_nombre') ?? '');
  const [celular, setCelular] = useState(() => localStorage.getItem('domix_cliente_phone') ?? '');
  const [correo, setCorreo] = useState(() => localStorage.getItem('domix_cliente_correo') ?? '');
  const [equipaje, setEquipaje] = useState<Equipaje>(leerBorrador);
  const [nota, setNota] = useState('');
  const [horaElegida, setHora] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  // Una salida elegida desde el inicio entra directo a escoger puesto.
  const pedida = Number(inicio.get('salida')) || null;
  const [atendida, setAtendida] = useState(false);
  const pedidaAqui = pedida ? bloques.find((b) => b.salida?.id === pedida) : undefined;
  if (pedidaAqui && !atendida) {
    setAtendida(true);
    setTurno({ hora: pedidaAqui.hora, salida: pedidaAqui.salida!.id });
    setPuesto(Number(inicio.get('puesto')) || null);
  }
  // El paso vive en el historial: el botón «atrás» del celular también devuelve un paso.
  const enHistoria = (lugar.state as { paso?: number } | null)?.paso;
  const paso = turno ? (enHistoria ?? (atendida ? 1 : 0)) : 0;

  const bloque: Bloque | null =
    (turno &&
      (bloques.find((b) => turno.salida !== null && b.salida?.id === turno.salida) ??
        (turno.salida === null ? bloques.find((b) => b.hora === turno.hora) : undefined))) ||
    null;
  const salida = bloque?.salida ?? null;
  // El carro salió o se llenó mientras la persona llenaba sus datos.
  const perdida = paso > 0 && !enviando && !pideAviso && bloques.length > 0 && !bloque;
  const ocupados = salida?.ocupados ?? [];
  const puesto = puestoElegido && !ocupados.includes(puestoElegido) ? puestoElegido : null;
  const liq = liquidacionPuestoCali(bloque?.precio);
  const telefono = session.verified && session.phone ? session.phone : celular;
  const maletas = textoEquipaje(equipaje);
  const cuando = (ms: number) => `${etiquetaDia(iso(ms)).dia}, ${horaCorta(iso(ms))}`;

  // Salida que se está mirando en el primer paso.
  const mirada =
    bloques.find((b) => clave(b) === horaElegida) ??
    bloques.find((b) => b.libres > 0) ??
    bloques[0] ??
    null;

  const ir = (n: number) => {
    void navigate({ search: lugar.search }, { state: { paso: n } });
    window.scrollTo({ top: 0 });
  };
  const volver = () => {
    if (aviso || pideAviso) {
      setAviso(null);
      setPideAviso(null);
    } else if (enHistoria) void navigate(-1);
    else setTurno(null);
    window.scrollTo({ top: 0 });
  };
  const cerrar = () => {
    setAviso(null);
    setPideAviso(null);
    setTurno(null);
    void navigate('/cali', { replace: true });
    window.scrollTo({ top: 0 });
  };
  const empezar = () => {
    if (!mirada) return setDia(manana);
    if (mirada.salida && !mirada.libres) {
      setPideAviso(mirada.hora);
      window.scrollTo({ top: 0 });
      return;
    }
    setTurno({ hora: mirada.hora, salida: mirada.salida?.id ?? null });
    setPuesto(null);
    ir(1);
  };
  // Tocar el puesto ya es la decisión: se enciende y sigue solo.
  const tocarPuesto = (n: number | null) => {
    setPuesto(n ?? puesto);
    window.setTimeout(() => ir(2), 620);
  };
  const recordar = () => {
    localStorage.setItem('domix_cliente_phone', normTel(telefono));
    localStorage.setItem('domix_cliente_nombre', nombre.trim());
    if (correo.trim()) localStorage.setItem('domix_cliente_correo', correo.trim());
  };
  const datosBien = () => {
    if (nombre.trim().length < 2) return void toast('Escribe tu nombre.', 'warn');
    if (!telefonoValido(telefono)) return void toast('Revisa tu celular.', 'warn');
    if (!correoValido(correo)) return void toast('Revisa tu correo.', 'warn');
    const falta = autorizo.revisar();
    if (falta) return void toast(falta, 'warn');
    autorizo.guardar({ telefono: normTel(telefono), correo: correo.trim() || undefined });
    recordar();
    return true;
  };

  // Sin carro todavía: se guarda la hora y el puesto, sin cobrar nada.
  const pedirTurno = async (hora: number) => {
    if (!datosBien()) return;
    setEnviando(true);
    const { data } = await caliAvisarme({
      origen: de,
      fecha: diaColombia(hora),
      hora: iso(hora),
      puesto,
      franja: new Date(hora - 5 * 3600000).getUTCHours() < 12 ? 'manana' : 'tarde',
      personas: 1,
      nombre: nombre.trim(),
      telefono: normTel(telefono),
      equipaje_detalle: equipaje,
      nota: nota.trim(),
    });
    setEnviando(false);
    if (!data?.ok || !data.codigo) {
      toast(data?.error ?? 'No pudimos guardar tu aviso. Intenta de nuevo.', 'warn');
      return;
    }
    trackDomixEvent({ eventName: 'Lead', metadata: { service: 'cali_aviso' } });
    sonar('listo');
    localStorage.setItem(BORRADOR, JSON.stringify(equipaje));
    const codigo = data.codigo;
    const pase = data.ticket as TicketCali | undefined;
    if (pase?.codigo && pase.puesto) {
      guardarTicketCali(pase);
      void navigate('/cali/ticket');
    } else setAviso(codigo);
    window.scrollTo({ top: 0 });
    if ('Notification' in window)
      void Notification.requestPermission().then((p) =>
        p === 'granted' ? suscribirPush([codigo]) : undefined,
      );
  };

  const pagar = async () => {
    if (!salida || !puesto || enviando) return;
    setEnviando(true);
    const { data, error: fallo } = await caliReservar({
      salida_id: salida.id,
      nombre: nombre.trim(),
      telefono: normTel(telefono),
      email: correo.trim(),
      puesto,
      equipaje: tallaEquipaje(equipaje),
      metodo_pago: 'wompi',
      precio_visto: String(bloque!.precio),
      device_token: session.deviceToken,
    });
    const r = data as
      (Partial<TicketCali> & { ok?: boolean; error?: string; motivo?: string }) | null;
    if (fallo || !r?.codigo) {
      setEnviando(false);
      toast(r?.error ?? fallo?.message ?? 'No pudimos apartar el puesto.', 'warn');
      if (r?.motivo !== 'precio_cambio') ir(1);
      return;
    }
    await caliGuardarEquipaje({
      p_codigo: r.codigo,
      p_telefono: normTel(telefono),
      p_detalle: equipaje,
      p_nota: nota.trim(),
    });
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
    toast('Tu puesto está apartado 30 minutos. Paga desde tu tiquete.', 'warn');
    navigate('/cali/ticket');
  };

  const seguir = () => {
    if (enviando) return;
    if (pideAviso) return void pedirTurno(pideAviso);
    if (perdida) return cerrar();
    if (paso === 0) return empezar();
    if (paso === 1) {
      if (!puesto) return void toast('Toca un puesto libre.', 'warn');
      ir(2);
    } else if (paso === 2) {
      if (datosBien()) ir(3);
    } else if (paso === 3) ir(4);
    else if (salida) void pagar();
    else if (bloque) void pedirTurno(bloque.hora);
  };

  const accion = {
    texto: enviando
      ? 'Un momento…'
      : pideAviso
        ? 'Avísame'
        : perdida
          ? 'Ver otras salidas'
          : paso === 0
            ? !mirada
              ? 'Ver mañana'
              : mirada.salida && !mirada.libres
                ? 'Avísame'
                : 'Elegir puesto'
            : paso === 4
              ? salida
                ? `Pagar ${copFormatter(liq.abono30)}`
                : 'Pedir mi puesto'
              : 'Continuar',
    onClick: seguir,
    disabled: enviando || (paso === 1 && !puesto && !perdida),
    Icono:
      pideAviso || (paso === 0 && mirada?.salida && !mirada.libres)
        ? BellRing
        : paso === 4 && salida
          ? Lock
          : ArrowRight,
  };
  const enPasos = (paso > 0 || Boolean(pideAviso)) && !aviso;
  const toma: Toma = pideAviso || aviso || perdida ? 'pago' : TOMAS[paso]!;
  const reloj = (ms: number) => {
    const [h, ...resto] = horaCorta(iso(ms)).split(/\s/);
    return { h: h!, m: resto.join('').replace(/\s/g, '') };
  };
  const poner = (id: keyof Equipaje, n: number) => {
    sonar('toque');
    setEquipaje((e) => ({ ...e, [id]: Math.min(3, Math.max(0, n)) }));
  };

  return (
    <div className={styles.pantalla}>
      <header className={styles.cabeza} data-pasos={enPasos || undefined}>
        {enPasos || aviso ? (
          <button type="button" aria-label="Volver al paso anterior" onClick={volver}>
            <ArrowLeft size={19} />
          </button>
        ) : (
          <Link to="/" aria-label="Volver">
            <ArrowLeft size={19} />
          </Link>
        )}
        {enPasos && !pideAviso ? (
          <ol className={styles.pasos} aria-label={`Paso ${paso} de 4: ${PASOS[paso]}`}>
            {PASOS.slice(1).map((t, i) => (
              <li
                key={t}
                data-hecho={i + 1 < paso || undefined}
                data-ahora={i + 1 === paso || undefined}
              >
                <button
                  type="button"
                  aria-label={`Ir a ${t}`}
                  disabled={i + 1 >= paso}
                  onClick={() => ir(i + 1)}
                />
              </li>
            ))}
          </ol>
        ) : (
          <span className={styles.aire} />
        )}
        <Ajustes movil />
        {enPasos || aviso ? (
          <button type="button" aria-label="Salir de la reserva" onClick={cerrar}>
            <X size={19} />
          </button>
        ) : (
          <Link to="/cali/ticket" aria-label="Mis tiquetes">
            <Ticket size={18} />
          </Link>
        )}
      </header>

      <div className={styles.escena} data-toma={toma}>
        <EscenaCarro
          toma={toma}
          puestos={{
            total: salida?.puestos_totales ?? 4,
            ocupados,
            elegido: puesto,
            nombres: puesto && paso === 2 ? { [puesto]: nombre } : {},
            onElegir: tocarPuesto,
          }}
          carga={EQUIPAJE_CALI.flatMap((x) =>
            Array.from({ length: equipaje[x.id] ?? 0 }, (_, i) => (
              <Maleta key={`${x.id}${i}`} id={x.id} />
            )),
          )}
        >
          {toma === 'salida' ? (
            <div className={styles.info} key={de}>
              <div className={styles.ruta}>
                <h1>
                  {de}
                  <span>a {a}</span>
                </h1>
                <button
                  type="button"
                  aria-label="Invertir sentido"
                  onClick={() => {
                    sonar('toque');
                    setHora(null);
                    setDe(a);
                    localStorage.setItem('domix_city', a);
                  }}
                >
                  <ArrowUpDown size={18} aria-hidden="true" />
                </button>
              </div>
              {mirada ? (
                <dl key={clave(mirada)}>
                  <div>
                    <dt>Sale en</dt>
                    <dd>{faltan(mirada.hora - ahora)}</dd>
                  </div>
                  <div>
                    <dt>Libres</dt>
                    <dd>
                      {!mirada.salida
                        ? '4 de 4'
                        : mirada.libres
                          ? `${mirada.libres} de ${mirada.salida.puestos_totales}`
                          : 'Lleno'}
                    </dd>
                  </div>
                  <div>
                    <dt>Precio</dt>
                    <dd>
                      {copFormatter(mirada.precio)} <Usd cop={mirada.precio} />
                    </dd>
                  </div>
                </dl>
              ) : null}
            </div>
          ) : toma === 'pago' && !aviso && !perdida ? (
            <div className={styles.trayecto}>
              <p>
                <b>{de}</b>
                <span>{PUNTO[de]}</span>
              </p>
              <p>
                <b>{a}</b>
                <span>{PUNTO[a]}</span>
              </p>
            </div>
          ) : null}
        </EscenaCarro>
      </div>

      <div className={styles.lado}>
        {paso > 0 && !aviso && !pideAviso && bloque?.salida ? (
          <SubePrecio b={bloque} ahora={ahora} />
        ) : null}
        {aviso ? (
          <section className={styles.cuerpo}>
            <span className={styles.visto}>
              <Check size={30} strokeWidth={2.6} aria-hidden="true" />
            </span>
            <h1>{puesto ? `Pediste el puesto ${puesto}` : 'Listo, te avisamos'}</h1>
            <p className={styles.suave}>
              Apenas un conductor tome el turno te escribimos al WhatsApp {normTel(telefono)} para
              confirmar y pagar.
            </p>
            <p className={styles.codigo}>{aviso}</p>
          </section>
        ) : pideAviso ? (
          <section className={styles.cuerpo}>
            <h1>¿A dónde te avisamos?</h1>
            <p className={styles.suave}>
              {de} a {a}, {cuando(pideAviso).toLowerCase()}
            </p>
            {campos()}
          </section>
        ) : paso === 0 ? (
          <section className={styles.cuerpo}>
            <div role="group" aria-label="Día" className={styles.dias}>
              {[
                [hoy, 'Hoy'],
                [manana, 'Mañana'],
              ].map(([k, nombre]) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={k === dia}
                  onClick={() => {
                    sonar('toque');
                    setHora(null);
                    setDia(k!);
                  }}
                >
                  {nombre}
                </button>
              ))}
            </div>
            {cargando ? (
              <div className={styles.horas} aria-label="Buscando salidas">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className={`cargando ${styles.hueco}`} />
                ))}
              </div>
            ) : bloques.length ? (
              <div role="group" aria-label="Hora de salida" className={styles.horas} key={de + dia}>
                {bloques.map((b) => {
                  const r = reloj(b.hora);
                  return (
                    <button
                      key={clave(b)}
                      type="button"
                      aria-pressed={mirada !== null && clave(b) === clave(mirada)}
                      data-carro={b.salida ? '1' : undefined}
                      onClick={() => {
                        sonar('toque');
                        setHora(clave(b));
                      }}
                    >
                      <b>{r.h}</b>
                      <small>{r.m}</small>
                      <em>
                        {b.salida
                          ? b.libres
                            ? Array.from({ length: Math.min(b.libres, 7) }, (_, i) => <i key={i} />)
                            : 'Lleno'
                          : 'Abierto'}
                      </em>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className={styles.suave}>Por hoy ya salieron todos. Mira las salidas de mañana.</p>
            )}
            {error ? (
              <p className={styles.suave}>Sin conexión. Reintentamos en unos segundos.</p>
            ) : null}
            {mirada ? (
              <Franjas b={mirada} tablero={tablero} ahora={ahora}>
                {mirada.salida
                  ? [mirada.salida.conductor, mirada.salida.modelo, mirada.salida.placa]
                      .filter(Boolean)
                      .join(' · ')
                  : 'Elige tu silla. Pagas cuando un conductor tome el turno'}
              </Franjas>
            ) : null}
            <Link to="/cali/encomienda" className={styles.paquete}>
              <Package size={18} aria-hidden="true" /> Enviar solo un paquete
              <ChevronRight size={17} aria-hidden="true" />
            </Link>
          </section>
        ) : perdida ? (
          <section className={styles.cuerpo}>
            <h1>Ese carro ya salió</h1>
            <p className={styles.suave}>Cada 35 minutos sale otro. Elige el que te sirva.</p>
          </section>
        ) : paso === 1 ? (
          <section className={styles.cuerpo} data-centro="1">
            <h1>Toca tu puesto</h1>
            <p className={styles.leyenda} aria-live="polite">
              {puesto ? (
                puesto === 1 ? (
                  'Adelante, junto al conductor'
                ) : (
                  'Atrás'
                )
              ) : (
                <>
                  <i data-libre="1" /> Libre <i /> Ocupado
                </>
              )}
            </p>
          </section>
        ) : paso === 2 ? (
          <section className={styles.cuerpo}>
            <h1>¿Quién viaja?</h1>
            {campos()}
          </section>
        ) : paso === 3 ? (
          <section className={styles.cuerpo}>
            <h1>¿Qué llevas?</h1>
            <div className={styles.ejemplos} role="group" aria-label="Ejemplos de equipaje">
              {EJEMPLOS.map((x) => (
                <button
                  key={x.nombre}
                  type="button"
                  aria-pressed={mismoEquipaje(equipaje, x.lleva)}
                  onClick={() => {
                    sonar('toque');
                    setEquipaje(x.lleva);
                  }}
                >
                  <span aria-hidden="true">
                    {EQUIPAJE_CALI.filter((a) => x.lleva[a.id]).map((a) => (
                      <Maleta key={a.id} id={a.id} />
                    ))}
                    {Object.keys(x.lleva).length ? null : <UserRound size={34} strokeWidth={1.5} />}
                  </span>
                  <b>{x.nombre}</b>
                  <small>{x.ejemplo}</small>
                </button>
              ))}
            </div>
            <h2 className={styles.titulo}>¿Algo más?</h2>
            <div className={styles.maletas}>
              {EQUIPAJE_CALI.map((x) => {
                const n = equipaje[x.id] ?? 0;
                return (
                  <div key={x.id} data-on={n > 0 || undefined}>
                    <button
                      type="button"
                      aria-label={`Agregar ${x.nombre}${n ? `, llevas ${n}` : ''}`}
                      onClick={() => poner(x.id, n + 1)}
                    >
                      <Maleta id={x.id} />
                      {n ? <em>{n}</em> : null}
                    </button>
                    <b>{x.nombre}</b>
                    <small>{x.nota}</small>
                    {n ? (
                      <button
                        type="button"
                        className={styles.menos}
                        aria-label={`Quitar ${x.nombre}`}
                        onClick={() => poner(x.id, n - 1)}
                      >
                        <Minus size={14} />
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>
            <input
              className={styles.nota}
              value={nota}
              maxLength={120}
              placeholder="Nota para el conductor"
              aria-label="Nota para el conductor (opcional)"
              onChange={(e) => setNota(e.target.value)}
            />
          </section>
        ) : (
          <section className={styles.cuerpo}>
            <h1>{salida ? 'Aparta tu puesto' : 'Pide tu puesto'}</h1>
            <div className={styles.resumen}>
              {(
                [
                  ['Sale', bloque ? cuando(bloque.hora) : '', 0],
                  ['Puesto', puesto === 1 ? '1, adelante' : `${puesto}, atrás`, 1],
                  ['Pasajero', nombre.trim(), 2],
                  [
                    'Equipaje',
                    maletas.length
                      ? maletas.map((m) => m.replace(/^\S+ /, '')).join(', ')
                      : 'Sin equipaje',
                    3,
                  ],
                ] as const
              ).map(([t, v, n]) => (
                <button key={t} type="button" onClick={() => (n ? ir(n) : cerrar())}>
                  <span>{t}</span>
                  <b>{v}</b>
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              ))}
            </div>
            {salida ? (
              <>
                <div className={styles.cobro}>
                  <div>
                    <span>Ahora, el 30%</span>
                    <b>
                      {copFormatter(liq.abono30)} <Usd cop={liq.abono30} />
                    </b>
                  </div>
                  <div>
                    <span>Al subir, en efectivo o Nequi</span>
                    <b>
                      {copFormatter(liq.saldo70)} <Usd cop={liq.saldo70} />
                    </b>
                  </div>
                </div>
                <p className={styles.seguro}>
                  <Lock size={13} aria-hidden="true" /> Pago seguro
                </p>
                <LogosPago ancho={36} />
              </>
            ) : (
              <div className={styles.cobro}>
                <div>
                  <span>Hoy no pagas nada</span>
                  <b>{copFormatter(0)}</b>
                </div>
                <div>
                  <span>Al confirmarse, desde</span>
                  <b>
                    {copFormatter(tablero.tramos[0]!.precio)}{' '}
                    <Usd cop={tablero.tramos[0]!.precio} />
                  </b>
                </div>
              </div>
            )}
            <NotaUsd />
          </section>
        )}
        {aviso ? null : (
          <button
            type="button"
            className={styles.principal}
            disabled={accion.disabled}
            onClick={seguir}
          >
            {accion.texto}
          </button>
        )}
        {aviso ? (
          <BarraFlotante lado accion={{ texto: 'Ver salidas', onClick: cerrar }} />
        ) : (
          <BarraFlotante
            lado
            accion={accion}
            resumen={
              pideAviso
                ? { titulo: 'Gratis', texto: 'Sin compromiso' }
                : paso > 0
                  ? {
                      titulo: copFormatter(liq.precio),
                      texto: bloque
                        ? `${cuando(bloque.hora)}${puesto ? ` · Puesto ${puesto}` : ''}`
                        : 'Por puesto',
                    }
                  : undefined
            }
          />
        )}
      </div>
    </div>
  );

  function campos() {
    return (
      <form
        className={styles.campos}
        onSubmit={(e) => {
          e.preventDefault();
          seguir();
        }}
      >
        <label>
          Nombre y apellido
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" />
        </label>
        {session.verified ? null : (
          <CampoCelular etiqueta="Celular con WhatsApp" value={celular} onChange={setCelular} />
        )}
        {pideAviso ? null : (
          <label>
            Correo para tu tiquete <small>opcional</small>
            <input
              type="email"
              inputMode="email"
              value={correo}
              placeholder="tucorreo@gmail.com"
              onChange={(e) => setCorreo(e.target.value)}
              autoComplete="email"
            />
          </label>
        )}
        {autorizo.nodo}
        <button type="submit" hidden />
      </form>
    );
  }
}
