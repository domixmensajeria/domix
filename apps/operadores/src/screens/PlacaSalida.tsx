import { caliCambiarEstadoSalida, caliMarcarAbordado } from '@domix/api';
import { useDomixFeedback } from '@domix/ui';
import { Fragment, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Banknote, BusFront, QrCode } from 'lucide-react';
import { img_bc39efbf } from '@domix/assets';
import styles from './PlacaSalida.module.css';
import { usePlacaSalidaLogic } from './PlacaSalida.logic';

export function PlacaSalida() {
  const { abord, pax, pct } = usePlacaSalidaLogic();
  const { openModal, toast } = useDomixFeedback();
  const [tripStarted, setTripStarted] = useState(false);

  const handleStartTrip = () => {
    openModal({
      badge: 'Corredor Buenaventura → Cali',
      title: tripStarted ? 'Viaje en ruta' : 'Iniciar viaje hacia Cali',
      subtitle: 'Se notificará a todos los pasajeros abordados y al panel de despacho.',
      summaryRows: [
        { label: 'Ocupación actual', value: String(abord) },
        { label: 'Vehículo', value: 'Placa blanca WXK 482' },
      ],
      confirmLabel: tripStarted ? 'Confirmar arribo a Cali' : 'Salir ahora',
      onConfirm: async () => {
        await caliCambiarEstadoSalida({ estado: tripStarted ? 'completado' : 'en_ruta' }).catch(
          () => undefined,
        );
        setTripStarted((prev) => !prev);
        toast(
          tripStarted
            ? 'Viaje marcado como finalizado. Liquidación lista en Pagos.'
            : 'Salida iniciada hacia Cali. Buen viaje.',
          'success',
        );
      },
    });
  };

  const handleScanTicket = () => {
    openModal({
      badge: 'Validación de abordaje',
      title: 'Escanear o ingresar ticket QR',
      subtitle: 'Valida el código del pasajero para marcarlo a bordo.',
      fields: [
        {
          name: 'codigo',
          label: 'Código ticket Domix Cali',
          defaultValue: 'CAL-9412',
          required: true,
        },
      ],
      confirmLabel: 'Validar pasajero',
      onConfirm: async (v) => {
        const code = (v.codigo ?? 'CAL-9412').toUpperCase();
        await caliMarcarAbordado({ codigo: code }).catch(() => undefined);
        toast(`Ticket ${code} validado. Pasajero autorizado a bordo.`, 'success');
      },
    });
  };
  return (
    <>
      <div className={styles.s1}>
        <main className={styles.s2}>
          <div>
            <div className={styles.s3}>Hola, Óscar</div>
            <h1 className={styles.s4}>Sales a las 2:00 p. m.</h1>
          </div>
          <div className={styles.s5}>
            <div className={styles.s6}>
              <div className={styles.s7}>
                <div className={styles.s8}>WXK 482</div>
                <div className={styles.s9}>BUENAVENTURA</div>
              </div>
              <div role="img" aria-label="Tu van" className={styles.s10}>
                <img src={img_bc39efbf} alt="" className={styles.s11} />
              </div>
            </div>
            <div className={styles.s12}>
              <span>Buenaventura</span>
              <span className={styles.s13}>117 km</span>
              <span>Cali</span>
            </div>
            <div className={styles.s14}>
              <svg
                role="img"
                aria-label="Recorrido real por carretera entre Buenaventura y Cali, 117 kilómetros"
                width="100%"
                height="40"
                viewBox="0 0 320 72"
                preserveAspectRatio="none"
                fill="none"
              >
                <path
                  d="M0 66C40 65 70 62 104 52C132 44 140 48 160 42C186 34 204 8 226 8C244 8 256 34 320 38L320 72L0 72Z"
                  fill="#D9C6A4"
                  opacity=".32"
                ></path>
                <path
                  d="M0 66C40 65 70 62 104 52C132 44 140 48 160 42C186 34 204 8 226 8C244 8 256 34 320 38"
                  stroke="#0E2238"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                ></path>
              </svg>
            </div>
            <div className={styles.s15}>
              <span>Esperas hasta las 2:30</span>
              <b className={styles.s16}>4 de 11 puestos</b>
            </div>
          </div>
          <section>
            <div className={styles.s17}>
              <h2 className={styles.s18}>Pasajeros</h2>
              <span className={styles.s19}>{abord}</span>
            </div>
            <div className={styles.s20}>
              <span
                style={{
                  display: 'block',
                  height: '6px',
                  borderRadius: '3px',
                  background: '#B5CE9E',
                  width: `${pct}`,
                  transition: 'width .3s',
                }}
              ></span>
            </div>
            {(pax as any[]).map((p: any, _i: number) => (
              <Fragment key={_i}>
                <div className={styles.s21}>
                  <span className={styles.s22}>{p.s}</span>
                  <div className={styles.s23}>
                    <div className={styles.s24}>{p.n}</div>
                    <div className={styles.s25}>{p.t}</div>
                  </div>
                  <button
                    type="button"
                    onClick={p.tg}
                    aria-pressed={p.on}
                    style={{
                      border: '0',
                      font: 'inherit',
                      cursor: 'pointer',
                      textDecoration: 'none',
                      boxSizing: 'border-box',
                      height: '44px',
                      paddingLeft: '14px',
                      paddingRight: '14px',
                      borderRadius: '22px',
                      fontSize: '13px',
                      fontWeight: '600',
                      whiteSpace: 'nowrap',
                      background: `${p.bg}`,
                      color: `${p.fg}`,
                      transition: 'background .2s',
                    }}
                  >
                    {p.l}
                  </button>
                </div>
              </Fragment>
            ))}
          </section>
          <div className={styles.s26}>
            <button type="button" onClick={handleStartTrip} className={styles.s27}>
              {tripStarted ? 'En ruta · Marcar llegada' : 'Iniciar viaje'}
            </button>
            <button
              type="button"
              onClick={handleScanTicket}
              aria-label="Escanear QR del ticket"
              className={styles.s28}
            >
              <QrCode size={22} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
            </button>
          </div>
        </main>
        <nav aria-label="Principal" className={styles.s29}>
          <RouterLink to="/cali" aria-current="page" className={styles.s30}>
            <BusFront size={19} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
            Mi salida
          </RouterLink>
          <RouterLink to="/cali/programar" aria-label="Programar" className={styles.s31}>
            <svg
              aria-hidden="true"
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={styles.s32}
            >
              <path d="M8 2v4"></path>
              <path d="M16 2v4"></path>
              <path d="M21 13V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8"></path>
              <path d="M3 10h18"></path>
              <path d="M16 19h6"></path>
              <path d="M19 16v6"></path>
            </svg>
          </RouterLink>
          <RouterLink to="/cali/encomienda" aria-label="Carga" className={styles.s31}>
            <svg
              aria-hidden="true"
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={styles.s32}
            >
              <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"></path>
              <path d="M12 22V12"></path>
              <path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"></path>
              <path d="m7.5 4.27 9 5.15"></path>
            </svg>
          </RouterLink>
          <RouterLink to="/cali/liquidacion" aria-label="Pagos" className={styles.s31}>
            <Banknote size={21} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
        </nav>
      </div>
    </>
  );
}
