import { caliCambiarEstadoSalida, caliMarcarAbordado } from '@domix/api';
import { copFormatter } from '@domix/core/format';
import { Carro, useDomixFeedback } from '@domix/ui';
import { CalendarPlus, QrCode } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import s from '../lib/app.module.css';
import { useCourierSession } from '../lib/CourierSessionProvider';
import { Escaner, puedeEscanear } from '../lib/Escaner';
import { Manifiesto } from '../lib/Manifiesto';
import { Marco, Portada } from '../lib/Marco';
import { cuandoSale, horaLarga, useMisSalidas } from '../lib/placa';
import c from './PlacaSalida.module.css';

export function PlacaSalida() {
  const { openModal, toast } = useDomixFeedback();
  const { session } = useCourierSession();
  const { datos, actual, recargar } = useMisSalidas();
  const [escaneando, setEscaneando] = useState(false);
  const [puesto, setPuesto] = useState<number | null>(null);
  const pax = actual?.pasajeros ?? [];
  const abordados = pax.filter((p) => p.estado === 'abordado').length;
  const enRuta = actual?.estado === 'en_ruta';

  const cambiarEstado = () => {
    if (!actual) return;
    openModal({
      title: enRuta ? '¿Ya llegaste?' : `Salir hacia ${actual.destino}`,
      subtitle: enRuta
        ? 'El viaje queda cerrado y pasa a Pagos.'
        : 'Tus pasajeros ven que el viaje empezó.',
      summaryRows: [
        { label: 'A bordo', value: `${abordados} de ${pax.length}` },
        { label: 'Vehículo', value: actual.placa ?? 'Por asignar' },
      ],
      confirmLabel: enRuta ? 'Sí, llegamos' : 'Salir ahora',
      onConfirm: async () => {
        const { data, error } = await caliCambiarEstadoSalida({
          p_id: actual.id,
          p_estado: enRuta ? 'completada' : 'en_ruta',
        });
        const r = data as { ok?: boolean } | null;
        if (error || r?.ok === false)
          throw new Error(error?.message ?? 'No se pudo cambiar el estado del viaje.');
        await recargar();
        toast(
          enRuta ? 'Viaje terminado. Revisa tu dinero en Pagos.' : 'Salida iniciada. Buen viaje.',
          'success',
        );
      },
    });
  };

  const abordar = async (codigo: string): Promise<boolean> => {
    const { error } = await caliMarcarAbordado({ p_codigo: codigo });
    if (error) {
      toast('No se pudo marcar al pasajero a bordo.', 'warn');
      return false;
    }
    await recargar();
    return true;
  };

  const validar = () => {
    if (puedeEscanear()) return setEscaneando(true);
    openModal({
      title: 'Código del pase',
      subtitle: 'Escribe el código que muestra el pasajero.',
      fields: [{ name: 'codigo', label: 'Código', placeholder: 'DX-', required: true }],
      confirmLabel: 'Validar pasajero',
      onConfirm: async (v) => {
        const codigo = (v.codigo ?? '').trim().toUpperCase();
        if (!pax.some((p) => p.codigo === codigo))
          throw new Error('Ese pase no es de esta salida.');
        if (await abordar(codigo)) toast(`Pase ${codigo} validado. Pasajero a bordo.`, 'success');
      },
    });
  };

  if (!actual) {
    return (
      <Marco>
        <div role="main" className={s.hoja}>
          <Portada
            foto="carretera"
            foco="50% 45%"
            alto
            titulo={
              datos
                ? `Hola, ${session?.firstName ?? 'conductor'}. ¿Cuándo sales?`
                : 'Cargando tu viaje…'
            }
            texto={
              datos ? 'Publica tu salida y los pasajeros reservan su puesto desde la app.' : ''
            }
          >
            {datos ? (
              <Link to="/cali/programar" className={`${s.boton} ${c.publicar}`}>
                <CalendarPlus size={20} aria-hidden="true" /> Publicar una salida
              </Link>
            ) : null}
          </Portada>
        </div>
      </Marco>
    );
  }

  const elegido = pax.find((p) => p.puesto === puesto) ?? null;
  const porCobrar = pax
    .filter((p) => p.estado !== 'abordado')
    .reduce((t, p) => t + Number(p.saldo ?? 0), 0);
  return (
    <Marco>
      {escaneando ? (
        <Escaner
          cerrar={() => setEscaneando(false)}
          onCodigo={(codigo) => {
            setEscaneando(false);
            if (!pax.some((p) => p.codigo === codigo))
              return void toast(`El pase ${codigo} no es de esta salida.`, 'warn');
            void abordar(codigo).then((ok) => ok && toast(`Pase ${codigo} validado.`, 'success'));
          }}
        />
      ) : null}
      <div role="main" className={`${s.hoja} ${c.viaje}`}>
        <section className={c.escena}>
          <header>
            <span className={s.dato} data-gris={enRuta ? undefined : true}>
              {enRuta ? 'En ruta' : cuandoSale(actual.hora)}
            </span>
            <h1 className={s.titulo}>
              {actual.origen}
              <br />a {actual.destino}
            </h1>
            <p className={s.suave}>
              {horaLarga(actual.hora)}
              {actual.hora_fin ? `, esperas hasta las ${horaLarga(actual.hora_fin)}` : ''} ·{' '}
              {actual.placa ?? 'Sin placa'}
            </p>
          </header>
          <div className={c.carro}>
            <Carro
              total={actual.puestos_totales}
              encendidos={pax.map((p) => p.puesto)}
              elegido={puesto}
              onElegir={setPuesto}
            />
          </div>
          <p className={c.leyenda} aria-live="polite">
            {elegido
              ? `Puesto ${elegido.puesto}: ${elegido.nombre}, ${elegido.estado === 'abordado' ? 'ya está a bordo' : `debe ${copFormatter(Number(elegido.saldo ?? 0))}`}`
              : puesto
                ? `El puesto ${puesto} está libre`
                : `${pax.length} de ${actual.puestos_totales} puestos reservados`}
          </p>
        </section>
        <div className={s.col}>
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
              <b>{copFormatter(pax.length * Number(actual.ganancia_por_pasajero ?? 0))}</b>
              <span>para ti</span>
            </div>
          </div>
          <div className={s.grupo}>
            <button
              type="button"
              onClick={cambiarEstado}
              disabled={!enRuta && pax.length === 0}
              className={s.boton}
            >
              {enRuta ? 'Marcar llegada' : pax.length ? 'Iniciar viaje' : 'Esperando pasajeros'}
            </button>
            {pax.length && !enRuta ? (
              <button
                type="button"
                onClick={validar}
                aria-label="Escanear el pase de un pasajero"
                className={`${s.redondo} ${c.qr}`}
              >
                <QrCode size={26} aria-hidden="true" />
              </button>
            ) : null}
          </div>
          <h2 className={s.h2}>Pasajeros</h2>
          {pax.length ? (
            <Manifiesto
              salida={actual}
              resaltado={puesto}
              onAbordar={(codigo) => void abordar(codigo)}
            />
          ) : (
            <div className={s.foto}>
              <img src="/fotos/pasajera.webp" alt="" style={{ objectPosition: '50% 25%' }} />
              <b>Tu salida ya está publicada</b>
              <p>Aquí aparece cada persona que aparte su puesto.</p>
            </div>
          )}
        </div>
      </div>
    </Marco>
  );
}
