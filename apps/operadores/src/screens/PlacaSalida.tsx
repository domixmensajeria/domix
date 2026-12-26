import { caliAbordarPin, caliCambiarEstadoSalida, caliRetirarMiSalida } from '@domix/api/rpcs';
import { copFormatter } from '@domix/core/format';
import { Cabina, sonar, useDomixFeedback } from '@domix/ui';
import { Box, CalendarClock, ChevronRight, Flag, KeyRound, QrCode, Route } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import s from '../lib/app.module.css';
import { useCourierSession } from '../lib/CourierSessionProvider';
import { Avisos } from '../lib/Avisos';
import { Escaner } from '../lib/Escaner';
import { Manifiesto } from '../lib/Manifiesto';
import { Marco, Portada } from '../lib/Marco';
import { RevisarPase } from '../lib/RevisarPase';
import { cuandoSale, cuentas, horaLarga, useMisSalidas, usePrecioVivo } from '../lib/placa';
import c from './PlacaSalida.module.css';

export function PlacaSalida() {
  const { openModal, toast } = useDomixFeedback();
  const navigate = useNavigate();
  const { session } = useCourierSession();
  const { datos, actual, recargar } = useMisSalidas();
  const precioVivo = usePrecioVivo(actual?.hora);
  const [escaneando, setEscaneando] = useState(false);
  const [leido, setLeido] = useState<string | null>(null);
  const [puesto, setPuesto] = useState<number | null>(null);
  const pax = actual?.pasajeros ?? [];
  const abordados = pax.filter((p) => p.estado === 'abordado').length;
  const faltan = pax.length - abordados;
  const enRuta = actual?.estado === 'en_ruta';

  const cambiarEstado = () => {
    if (!actual) return;
    openModal({
      title: enRuta ? `¿Llegaste a ${actual.destino}?` : `Salir hacia ${actual.destino}`,
      subtitle: enRuta
        ? 'Tus pasajeros reciben la despedida y el viaje pasa a Pagos.'
        : faltan
          ? `Todavía ${faltan === 1 ? 'falta un pasajero' : `faltan ${faltan} pasajeros`} por subir.`
          : 'Todos a bordo. Tus pasajeros reciben el aviso.',
      confirmLabel: enRuta ? 'Sí, llegamos' : 'Salir ahora',
      onConfirm: async () => {
        const { data, error } = await caliCambiarEstadoSalida({
          p_id: actual.id,
          p_estado: enRuta ? 'completada' : 'en_ruta',
        });
        const r = data as { ok?: boolean } | null;
        if (error || r?.ok === false)
          throw new Error(error?.message ?? 'No se pudo cambiar el estado del viaje.');
        sonar(enRuta ? 'llegada' : 'camino');
        await recargar();
        toast(enRuta ? 'Viaje terminado. Mira tu dinero en Pagos.' : 'Buen viaje.', 'success');
      },
    });
  };

  const pedirPin = () => {
    if (!actual) return;
    openModal({
      title: 'PIN del pasajero',
      subtitle: 'Son cuatro números. Los tiene en su tiquete.',
      fields: [{ name: 'pin', label: 'PIN', placeholder: '0000', required: true }],
      confirmLabel: 'Subir pasajero',
      onConfirm: async (v) => {
        const { data, error } = await caliAbordarPin(actual.id, (v.pin ?? '').trim());
        if (error || !data?.ok)
          throw new Error(data?.error ?? 'No pudimos revisar el PIN. Intenta de nuevo.');
        sonar('listo');
        await recargar();
        toast(
          Number(data.saldo ?? 0) > 0
            ? `${data.pasajero}, puesto ${data.puesto}. Cóbrale ${copFormatter(Number(data.saldo))}.`
            : `${data.pasajero}, puesto ${data.puesto}. No debe nada.`,
          'success',
        );
      },
    });
  };

  const retirar = () => {
    if (!actual) return;
    openModal({
      title: '¿Dejar este turno?',
      subtitle: 'Queda libre para otro conductor.',
      danger: true,
      confirmLabel: 'Sí, dejarlo',
      onConfirm: async () => {
        const { error } = await caliRetirarMiSalida(actual.id);
        if (error) throw new Error(error.message.replace(/^.*?:\s*/, ''));
        await recargar();
        toast('Listo, el turno quedó libre.', 'info');
      },
    });
  };

  const turno = {
    texto: 'Tomar turno',
    onClick: () => void navigate('/cali/programar'),
    I: CalendarClock,
  };
  const carga = (
    <Link to="/cali/encomienda" className={`${s.caja} ${c.carga}`}>
      <Box size={22} strokeWidth={1.8} aria-hidden="true" />
      <span>
        <b>Llevar un paquete</b>
        <small>Mide la caja y cobra en el momento</small>
      </span>
      <ChevronRight size={19} aria-hidden="true" />
    </Link>
  );

  if (!actual)
    return (
      <Marco accion={turno}>
        <div role="main" className={s.hoja}>
          <Portada
            foto="carretera"
            foco="50% 45%"
            alto
            titulo={datos ? `Hola, ${session?.firstName ?? 'conductor'}` : 'Cargando tu viaje…'}
            texto={datos ? 'Toma un turno y los pasajeros te ven al instante.' : ''}
          />
          <Avisos />
          {carga}
        </div>
      </Marco>
    );

  const elegido = pax.find((p) => p.puesto === puesto) ?? null;
  const porCobrar = pax
    .filter((p) => p.estado !== 'abordado')
    .reduce((t, p) => t + Number(p.saldo ?? 0), 0);
  const accion = enRuta
    ? { texto: 'Llegamos', onClick: cambiarEstado, I: Flag }
    : faltan
      ? { texto: 'Escanear pase', onClick: () => setEscaneando(true), I: QrCode }
      : pax.length
        ? { texto: 'Iniciar viaje', onClick: cambiarEstado, I: Route }
        : { ...turno, texto: 'Otro turno', suave: true };

  return (
    <Marco accion={accion}>
      {escaneando ? (
        <Escaner
          cerrar={() => setEscaneando(false)}
          onCodigo={(x) => {
            setEscaneando(false);
            setLeido(x);
          }}
        />
      ) : null}
      {leido ? (
        <RevisarPase
          key={leido}
          salida={actual.id}
          codigo={leido}
          otro={() => {
            setLeido(null);
            setEscaneando(true);
          }}
          cerrar={(subio) => {
            setLeido(null);
            if (subio) void recargar();
          }}
        />
      ) : null}
      <div role="main" className={`${s.hoja} ${c.viaje}`}>
        <section className={c.escena}>
          <header>
            <div>
              <span className={s.dato} data-gris={enRuta ? undefined : true}>
                {enRuta ? 'En ruta' : cuandoSale(actual.hora)}
              </span>
              <h1 className={s.titulo}>
                {actual.origen}
                <br />a {actual.destino}
              </h1>
              <p className={s.suave}>
                {horaLarga(actual.hora)}, {actual.placa ?? 'sin placa'}
              </p>
            </div>
            {!enRuta ? (
              <button
                type="button"
                onClick={() => setEscaneando(true)}
                aria-label="Escanear el pase de un pasajero"
                className={s.redondo}
              >
                <QrCode size={22} aria-hidden="true" />
              </button>
            ) : null}
          </header>
          <Cabina
            total={actual.puestos_totales}
            encendidos={pax.map((p) => p.puesto)}
            nombres={Object.fromEntries(pax.map((p) => [p.puesto, p.nombre]))}
            elegido={puesto}
            onElegir={setPuesto}
          />
          <p className={c.leyenda} aria-live="polite">
            {elegido
              ? `${elegido.nombre}, ${elegido.estado === 'abordado' ? 'ya está a bordo' : `debe ${copFormatter(Number(elegido.saldo ?? 0))}`}`
              : puesto
                ? `El puesto ${puesto} está libre`
                : `${pax.length} de ${actual.puestos_totales} puestos vendidos`}
          </p>
          {!enRuta && precioVivo && pax.length < actual.puestos_totales ? (
            <p className={c.precio}>{precioVivo}</p>
          ) : null}
        </section>
        <div className={s.col}>
          <Avisos />
          <div className={`${s.caja} ${s.datos}`}>
            <div>
              <b>
                {abordados} de {pax.length}
              </b>
              <span>a bordo</span>
            </div>
            <div>
              <b>{copFormatter(porCobrar)}</b>
              <span>por cobrar</span>
            </div>
            <div>
              <b>{copFormatter(cuentas(actual).esperado)}</b>
              <span>para ti</span>
            </div>
          </div>
          {pax.length ? (
            <>
              <h2 className={s.h2}>Pasajeros</h2>
              <Manifiesto salida={actual} resaltado={puesto} onAbordar={pedirPin} />
              {faltan && !enRuta ? (
                <button type="button" className={s.enlace} onClick={pedirPin}>
                  <KeyRound size={16} aria-hidden="true" /> Subir con PIN
                </button>
              ) : null}
              {faltan && abordados && !enRuta ? (
                <button type="button" className={s.enlace} onClick={cambiarEstado}>
                  Salir sin esperar a los que faltan
                </button>
              ) : null}
            </>
          ) : (
            <>
              <div className={s.foto}>
                <img src="/fotos/pasajera.webp" alt="" style={{ objectPosition: '50% 25%' }} />
                <b>Ya te ven los pasajeros</b>
                <p>Aquí aparece cada persona que compre su puesto.</p>
              </div>
              <button type="button" className={s.enlace} onClick={retirar}>
                Dejar este turno
              </button>
            </>
          )}
          {carga}
        </div>
      </div>
    </Marco>
  );
}
