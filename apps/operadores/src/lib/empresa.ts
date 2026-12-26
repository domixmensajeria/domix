import { empresaInicio, type EstadoDespacho, type InicioEmpresa } from '@domix/api/empresa';
import { escucharVivo } from '@domix/api/vivo';
import { useCallback, useEffect, useState } from 'react';

// La última respuesta se guarda: al pasar de una pantalla a otra no hay espera.
let memoria: InicioEmpresa | null = null;

/** Todo lo de la empresa, al día mientras la app está abierta. */
export function useEmpresa() {
  const [datos, setDatos] = useState<InicioEmpresa | null>(memoria);
  const [error, setError] = useState(false);
  const cargar = useCallback(async () => {
    const { data } = await empresaInicio();
    if (data?.ok) {
      memoria = data;
      setDatos(data);
    }
    setError(!data?.ok);
  }, []);
  const id = datos?.empresa.id;
  useEffect(() => {
    const t0 = window.setTimeout(() => void cargar(), 0);
    const t = window.setInterval(() => void cargar(), 30000);
    const callar = id ? escucharVivo([`empresa:${id}`], () => void cargar()) : undefined;
    return () => {
      window.clearTimeout(t0);
      window.clearInterval(t);
      callar?.();
    };
  }, [cargar, id]);
  return { datos, error, cargar };
}
export const olvidarEmpresa = () => {
  memoria = null;
};

export const PASOS_ENVIO: Array<{ id: EstadoDespacho; n: string }> = [
  { id: 'nuevo', n: 'Por empacar' },
  { id: 'empacado', n: 'Empacado' },
  { id: 'en_camino', n: 'En camino' },
  { id: 'entregado', n: 'Entregado' },
];
export const EMPAQUES = [
  { id: 'sobre', n: 'Sobre', d: 'Papeles y tarjetas' },
  { id: 'bolsa', n: 'Bolsa', d: 'Ropa y textiles' },
  { id: 'caja', n: 'Caja', d: 'Para casi todo' },
  { id: 'fragil', n: 'Caja frágil', d: 'Con doble protección' },
] as const;

export const diaCorto = (f: string) =>
  new Date(f.length === 10 ? `${f}T12:00:00` : f).toLocaleDateString('es-CO', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
/** Fecha de Colombia, con `n` días de más. */
export const fechaEn = (n: number) =>
  new Date(Date.now() - 5 * 36e5 + n * 864e5).toISOString().slice(0, 10);
