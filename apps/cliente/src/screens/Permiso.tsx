import { useNavigate } from 'react-router';
import { img_87a3fe6c } from '@domix/assets';
import { Volver } from '../lib/Volver';
import { Ajustes } from '../lib/Ajustes';
import styles from './Permiso.module.css';

/** Pide el permiso real del navegador. La suscripción la hace pedidoActivo al detectar el permiso. */
export function Permiso() {
  const navigate = useNavigate();
  const activar = async () => {
    if ('Notification' in window && Notification.permission === 'default')
      await Notification.requestPermission();
    navigate('/');
  };

  return (
    <div className={styles.marco}>
      <div className={styles.pantalla}>
        <img src="/intro/domi-moto.webp" alt="" className={styles.fondo} />
        <Ajustes movil esquina />
        <div className={styles.tope}>
          <Volver />
        </div>
        <section className={styles.texto}>
          <img src={img_87a3fe6c} alt="" />
          <h1>¿Te avisamos cuando esté cerca?</h1>
          <p>Cada cambio de tu pedido y tu viaje a Cali, aunque la app esté cerrada.</p>
          <button type="button" onClick={() => void activar()}>
            Sí, avísame
          </button>
          <button type="button" onClick={() => navigate('/')} className={styles.luego}>
            Ahora no
          </button>
        </section>
      </div>
    </div>
  );
}
