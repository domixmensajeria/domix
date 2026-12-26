import { calificarServicio } from '@domix/api';
import { img_ba504eb2 } from '@domix/assets';
import { useDomixFeedback } from '@domix/ui';
import { useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Star } from 'lucide-react';
import { Volver } from '../lib/Volver';
import { Ajustes } from '../lib/Ajustes';
import styles from './Entregado.module.css';

const TEXTO = [
  'Toca las estrellas',
  'Cuéntanos qué pasó',
  'Podemos mejorar',
  'Estuvo bien',
  'Muy bien',
  '¡Excelente!',
];

export function Entregado() {
  const { code = '' } = useParams();
  const navigate = useNavigate();
  const { toast } = useDomixFeedback();
  const [n, setN] = useState(0);
  const [comentario, setComentario] = useState('');
  const [permite, setPermite] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!n || enviando) return;
    setEnviando(true);
    const { data, error } = await calificarServicio(code, n, comentario.trim(), permite);
    setEnviando(false);
    if (error) {
      toast(error.message || 'No pudimos guardar tu calificación.', 'warn');
      return;
    }
    toast(
      (data as { repetida?: boolean } | null)?.repetida
        ? 'Ya habías calificado esta entrega.'
        : '¡Gracias por contarnos!',
      'success',
    );
    navigate('/');
  };

  return (
    <div className={styles.marco}>
      <div className={styles.pantalla}>
        <img src="/intro/entrega-puerta.webp" alt="" className={styles.fondo} />
        <Ajustes movil esquina />
        <div className={styles.tope}>
          <Volver a={`/seguimiento/${encodeURIComponent(code)}`} />
        </div>
        <form onSubmit={(e) => void enviar(e)} className={styles.hoja}>
          <img src={img_ba504eb2} alt="" />
          <h1>¡Llegó!</h1>
          <p>¿Cómo te fue con esta entrega?</p>
          <div role="group" aria-label="Califica la entrega" className={styles.estrellas}>
            {[1, 2, 3, 4, 5].map((i) => (
              <button
                key={i}
                type="button"
                aria-label={`${i} estrellas`}
                aria-pressed={i === n}
                data-on={i <= n}
                onClick={() => setN(i)}
              >
                <Star size={36} aria-hidden="true" />
              </button>
            ))}
          </div>
          <span aria-live="polite">{TEXTO[n]}</span>
          <textarea
            value={comentario}
            onChange={(e) => setComentario(e.target.value)}
            maxLength={280}
            rows={2}
            placeholder="Escribe un comentario (opcional)"
            aria-label="Comentario"
          />
          {comentario.trim() ? (
            <label className={styles.permiso}>
              <input
                type="checkbox"
                checked={permite}
                onChange={(e) => setPermite(e.target.checked)}
              />
              Pueden publicar mi opinión con mi nombre
            </label>
          ) : null}
          <button type="submit" className={styles.enviar} disabled={!n || enviando}>
            {enviando ? 'Enviando…' : 'Enviar calificación'}
          </button>
        </form>
      </div>
    </div>
  );
}
