import { BannerCarousel, type BannerSlide, useDomixFeedback } from '@domix/ui';
import { useMemo, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { ChevronDown, ScanLine, User } from 'lucide-react';
import {
  img_ba504eb2,
  img_c43c287c,
  img_f2f43f45,
  img_f56f6ab7,
  img_fbe41948,
} from '@domix/assets';
import styles from './Main.module.css';

export function Main() {
  const { openModal, toast } = useDomixFeedback();
  const navigate = useNavigate();
  const [city, setCity] = useState<'Buenaventura' | 'Cali'>('Buenaventura');
  const [address, setAddress] = useState('Centro, Cra. 3');

  const bannerSlides: readonly BannerSlide[] = useMemo(
    () => [
      {
        id: 'promo-domicilios',
        badge: 'Domicilios Express · Buenaventura y Cali',
        title: 'Entregas puerta a puerta desde $6.000',
        subtitle:
          'Recogemos en minutos con repartidores verificados, seguimiento en vivo y prueba fotográfica.',
        ctaText: 'Pedir domicilio ahora',
        gradient: 'linear-gradient(135deg, #0E2238 0%, #1F4766 100%)',
        imageUrl: '/banners/banner-domicilios.jpg',
        imageAlt: 'Repartidor Domix realizando entrega express puerta a puerta',
        onActivate: () => navigate('/pedir?tipo=domicilio'),
      },
      {
        id: 'promo-corredor-cali',
        badge: 'Corredor Buenaventura ↔ Cali',
        title: 'Viajes compartidos y carga directa',
        subtitle:
          'Puesto ejecutivo desde $70.000 y encomiendas verificadas entre puertos y Cali todos los días.',
        ctaText: 'Reservar o enviar a Cali',
        gradient: 'linear-gradient(135deg, #1E4620 0%, #436527 100%)',
        imageUrl: '/banners/banner-cali-corredor.jpg',
        imageAlt: 'Vehículo ejecutivo Domix en corredor vial hacia Cali',
        onActivate: () => navigate('/cali'),
      },
      {
        id: 'promo-bodega-b2b',
        badge: 'Fulfillment & Bodega B2B',
        title: 'Almacena y despacha el mismo día',
        subtitle:
          'Guarda tu stock desde $1.000/ud al mes en Buenaventura o Cali y despacha desde 1 unidad.',
        ctaText: 'Cotizar almacenamiento',
        gradient: 'linear-gradient(135deg, #0B253A 0%, #2C5364 100%)',
        imageUrl: '/banners/banner-bodega-b2b.jpg',
        imageAlt: 'Centro logístico Domix para almacenamiento e inventario B2B',
        onActivate: () => navigate('/logistica'),
      },
      {
        id: 'comunidad-top',
        badge: 'Comunidad Domix · Puntos',
        title: 'Top 3 repartidores y bonos en tu Wallet',
        subtitle:
          'Jhon R., María M. y Luis S. lideran la semana. Acumula Puntos Domix reales en cada envío.',
        ctaText: 'Ver mis Puntos Domix',
        gradient: 'linear-gradient(135deg, #5C3D18 0%, #A96B33 100%)',
        imageUrl: '/banners/banner-domicilios.jpg',
        imageAlt: 'Comunidad de repartidores destacados y puntos Domix',
        onActivate: () => navigate('/cuenta'),
      },
    ],
    [navigate],
  );

  const openLocationPicker = () => {
    openModal({
      badge: 'Cobertura multi-ciudad',
      title: `Tu ubicación en ${city}`,
      subtitle: 'La app funciona unificada en Buenaventura y Cali con tarifas transparentes.',
      fields: [
        {
          name: 'ciudad',
          label: 'Ciudad',
          type: 'select',
          defaultValue: city,
          options: [
            { value: 'Buenaventura', label: 'Buenaventura' },
            { value: 'Cali', label: 'Cali' },
          ],
        },
        {
          name: 'barrio',
          label: 'Barrio o sector',
          type: 'select',
          defaultValue: address,
          options: [
            { value: 'Centro, Cra. 3', label: 'Buenaventura · Centro, Cra. 3 #2-10' },
            { value: 'Bellavista, Mz 4', label: 'Buenaventura · Bellavista, Mz 4' },
            { value: 'Muelle El Piñal', label: 'Buenaventura · Muelle El Piñal' },
            { value: 'Zona Pesquera', label: 'Buenaventura · Zona Pesquera' },
            { value: 'Aguablanca · Cali', label: 'Cali · Distrito de Aguablanca' },
            { value: 'Desepaz · Cali', label: 'Cali · Desepaz' },
            { value: 'Manuela Beltrán · Cali', label: 'Cali · Manuela Beltrán' },
            { value: 'Terminal de Cali', label: 'Cali · Terminal de Transportes' },
          ],
        },
        {
          name: 'custom',
          label: 'O escribe otra dirección exacta',
          placeholder: 'Calle, manzana o referencia',
        },
      ],
      confirmLabel: 'Confirmar ubicación',
      onConfirm: (v) => {
        const nextCity = v.ciudad === 'Cali' ? 'Cali' : 'Buenaventura';
        const next = (v.custom ?? '').trim() || (v.barrio ?? 'Centro, Cra. 3');
        setCity(nextCity);
        setAddress(next);
        sessionStorage.setItem('domix_city', nextCity);
        sessionStorage.setItem('domix_pickup_address', next);
        toast(`Ubicación actualizada (${nextCity}): ${next}.`, 'success');
      },
    });
  };

  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <header className={styles.s3}>
            <span className={styles.s4}>YR</span>
            <button type="button" onClick={openLocationPicker} className={styles.s5}>
              <span className={styles.s6}>Hola, Yuli · {city}</span>
              <span className={styles.s7}>
                {`${address} `}
                <ChevronDown
                  size={16}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
              </span>
            </button>
            <RouterLink to="/avisos" aria-label="Avisos, 2 nuevos" className={styles.s8}>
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
                className={styles.s9}
              >
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path>
                <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path>
              </svg>
              <span className={styles.s10}></span>
            </RouterLink>
          </header>
          <RouterLink to="/pedir" className={styles.s11}>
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
              className={styles.s12}
            >
              <circle cx="11" cy="11" r="8"></circle>
              <path d="m21 21-4.3-4.3"></path>
            </svg>
            <span className={styles.s13}>¿Qué llevamos y a dónde?</span>
            <span className={styles.s14}>
              <ScanLine
                size={19}
                strokeWidth={1.7}
                aria-hidden="true"
                style={{ flexShrink: '0' }}
              />
            </span>
          </RouterLink>
          <RouterLink to="/seguimiento/:code" className={styles.s15}>
            <span className={styles.s16}>En camino</span>
            <span className={styles.s17}>Llega en 8 min</span>
            <span className={styles.s18}>Domicilio a Zona Pesquera</span>
            <span className={styles.s19}>
              <div role="img" aria-label="Paso 3 de 4" className={styles.s20}>
                <span className={styles.s21}></span>
                <span className={styles.s22}></span>
                <span className={styles.s21}></span>
                <span className={styles.s22}></span>
                <span className={styles.s23}></span>
                <span className={styles.s24}></span>
                <span className={styles.s25}></span>
              </div>
            </span>
            <span className={styles.s26}>
              <div role="img" aria-label="Moto en camino" className={styles.s27}>
                <img src={img_c43c287c} alt="" className={styles.s28} />
              </div>
            </span>
          </RouterLink>
          <section>
            <h2 className={styles.s29}>
              Pide ahora
              <RouterLink to="/servicios" className={styles.s30}>
                Ver todo
              </RouterLink>
            </h2>
            <div className={styles.s31}>
              <RouterLink to="/pedir?tipo=domicilio" className={styles.s32}>
                <img src={img_ba504eb2} alt="" className={styles.s33} />
                <span className={styles.s34}>Domicilios</span>
                <span className={styles.s35}>$6.000</span>
              </RouterLink>
              <RouterLink to="/pedir?tipo=mandado" className={styles.s32}>
                <img src={img_f2f43f45} alt="" className={styles.s33} />
                <span className={styles.s34}>Mandados</span>
                <span className={styles.s35}>$5.000 base</span>
              </RouterLink>
              <RouterLink to="/cali" className={styles.s32}>
                <img src={img_fbe41948} alt="" className={styles.s33} />
                <span className={styles.s34}>Viajes a Cali</span>
                <span className={styles.s35}>$70.000</span>
              </RouterLink>
              <RouterLink to="/masiva" className={styles.s32}>
                <img src={img_f56f6ab7} alt="" className={styles.s33} />
                <span className={styles.s34}>Distribución Masiva</span>
                <span className={styles.s35}>B2B $4.000</span>
              </RouterLink>
            </div>
          </section>
          <BannerCarousel ariaLabel="Destacados de la comunidad Domix" slides={bannerSlides} />
        </div>
        <nav aria-label="Principal" className={styles.s41}>
          <RouterLink to="/" aria-current="page" className={styles.s42}>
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
              className={styles.s9}
            >
              <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"></path>
              <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
            </svg>
            Inicio
          </RouterLink>
          <RouterLink to="/logistica" aria-label="Logística" className={styles.s43}>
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
              className={styles.s9}
            >
              <path d="M12 10.189V14"></path>
              <path d="M12 2v3"></path>
              <path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6"></path>
              <path d="M19.38 20A11.6 11.6 0 0 0 21 14l-8.188-3.639a2 2 0 0 0-1.624 0L3 14a11.6 11.6 0 0 0 2.81 7.76"></path>
              <path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1s1.2 1 2.5 1c2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"></path>
            </svg>
          </RouterLink>
          <RouterLink to="/pedidos" aria-label="Actividad" className={styles.s43}>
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
              className={styles.s9}
            >
              <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"></path>
              <path d="M14 8H8"></path>
              <path d="M16 12H8"></path>
              <path d="M13 16H8"></path>
            </svg>
          </RouterLink>
          <RouterLink to="/cuenta" aria-label="Cuenta" className={styles.s43}>
            <User size={21} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
        </nav>
      </div>
    </>
  );
}
