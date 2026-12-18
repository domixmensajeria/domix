import {
  guardarCuentaRetiro,
  guardarPreferencias,
  guardarVehiculo,
  registrarDocumento,
} from '@domix/api';
import { useDomixFeedback } from '@domix/ui';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Banknote, ChevronRight, Map, User } from 'lucide-react';
import { img_36b4c297, img_5899e530 } from '@domix/assets';
import styles from './RepCuenta.module.css';

export function RepCuenta() {
  const { openModal, toast } = useDomixFeedback();
  const [soatStatus, setSoatStatus] = useState<'Vence pronto' | 'En revisión'>('Vence pronto');
  const [tecnoStatus, setTecnoStatus] = useState<'En revisión' | 'Aprobada'>('En revisión');
  const [zone, setZone] = useState('Isla');
  const [motoLabel, setMotoLabel] = useState('RTK 42F, blanca');
  const [payoutAccount, setPayoutAccount] = useState('Nequi · 312 555 0186');

  const openDocModal = (docName: string, statusText: string, onUpload?: () => void) => {
    openModal({
      badge: 'Documentación del conductor',
      title: docName,
      subtitle: 'Sube una nueva foto nítida si deseas actualizar tu documento vigente.',
      summaryRows: [
        { label: 'Documento', value: docName },
        { label: 'Estado actual', value: statusText },
      ],
      fields: [
        {
          name: 'vigencia',
          label: 'Nota o fecha de vencimiento',
          defaultValue: 'Vigente 2027',
        },
      ],
      confirmLabel: 'Subir actualización',
      onConfirm: async (v) => {
        await registrarDocumento({
          documento: docName,
          nota: v.vigencia ?? '',
        }).catch(() => undefined);
        onUpload?.();
        toast(`${docName} enviado a revisión prioritaria.`, 'success');
      },
    });
  };

  const openZoneModal = () => {
    openModal({
      badge: 'Preferencia de despacho',
      title: 'Zona operativa en Buenaventura',
      subtitle: 'Elige dónde quieres recibir más pedidos cercanos.',
      fields: [
        {
          name: 'zone',
          label: 'Zona activa',
          type: 'select',
          defaultValue: zone,
          options: [
            { value: 'Isla', label: 'Isla (Centro, Bellavista, El Piñal)' },
            { value: 'Continente', label: 'Continente (Independencia, El Faro)' },
            { value: 'Toda Buenaventura', label: 'Toda Buenaventura (mixto)' },
          ],
        },
      ],
      confirmLabel: 'Guardar zona',
      onConfirm: async (v) => {
        const nextZone = v.zone ?? 'Isla';
        setZone(nextZone);
        await guardarPreferencias({ zona: nextZone }).catch(() => undefined);
        toast(`Zona preferida actualizada a ${nextZone}.`, 'success');
      },
    });
  };

  const openMotoModal = () => {
    openModal({
      badge: 'Vehículo registrado',
      title: 'Editar moto',
      fields: [
        { name: 'placa', label: 'Placa', defaultValue: 'RTK 42F', required: true },
        { name: 'color', label: 'Color', defaultValue: 'blanca', required: true },
      ],
      confirmLabel: 'Guardar moto',
      onConfirm: async (v) => {
        const label = `${(v.placa ?? 'RTK 42F').toUpperCase()}, ${v.color ?? 'blanca'}`;
        setMotoLabel(label);
        await guardarVehiculo({ placa: v.placa ?? 'RTK 42F', color: v.color ?? 'blanca' }).catch(
          () => undefined,
        );
        toast(`Vehículo actualizado: ${label}.`, 'success');
      },
    });
  };

  const openPayoutModal = () => {
    openModal({
      badge: 'Pagos cada 48 h',
      title: 'Dónde te pagamos',
      fields: [
        {
          name: 'banco',
          label: 'Billetera o banco',
          type: 'select',
          defaultValue: 'Nequi',
          options: [
            { value: 'Nequi', label: 'Nequi' },
            { value: 'Daviplata', label: 'Daviplata' },
            { value: 'Bancolombia', label: 'Bancolombia Ahorros' },
          ],
        },
        {
          name: 'numero',
          label: 'Número de cuenta o celular',
          defaultValue: '312 555 0186',
          required: true,
        },
      ],
      confirmLabel: 'Guardar cuenta',
      onConfirm: async (v) => {
        const next = `${v.banco ?? 'Nequi'} · ${v.numero ?? ''}`;
        setPayoutAccount(next);
        await guardarCuentaRetiro({ banco: v.banco ?? 'Nequi', numero: v.numero ?? '' }).catch(
          () => undefined,
        );
        toast(`Cuenta de dispersión actualizada: ${next}.`, 'success');
      },
    });
  };
  return (
    <>
      <div className={styles.s1}>
        <main className={styles.s2}>
          <div className={styles.s3}>
            <span className={styles.s4}>
              <img src={img_5899e530} alt="Jhon Mosquera" className={styles.s5} />
            </span>
            <div className={styles.s6}>
              <h1 className={styles.s7}>Jhon Mosquera</h1>
              <div className={styles.s8}>
                <svg
                  aria-hidden="true"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={styles.s9}
                >
                  <path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"></path>
                </svg>
                4,9 en 412 entregas
              </div>
            </div>
          </div>
          <div className={styles.s10}>
            <div className={styles.s6}>
              <div className={styles.s11}>
                {soatStatus === 'En revisión'
                  ? 'SOAT en revisión rápida'
                  : 'Tu SOAT vence en 12 días'}
              </div>
              <div className={styles.s12}>Súbelo y sigue recibiendo pedidos</div>
              <button
                type="button"
                onClick={() => openDocModal('SOAT', soatStatus, () => setSoatStatus('En revisión'))}
                className={styles.s13}
              >
                Subir foto
              </button>
            </div>
            <div className={styles.s14}>
              <img src={img_36b4c297} alt="Documento" className={styles.s15} />
            </div>
          </div>
          <section className={styles.s16}>
            <button
              type="button"
              onClick={() => openDocModal('Cédula', 'Aprobada')}
              className={styles.s17}
            >
              <span className={styles.s18}>
                <svg
                  aria-hidden="true"
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={styles.s19}
                >
                  <path d="M16 10h2"></path>
                  <path d="M16 14h2"></path>
                  <path d="M6.17 15a3 3 0 0 1 5.66 0"></path>
                  <circle cx="9" cy="11" r="2"></circle>
                  <rect x="2" y="5" width="20" height="14" rx="2"></rect>
                </svg>
              </span>
              <span className={styles.s20}>Cédula</span>
              <span className={styles.s21}>Aprobada</span>
              <ChevronRight
                size={16}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0', color: '#7F8EA0' }}
              />
            </button>
            <button
              type="button"
              onClick={() => openDocModal('Licencia', 'Aprobada')}
              className={styles.s17}
            >
              <span className={styles.s18}>
                <svg
                  aria-hidden="true"
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={styles.s19}
                >
                  <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"></path>
                  <path d="M14 2v4a2 2 0 0 0 2 2h4"></path>
                  <path d="m9 15 2 2 4-4"></path>
                </svg>
              </span>
              <span className={styles.s20}>Licencia</span>
              <span className={styles.s21}>Aprobada</span>
              <ChevronRight
                size={16}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0', color: '#7F8EA0' }}
              />
            </button>
            <button
              type="button"
              onClick={() => openDocModal('SOAT', soatStatus, () => setSoatStatus('En revisión'))}
              className={styles.s17}
            >
              <span className={styles.s18}>
                <svg
                  aria-hidden="true"
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={styles.s19}
                >
                  <path d="M16 22h2a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v3"></path>
                  <path d="M14 2v4a2 2 0 0 0 2 2h4"></path>
                  <circle cx="8" cy="16" r="6"></circle>
                  <path d="M9.5 17.5 8 16.25V14"></path>
                </svg>
              </span>
              <span className={styles.s20}>SOAT</span>
              <span className={styles.s22}>{soatStatus}</span>
              <ChevronRight
                size={16}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0', color: '#7F8EA0' }}
              />
            </button>
            <button
              type="button"
              onClick={() =>
                openDocModal('Tecnomecánica', tecnoStatus, () => setTecnoStatus('En revisión'))
              }
              className={styles.s23}
            >
              <span className={styles.s18}>
                <svg
                  aria-hidden="true"
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={styles.s19}
                >
                  <path d="M14 2v4a2 2 0 0 0 2 2h4"></path>
                  <path d="M4.268 21a2 2 0 0 0 1.727 1H18a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v3"></path>
                  <path d="m9 18-1.5-1.5"></path>
                  <circle cx="5" cy="14" r="3"></circle>
                </svg>
              </span>
              <span className={styles.s20}>Tecnomecánica</span>
              <span className={styles.s24}>{tecnoStatus}</span>
              <ChevronRight
                size={16}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0', color: '#7F8EA0' }}
              />
            </button>
          </section>
          <section className={styles.s16}>
            <button type="button" onClick={openZoneModal} className={styles.s17}>
              <span className={styles.s18}>
                <Map size={19} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
              </span>
              <span className={styles.s20}>Zona</span>
              <span className={styles.s24}>{zone}</span>
              <ChevronRight
                size={16}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0', color: '#7F8EA0' }}
              />
            </button>
            <button type="button" onClick={openMotoModal} className={styles.s17}>
              <span className={styles.s18}>
                <svg
                  aria-hidden="true"
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={styles.s19}
                >
                  <circle cx="18.5" cy="17.5" r="3.5"></circle>
                  <circle cx="5.5" cy="17.5" r="3.5"></circle>
                  <circle cx="15" cy="5" r="1"></circle>
                  <path d="M12 17.5V14l-3-3 4-3 2 3h2"></path>
                </svg>
              </span>
              <span className={styles.s20}>Moto</span>
              <span className={styles.s24}>{motoLabel}</span>
              <ChevronRight
                size={16}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0', color: '#7F8EA0' }}
              />
            </button>
            <button type="button" onClick={openPayoutModal} className={styles.s23}>
              <span className={styles.s18}>
                <svg
                  aria-hidden="true"
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={styles.s19}
                >
                  <line x1="3" x2="21" y1="22" y2="22"></line>
                  <line x1="6" x2="6" y1="18" y2="11"></line>
                  <line x1="10" x2="10" y1="18" y2="11"></line>
                  <line x1="14" x2="14" y1="18" y2="11"></line>
                  <line x1="18" x2="18" y1="18" y2="11"></line>
                  <polygon points="12 2 20 7 4 7"></polygon>
                </svg>
              </span>
              <span className={styles.s20}>Dónde te pagamos</span>
              <span className={styles.s24}>{payoutAccount}</span>
              <ChevronRight
                size={16}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0', color: '#7F8EA0' }}
              />
            </button>
          </section>
        </main>
        <nav aria-label="Principal" className={styles.s25}>
          <RouterLink to="/home" aria-label="Cabina" className={styles.s26}>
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
              className={styles.s19}
            >
              <polygon points="3 11 22 2 13 21 11 13 3 11"></polygon>
            </svg>
          </RouterLink>
          <RouterLink to="/home/entrega" aria-label="Entregas" className={styles.s26}>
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
              className={styles.s19}
            >
              <path d="m16 16 2 2 4-4"></path>
              <path d="M21 10V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l2-1.14"></path>
              <path d="m7.5 4.27 9 5.15"></path>
              <polyline points="3.29 7 12 12 20.71 7"></polyline>
              <line x1="12" x2="12" y1="22" y2="12"></line>
            </svg>
          </RouterLink>
          <RouterLink to="/ganancias" aria-label="Ganancias" className={styles.s26}>
            <Banknote size={21} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
          <RouterLink to="/cuenta" aria-current="page" className={styles.s27}>
            <User size={19} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
            Cuenta
          </RouterLink>
        </nav>
      </div>
    </>
  );
}
