import { puertoLlamadas } from '@domix/api/hilos';
import { escucharVivo } from '@domix/api/vivo';
import { LlamadaProvider } from '@domix/ui/llamada';
import type { ReactNode } from 'react';

const puerto = puertoLlamadas(
  () => ({}),
  (f) => escucharVivo(['panel'], f),
);
/** Las llamadas a Soporte suenan en el panel de todo el equipo. */
export const Llamadas = ({ children }: { children: ReactNode }) => (
  <LlamadaProvider puerto={puerto}>{children}</LlamadaProvider>
);
