import { redirect } from 'next/navigation';

/* El inicio ya muestra los accesos principales: esta pantalla ya no hace falta. */
export default function Servicios() {
  redirect('/');
}
