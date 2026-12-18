import { registrarDocumento } from '@domix/api';
import { useDomixFeedback } from '@domix/ui';
import { Ticket } from 'lucide-react';
import { useNavigate } from 'react-router';
import { img_bc39efbf, img_c43c287c } from '@domix/assets';
import styles from './RepRegistro.module.css';

export function RepRegistro() {
  const { openModal, toast } = useDomixFeedback();
  const navigate = useNavigate();

  const startSignup = (role: 'moto' | 'placa_blanca') => {
    const isCali = role === 'placa_blanca';
    openModal({
      badge: isCali ? 'Inscripción Placa Blanca' : 'Inscripción Domiciliario Moto',
      title: isCali ? 'Registra tu vehículo Cali ↔ B/tura' : 'Registra tu moto en Domix',
      subtitle: 'Creamos tu ticket INS para revisar documentos en menos de 24 h.',
      fields: [
        {
          name: 'nombre',
          label: 'Nombre completo',
          placeholder: 'Ej. Brayan Cuero',
          required: true,
        },
        {
          name: 'celular',
          label: 'WhatsApp / Celular',
          type: 'tel',
          defaultValue: '3157924906',
          required: true,
        },
        {
          name: 'placa',
          label: 'Placa del vehículo',
          defaultValue: isCali ? 'WXP 309' : 'RTK 42F',
          required: true,
        },
        {
          name: 'nequi',
          label: 'Cuenta Nequi o Daviplata',
          defaultValue: '3157924906',
          required: true,
        },
      ],
      confirmLabel: 'Enviar solicitud',
      onConfirm: async (v) => {
        const ticket = `INS-${Math.floor(100000 + Math.random() * 899999)}`;
        await registrarDocumento({
          nombre: v.nombre ?? 'Conductor',
          celular: v.celular ?? '',
          placa: v.placa ?? '',
          tipo: role,
          ticket,
        }).catch(() => undefined);
        toast(`Solicitud ${ticket} creada. Ya puedes explorar la cabina.`, 'success');
        navigate(isCali ? '/cali' : '/home');
      },
    });
  };

  const openTicketLookup = () => {
    openModal({
      badge: 'Seguimiento de inscripción',
      title: 'Consultar ticket INS',
      subtitle: 'Ingresa el código recibido por WhatsApp al postularte.',
      fields: [{ name: 'ticket', label: 'Código INS', defaultValue: 'INS-7F2A91', required: true }],
      confirmLabel: 'Consultar estado',
      onConfirm: (v) => {
        toast(
          `Ticket ${(v.ticket ?? 'INS-7F2A91').toUpperCase()}: 5 de 6 documentos revisados.`,
          'info',
        );
      },
    });
  };

  return (
    <>
      <div className={styles.s1}>
        <main className={styles.s2}>
          <h1 className={styles.s3}>
            ¿Con qué vas
            <br />a trabajar?
          </h1>
          <p className={styles.s4}>Creas tu cuenta hoy y subes los papeles a tu ritmo.</p>
          <button
            type="button"
            onClick={() => startSignup('moto')}
            className={styles.s5}
            style={{
              width: '100%',
              textAlign: 'left',
              border: 0,
              font: 'inherit',
              cursor: 'pointer',
            }}
          >
            <span className={styles.s6}>Moto</span>
            <span className={styles.s7}>Domicilios, mandados y trámites</span>
            <span className={styles.s8}>
              <span className={styles.s9}>70%</span>
              <span className={styles.s10}>de cada servicio</span>
            </span>
            <span className={styles.s11}>
              <div role="img" aria-label="Moto Domix" className={styles.s12}>
                <img src={img_c43c287c} alt="" className={styles.s13} />
              </div>
            </span>
          </button>
          <button
            type="button"
            onClick={() => startSignup('placa_blanca')}
            className={styles.s14}
            style={{
              width: '100%',
              textAlign: 'left',
              border: 0,
              font: 'inherit',
              cursor: 'pointer',
            }}
          >
            <span className={styles.s6}>Placa blanca</span>
            <span className={styles.s7}>Viajes y carga entre Buenaventura y Cali</span>
            <span className={styles.s8}>
              <span className={styles.s9}>$63.000</span>
              <span className={styles.s10}>por pasajero</span>
            </span>
            <span className={styles.s11}>
              <div role="img" aria-label="Van placa blanca" className={styles.s15}>
                <img src={img_bc39efbf} alt="" className={styles.s16} />
              </div>
            </span>
          </button>
          <button
            type="button"
            onClick={openTicketLookup}
            className={styles.s17}
            style={{ width: '100%', border: 0, font: 'inherit', cursor: 'pointer' }}
          >
            <Ticket size={18} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
            Ya tengo un ticket INS
          </button>
          <p className={styles.s18}>Al inscribirte aceptas los Términos y la Privacidad.</p>
        </main>
      </div>
    </>
  );
}
