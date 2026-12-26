import type { BannerSlide } from '@domix/ui';
import { useMemo } from 'react';
import { useNavigate } from 'react-router';
import { usePrecioCali } from './cali';
import { esNavidad } from './navidad';

/** Lo que rota en la portada, igual en celular y computador. */
export function useNovedades(amplio = false): readonly BannerSlide[] {
  const navigate = useNavigate();
  const cali = usePrecioCali();
  return useMemo(() => {
    // En pantalla grande la foto ocupa media ventana: se usa la de 1080 px.
    const foto = (n: string) => `/intro/${amplio ? 'hd/' : ''}${n}.webp`;
    return [
      ...(esNavidad()
        ? [
            {
              id: 'navidad',
              title: 'Tu regalo llega hoy',
              ctaText: 'Enviar',
              imageUrl: '/video/inicio.webp',
              videoUrl: '/video/inicio.mp4',
              foco: '50% 12%',
              onActivate: () => void navigate('/pedir?tipo=domicilio'),
            },
          ]
        : []),
      {
        id: 'domicilios',
        title: 'A tu puerta, en minutos',
        ctaText: 'Pedir',
        imageUrl: amplio ? foto('entrega-sol') : '/portadas/domicilios.webp',
        foco: amplio ? '50% 24%' : '70% 30%',
        onActivate: () => void navigate('/pedir?tipo=domicilio'),
      },
      {
        id: 'cali',
        title: `A Cali por ${cali}`,
        ctaText: 'Ver salidas',
        imageUrl: foto('camioneta-via'),
        foco: '50% 64%',
        onActivate: () => void navigate('/cali'),
      },
      {
        id: 'bodega',
        title: 'Tu bodega sin arriendo',
        ctaText: 'Conocer',
        ...(amplio
          ? { imageUrl: '/video/contenedor.webp', videoUrl: '/video/contenedor.mp4' }
          : { imageUrl: '/portadas/bodega-b2b.webp' }),
        onActivate: () => void navigate('/logistica'),
      },
    ];
  }, [navigate, amplio, cali]);
}
