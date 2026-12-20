import { Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';

/** Mismo botón de volver en toda la app (el estilo está en coherencia.css). */
export function Volver({ a = '/' }: { a?: string }) {
  return (
    <Link to={a} aria-label="Volver">
      <ArrowLeft size={20} strokeWidth={1.9} aria-hidden="true" />
    </Link>
  );
}
