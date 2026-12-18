import { useDomixFeedback } from '@domix/ui';
import { Link as RouterLink } from 'react-router';
import { Banknote, ChevronRight, Power, User, Wallet } from 'lucide-react';
import { img_77f2e2c3, img_87a3fe6c, img_a59af661 } from '@domix/assets';
import styles from './RepCabina.module.css';
import { useRepCabinaLogic } from './RepCabina.logic';

export function RepCabina() {
  const { bg, d, fg, h, on, t, tg } = useRepCabinaLogic();
  const { toast } = useDomixFeedback();
  const handleToggle = () => {
    tg();
    toast(
      on
        ? 'Pasaste a descanso. No recibirás nuevas ofertas hasta conectarte.'
        : '¡Conectado! Ya estás recibiendo pedidos en zona Isla.',
      on ? 'info' : 'success',
    );
  };
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <img src={img_a59af661} alt="Vista 3D real de Buenaventura" className={styles.s3} />
          <div className={styles.s4}>
            <span className={styles.s5}></span>
            <span className={styles.s6}>
              <img src={img_77f2e2c3} alt="Tu moto" className={styles.s7} />
            </span>
          </div>
          <div className={styles.s8}>
            <span className={styles.s9}>
              <svg
                aria-hidden="true"
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={styles.s10}
              >
                <path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"></path>
              </svg>
            </span>
          </div>
          <div className={styles.s11}>
            <span className={styles.s12}>
              <svg
                aria-hidden="true"
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={styles.s10}
              >
                <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path>
                <path d="M3 6h18"></path>
                <path d="M16 10a4 4 0 0 1-8 0"></path>
              </svg>
            </span>
          </div>
          <div className={styles.s13}>
            <span className={styles.s12}>
              <svg
                aria-hidden="true"
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={styles.s10}
              >
                <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"></path>
                <path d="M12 22V12"></path>
                <path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"></path>
                <path d="m7.5 4.27 9 5.15"></path>
              </svg>
            </span>
          </div>
          <div className={styles.s14}>
            <span className={styles.s12}>
              <svg
                aria-hidden="true"
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={styles.s10}
              >
                <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"></path>
                <path d="M14 2v4a2 2 0 0 0 2 2h4"></path>
                <path d="M10 9H8"></path>
                <path d="M16 13H8"></path>
                <path d="M16 17H8"></path>
              </svg>
            </span>
          </div>
          <span className={styles.s15}>© OpenStreetMap</span>
        </div>
        <div className={styles.s16}></div>
        <div className={styles.s17}>
          <button
            type="button"
            role="switch"
            aria-checked={on}
            onClick={handleToggle}
            style={{
              border: '0',
              font: 'inherit',
              cursor: 'pointer',
              textDecoration: 'none',
              boxSizing: 'border-box',
              height: '52px',
              borderRadius: '26px',
              paddingLeft: '20px',
              paddingRight: '6px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              fontSize: '15px',
              fontWeight: '600',
              background: `${bg}`,
              color: `${fg}`,
              boxShadow: '0 14px 26px -12px rgba(0,0,0,.6)',
            }}
          >
            {t}
            <span className={styles.s18}>
              <Power size={17} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
            </span>
          </button>
          <RouterLink to="/ganancias" className={styles.s19}>
            <Wallet
              size={17}
              strokeWidth={1.7}
              aria-hidden="true"
              style={{ flexShrink: '0', color: '#E9DAC3' }}
            />
            $48.300
          </RouterLink>
        </div>
        <span className={styles.s20}>© OpenStreetMap</span>
        <div className={styles.s21}>
          <div className={styles.s22}>
            <div className={styles.s23}>
              <img src={img_87a3fe6c} alt="Campana" className={styles.s24} />
            </div>
            <div className={styles.s25}>
              <h1 className={styles.s26}>{h}</h1>
              <p className={styles.s27}>{d}</p>
            </div>
          </div>
          <div className={styles.s28}>
            <div>
              <div className={styles.s29}>6</div>
              <div className={styles.s30}>entregas</div>
            </div>
            <div>
              <div className={styles.s29}>18,4</div>
              <div className={styles.s30}>km</div>
            </div>
            <div>
              <div className={styles.s29}>4 h 10</div>
              <div className={styles.s30}>en línea</div>
            </div>
          </div>
          <RouterLink
            to="/ganancias"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              padding: '10px 14px',
              borderRadius: 16,
              background: '#16263A',
              color: '#FFFFFF',
              textDecoration: 'none',
              marginBottom: 8,
            }}
          >
            <span style={{ fontSize: 12, fontWeight: 700, color: '#B5CE9E' }}>
              Reto Express · 48/65 viajes (4 días)
            </span>
            <span style={{ fontSize: 12, fontWeight: 800, color: '#E9DAC3' }}>Bono $45.000</span>
          </RouterLink>
          <RouterLink to="/home/oferta" className={styles.s31}>
            <span className={styles.s32}></span>
            <span className={styles.s25}>4 pedidos cerca, zona Isla</span>
            <ChevronRight
              size={17}
              strokeWidth={1.7}
              aria-hidden="true"
              style={{ flexShrink: '0' }}
            />
          </RouterLink>
        </div>
        <nav aria-label="Principal" className={styles.s33}>
          <RouterLink to="/home" aria-current="page" className={styles.s34}>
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
              className={styles.s10}
            >
              <polygon points="3 11 22 2 13 21 11 13 3 11"></polygon>
            </svg>
            Cabina
          </RouterLink>
          <RouterLink to="/home/entrega" aria-label="Entregas" className={styles.s35}>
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
              className={styles.s10}
            >
              <path d="m16 16 2 2 4-4"></path>
              <path d="M21 10V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l2-1.14"></path>
              <path d="m7.5 4.27 9 5.15"></path>
              <polyline points="3.29 7 12 12 20.71 7"></polyline>
              <line x1="12" x2="12" y1="22" y2="12"></line>
            </svg>
          </RouterLink>
          <RouterLink to="/ganancias" aria-label="Ganancias" className={styles.s35}>
            <Banknote size={21} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
          <RouterLink to="/cuenta" aria-label="Cuenta" className={styles.s35}>
            <User size={21} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
        </nav>
      </div>
    </>
  );
}
