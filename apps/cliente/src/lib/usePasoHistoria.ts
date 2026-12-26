import { useLocation, useNavigate } from 'react-router';

/** El paso vive en el historial: «atrás» en el celular devuelve una pregunta, no cierra el formulario. */
export function usePasoHistoria(total: number): [number, (n: number) => void] {
  const lugar = useLocation();
  const navigate = useNavigate();
  const n = Number((lugar.state as { n?: number } | null)?.n ?? 1);
  return [
    Math.min(Math.max(1, n), total),
    (k) => void navigate(lugar.pathname + lugar.search, { state: { n: k } }),
  ];
}
