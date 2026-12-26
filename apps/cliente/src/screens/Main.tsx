import {
  ico_distribucion,
  ico_domicilios,
  ico_envios,
  ico_viajes,
  img_d1b9d809,
} from '@domix/assets';
import { diaColombia } from '@domix/core';
import { BannerCarousel, type BannerSlide, sonar } from '@domix/ui';
import { ArrowRight, ArrowRightLeft, MapPin, Search, Ticket, UserRound } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Ajustes } from '../lib/Ajustes';
import { BarraFlotante } from '../lib/BarraFlotante';
import { useAhora } from '../lib/cali';
import { esNavidad } from '../lib/navidad';
import { PideAhora } from '../lib/PideAhora';
import { Salidas } from '../lib/Salidas';
import styles from './Main.module.css';

type Modo = 'envios' | 'viajes';

export function Main() {
  const navigate = useNavigate();
  const [modo, setModo] = useState<Modo>(
    () => (sessionStorage.getItem('domix_modo') as Modo | null) ?? 'envios',
  );
  const [ciudad, setCiudad] = useState(() => localStorage.getItem('domix_city') ?? 'Buenaventura');
  const otra = ciudad === 'Cali' ? 'Buenaventura' : 'Cali';
  const ahora = useAhora(60000);
  const nombre = (localStorage.getItem('domix_cliente_nombre') ?? '').split(' ')[0];

  const cambiarModo = (m: Modo) => {
    sonar('toque');
    sessionStorage.setItem('domix_modo', m);
    setModo(m);
  };
  const cambiarCiudad = () => {
    sonar('toque');
    localStorage.setItem('domix_city', otra);
    setCiudad(otra);
  };

  const slides: readonly BannerSlide[] = useMemo(
    () => [
      ...(esNavidad()
        ? [
            {
              id: 'navidad',
              title: 'Tu regalo llega hoy',
              ctaText: 'Enviar',
              imageUrl: '/video/inicio.webp',
              videoUrl: '/video/inicio.mp4',
              foco: '50% 12%',
              onActivate: () => navigate('/pedir?tipo=domicilio'),
            },
          ]
        : []),
      {
        id: 'domicilios',
        title: 'A tu puerta, en minutos',
        ctaText: 'Pedir',
        imageUrl: '/portadas/domicilios.webp',
        foco: '70% 30%',
        onActivate: () => navigate('/pedir?tipo=domicilio'),
      },
      {
        id: 'cali',
        title: 'A Cali desde $60.000',
        ctaText: 'Ver salidas',
        imageUrl: '/intro/camioneta-via.webp',
        foco: '50% 64%',
        onActivate: () => navigate('/cali'),
      },
      {
        id: 'bodega',
        title: 'Tu bodega sin arriendo',
        ctaText: 'Conocer',
        imageUrl: '/portadas/bodega-b2b.webp',
        onActivate: () => navigate('/logistica'),
      },
    ],
    [navigate],
  );

  return (
    <div className={styles.pantalla}>
      <h1 className="solo-lectores">Domicilios, envíos y viajes en Buenaventura y Cali</h1>
      <header className={styles.cabeza}>
        <img src={img_d1b9d809} alt="Domix" />
        <Ajustes />
        <Link to="/cuenta" aria-label="Mi cuenta" className={styles.cuenta}>
          <UserRound size={17} strokeWidth={1.9} aria-hidden="true" />
        </Link>
      </header>

      <div className={styles.modos} role="tablist" aria-label="Qué necesitas">
        <button
          type="button"
          role="tab"
          aria-selected={modo === 'envios'}
          onClick={() => cambiarModo('envios')}
        >
          <img src={ico_domicilios} alt="" /> Envíos
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={modo === 'viajes'}
          onClick={() => cambiarModo('viajes')}
        >
          <img src={ico_viajes} alt="" /> Viajes
        </button>
      </div>

      {modo === 'envios' ? (
        <main key="envios" className={styles.cuerpo}>
          <div className={styles.buscar}>
            <Link to={`/pedir?buscar=1${ciudad === 'Cali' ? '&ciudad=cali' : ''}`}>
              <Search size={19} strokeWidth={2.1} aria-hidden="true" />
              <span>{nombre ? `¿Qué llevamos, ${nombre}?` : '¿Qué llevamos y a dónde?'}</span>
            </Link>
            <button type="button" onClick={cambiarCiudad} aria-label={`Cambiar a ${otra}`}>
              <MapPin size={14} strokeWidth={2.2} aria-hidden="true" /> {ciudad}
            </button>
          </div>
          <BannerCarousel ariaLabel="Novedades" slides={slides} />
          <section>
            <h2>
              Pide ahora
              <Link to="/servicios" aria-label="Ver todos los servicios">
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </h2>
            <PideAhora />
          </section>
          <section className={styles.mas}>
            <Link to="/cali/encomienda">
              <img src={ico_envios} alt="" />
              <b>Paquete a Cali</b>
              <span>Desde $26.000</span>
            </Link>
            <Link to="/logistica">
              <img src={ico_distribucion} alt="" />
              <b>Bodega</b>
              <span>Para tu negocio</span>
            </Link>
          </section>
        </main>
      ) : (
        <main key="viajes" className={styles.cuerpo}>
          <div className={styles.ruta}>
            <div>
              <span>Sales de</span>
              <b>{ciudad}</b>
            </div>
            <button type="button" onClick={cambiarCiudad} aria-label="Invertir sentido">
              <ArrowRightLeft size={17} aria-hidden="true" />
            </button>
            <div>
              <span>Llegas a</span>
              <b>{otra}</b>
            </div>
          </div>
          <section>
            <h2>
              Próximas salidas
              <Link to="/cali/ticket" className={styles.tiquetes}>
                <Ticket size={15} aria-hidden="true" /> Mis tiquetes
              </Link>
            </h2>
            <Salidas
              key={ciudad}
              origen={ciudad}
              dia={diaColombia(ahora)}
              onReservar={(b) => navigate(`/cali?de=${ciudad}&salida=${b.salida!.id}`)}
              onAvisar={(b) => navigate(`/cali?de=${ciudad}&aviso=${b.hora}`)}
            />
          </section>
          <Link to="/cali" className={styles.postal}>
            <img src="/intro/viajeros.webp" alt="" />
            <b>Aparta con el 30%</b>
            <span>El resto lo pagas al subir</span>
          </Link>
        </main>
      )}
      <BarraFlotante
        accion={
          modo === 'envios'
            ? { texto: 'Pedir', onClick: () => navigate('/pedir') }
            : {
                texto: 'Ver salidas',
                onClick: () => navigate(`/cali?de=${ciudad}`),
              }
        }
      />
    </div>
  );
}
