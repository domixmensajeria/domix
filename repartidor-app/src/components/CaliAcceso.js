'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from './ui';
import { supabase } from '../lib/supabaseClient';

/* Acceso a "Mis viajes a Cali" desde el inicio. Aparece solo si el conductor tiene
   salidas o encomiendas, o si su cuenta es solo intermunicipal (placa blanca / platón). */
export default function CaliAcceso() {
  const router = useRouter();
  const [info, setInfo] = useState(null);

  useEffect(() => {
    let vivo = true;
    supabase.rpc('cali_mis_salidas').then(({ data }) => { if (vivo && data) setInfo(data); }).catch(() => {});
    return () => { vivo = false; };
  }, []);

  if (!info) return null;
  const n = (info.salidas?.length || 0) + (info.encomiendas?.length || 0);
  if (!n && !info.solo_intermunicipal) return null;

  return (
    <button
      onClick={() => router.push('/cali')}
      style={{ display: 'flex', alignItems: 'center', gap: 13, width: '100%', padding: 15, borderRadius: 18, marginBottom: 14, textAlign: 'left', background: 'var(--primary-container)', color: 'var(--on-primary-container)' }}
    >
      <span style={{ width: 46, height: 46, borderRadius: 14, background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
        <Icon name="airport_shuttle" size={24} fill color="var(--on-primary)" />
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontWeight: 800, fontSize: 15 }}>Mis viajes a Cali</span>
        <span style={{ display: 'block', fontSize: 12, opacity: 0.8, marginTop: 2 }}>
          {n ? `${info.salidas?.length || 0} salida(s) · ${info.encomiendas?.length || 0} encomienda(s)` : 'Cuando te programen una salida, la ves aquí'}
        </span>
      </span>
      <Icon name="chevron_right" size={22} />
    </button>
  );
}
