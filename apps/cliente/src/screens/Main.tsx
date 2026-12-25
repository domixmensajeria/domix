import { PedidoActivo } from '../lib/pedidoActivo';
import { BarraFlotante } from '../lib/BarraFlotante';
import { BannerCarousel, type BannerSlide, InstalarPwa, useDomixFeedback } from '@domix/ui';
import { useMemo, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { ChevronDown, ScanLine } from 'lucide-react';
import { img_c43c287c } from '@domix/assets';
import { usePedidoDraft } from '../lib/pedidoDraft';
import styles from './Main.module.css';
import { PideAhora } from '../lib/PideAhora';
import { esNavidad } from '../lib/navidad';

export function Main() {
  const { openModal, toast } = useDomixFeedback();
  const navigate = useNavigate();
  const [city, setCity] = useState<'Buenaventura' | 'Cali'>('Buenaventura');
  const [address, setAddress] = useState(
    () => sessionStorage.getItem('domix_pickup_address') || 'Buenaventura',
  );
  const nombreCompleto = localStorage.getItem('domix_cliente_nombre') ?? '';
  const nombre = nombreCompleto.split(' ')[0] ?? '';
  const iniciales =
    nombreCompleto
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('') || '··';
  const [{ ultimo }] = usePedidoDraft();

  const bannerSlides: readonly BannerSlide[] = useMemo(
    () => [
      ...(esNavidad()
        ? [
            {
              id: 'navidad',
              badge: 'Navidad Domix',
              title: 'Tu regalo llega hoy',
              subtitle: 'Lo recogemos y lo entregamos por ti.',
              ctaText: 'Enviar un regalo',
              gradient: '#111111',
              imageUrl: '/video/navidad.webp',
              videoUrl: '/video/navidad.mp4',
              onActivate: () => navigate('/pedir?tipo=domicilio'),
            },
          ]
        : []),
      {
        id: 'promo-domicilios',
        badge: 'Domicilios Express',
        title: 'Entregas hoy desde $6.000',
        subtitle: 'Recogida en minutos y tracking en vivo.',
        ctaText: 'Pedir ahora',
        gradient: 'linear-gradient(135deg, #111111 0%, #242424 100%)',
        imageUrl: '/banners/banner-domicilios.jpg',
        imageAlt: 'Repartidor Domix realizando entrega express puerta a puerta',
        onActivate: () => navigate('/pedir?tipo=domicilio'),
      },
      {
        id: 'promo-corredor-cali',
        badge: 'Corredor Cali',
        title: 'Viaja o envía a Cali',
        subtitle: 'Puestos desde $70.000 · Cajas verificadas.',
        ctaText: 'Ver salidas y carga',
        gradient: 'linear-gradient(135deg, #111111 0%, #242424 100%)',
        imageUrl: '/banners/banner-cali-corredor.jpg',
        imageAlt: 'Vehículo ejecutivo Domix en corredor vial hacia Cali',
        onActivate: () => navigate('/cali'),
      },
      {
        id: 'promo-bodega-b2b',
        badge: 'Bodega B2B',
        title: 'Almacena y despacha hoy',
        subtitle: 'Desde $1.000/ud al mes · Sin mínimos.',
        ctaText: 'Cotizar bodega',
        gradient: 'linear-gradient(135deg, #111111 0%, #242424 100%)',
        imageUrl: '/banners/banner-bodega-b2b.jpg',
        imageAlt: 'Centro logístico Domix para almacenamiento e inventario B2B',
        onActivate: () => navigate('/logistica'),
      },
      {
        id: 'comunidad-top',
        badge: 'Puntos Domix · 1%',
        title: 'Gana en tu Wallet Domix',
        subtitle: '1 pt por cada $2.000 · $20/pt · Vigencia 60 días.',
        ctaText: 'Ver mis puntos',
        gradient: 'linear-gradient(135deg, #111111 0%, #242424 100%)',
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
        <h1 className="solo-lectores">Domicilios y mensajería en Buenaventura y Cali</h1>
        <div className={styles.s2}>
          <header className={styles.s3}>
            <span className={styles.s4}>{iniciales}</span>
            <button type="button" onClick={openLocationPicker} className={styles.s5}>
              <span className={styles.s6}>
                {nombre ? `Hola, ${nombre}` : 'Hola'} · {city}
              </span>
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
          <RouterLink to="/pedir?buscar=1" className={styles.s11}>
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
          <PedidoActivo />
          {ultimo ? (
            <RouterLink to={`/seguimiento/${ultimo.codigo}`} className={styles.s15}>
              <span className={styles.s16}>Tu último pedido</span>
              <span className={styles.s17}>{ultimo.codigo}</span>
              <span className={styles.s18}>Toca para ver dónde va</span>
              <span className={styles.s26}>
                <div role="img" aria-label="Moto en camino" className={styles.s27}>
                  <img src={img_c43c287c} alt="" className={styles.s28} />
                </div>
              </span>
            </RouterLink>
          ) : null}
          <section>
            <h2 className={styles.s29}>
              Pide ahora
              <RouterLink to="/servicios" className={styles.s30}>
                Ver todo
              </RouterLink>
            </h2>
            <PideAhora />
          </section>
          <BannerCarousel ariaLabel="Destacados de la comunidad Domix" slides={bannerSlides} />
          <InstalarPwa variante="banner" />
        </div>
        <BarraFlotante />
      </div>
    </>
  );
}
