import { img_d1b9d809 } from '@domix/assets';
import { copFormatter } from '@domix/core';
import { ArrowUpRight, Eye, EyeOff, Plus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import styles from '../screens/Cuenta.module.css';
import { useClientSession } from './ClientSessionProvider';

/** La tarjeta del Saldo Domix, igual en el perfil y al recargar. */
export function TarjetaSaldo({ quieta }: { quieta?: boolean }) {
  const navigate = useNavigate();
  const { wallet } = useClientSession();
  const [oculto, setOculto] = useState(() => localStorage.getItem('domix_saldo_oculto') === '1');
  return (
    <section className={styles.saldo}>
      <span>
        Saldo Domix
        <button
          type="button"
          aria-label={oculto ? 'Mostrar saldo' : 'Ocultar saldo'}
          onClick={() => {
            localStorage.setItem('domix_saldo_oculto', oculto ? '0' : '1');
            setOculto(!oculto);
          }}
        >
          {oculto ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </span>
      <b>{oculto ? '$ • • • • •' : copFormatter(wallet?.saldo ?? 0)}</b>
      <img src={img_d1b9d809} alt="" />
      {quieta ? null : (
        <div>
          <button type="button" onClick={() => navigate('/recargar')}>
            <Plus size={17} aria-hidden="true" /> Recargar
          </button>
          <button type="button" onClick={() => navigate('/pedir')}>
            <ArrowUpRight size={17} aria-hidden="true" /> Usar
          </button>
        </div>
      )}
    </section>
  );
}
