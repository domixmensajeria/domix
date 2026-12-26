import { getSupabaseClient } from '@domix/api/client';
import { suscribirPush } from '@domix/api/push';
import { guardarCuentaRetiro, guardarPreferencias, guardarVehiculo } from '@domix/api/rpcs';
import { activarSonido, sonar, sonidoActivo, useDomixFeedback } from '@domix/ui';
import {
  Bell,
  ChevronRight,
  CirclePlay,
  FileText,
  LifeBuoy,
  Landmark,
  LogOut,
  MapPin,
  Star,
  Volume2,
} from 'lucide-react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { alta, Escena } from '../lib/Escena';
import s from '../lib/app.module.css';
import { useCourierSession } from '../lib/CourierSessionProvider';
import { repetirGuia } from '../lib/Guia';
import { Marco } from '../lib/Marco';
import { LogoPago, marcaDe } from '@domix/ui/medios';
import c from './RepCuenta.module.css';

interface Perfil {
  nombre: string;
  rating: number | null;
  entregas: number;
  zona: string;
  cuenta: string;
  placa: string;
  color: string;
  tipoVehiculo: string;
}

const WHATSAPP =
  'https://wa.me/573157924906?text=Hola%20Domix%2C%20quiero%20actualizar%20mis%20documentos%20de%20conductor';

export function RepCuenta() {
  const [suena, setSuena] = useState(sonidoActivo);
  const { openModal, toast } = useDomixFeedback();
  const { session, logout, vehicleRole } = useCourierSession();
  const navigate = useNavigate();
  const profileId = session?.profileId;
  const placa = vehicleRole === 'placa_blanca';
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [avisos, setAvisos] = useState(() =>
    'Notification' in window ? Notification.permission : 'denied',
  );

  const cargar = useCallback(async () => {
    if (!profileId) return;
    const sb = getSupabaseClient();
    const [cp, pr, ve] = await Promise.all([
      sb
        .from('courier_profiles')
        .select('rating,total_deliveries,work_zone,payout_account,payout_method')
        .eq('id', profileId)
        .maybeSingle(),
      sb.from('profiles').select('first_name,last_name').eq('id', profileId).maybeSingle(),
      sb
        .from('vehicles')
        .select('plate,color,vehicle_type')
        .eq('courier_id', profileId)
        .eq('is_active', true)
        .maybeSingle(),
    ]);
    const cu = cp.data as {
      rating?: number;
      total_deliveries?: number;
      work_zone?: string;
      payout_account?: string;
      payout_method?: string;
    } | null;
    const p = pr.data as { first_name?: string; last_name?: string } | null;
    const v = ve.data as { plate?: string; color?: string; vehicle_type?: string } | null;
    setPerfil({
      nombre:
        [p?.first_name, p?.last_name].filter(Boolean).join(' ') ||
        session?.firstName ||
        'Conductor',
      rating: cu?.rating != null ? Number(cu.rating) : null,
      entregas: Number(cu?.total_deliveries ?? 0),
      zona: cu?.work_zone ?? 'Todas las áreas',
      cuenta: cu?.payout_account ? `${cu.payout_method ?? ''} ${cu.payout_account}`.trim() : '',
      placa: v?.plate ?? '',
      color: v?.color ?? '',
      tipoVehiculo: v?.vehicle_type ?? 'moto',
    });
  }, [profileId, session?.firstName]);

  useEffect(() => {
    const t = window.setTimeout(() => void cargar(), 0);
    return () => window.clearTimeout(t);
  }, [cargar]);

  const guardado = (r: { data: unknown; error: Error | null }, ok: string) => {
    const fila = (Array.isArray(r.data) ? r.data[0] : r.data) as {
      ok?: boolean;
      motivo?: string;
      error?: string;
    } | null;
    if (r.error || fila?.ok === false)
      throw new Error(fila?.motivo ?? fila?.error ?? 'No se pudo guardar. Intenta de nuevo.');
    toast(ok, 'success');
    return cargar();
  };
  const miId = () => {
    if (!profileId) throw new Error('Inicia sesión de nuevo.');
    return profileId;
  };

  const editarZona = () =>
    openModal({
      title: 'Tu zona',
      subtitle: 'Dónde prefieres recibir pedidos.',
      fields: [
        {
          name: 'zone',
          label: 'Zona',
          type: 'select',
          defaultValue: perfil?.zona ?? 'Todas las áreas',
          options: [
            { value: 'Isla', label: 'Isla (Centro, El Piñal)' },
            { value: 'Continente', label: 'Continente (Bellavista, Independencia, El Faro)' },
            { value: 'Todas las áreas', label: 'Toda Buenaventura' },
          ],
        },
      ],
      confirmLabel: 'Guardar zona',
      onConfirm: async (v) =>
        guardado(
          await guardarPreferencias({
            p_courier_id: miId(),
            p_zona: v.zone ?? 'Todas las áreas',
            p_horario: 'Todo el día',
          }),
          'Zona actualizada.',
        ),
    });

  const editarVehiculo = () =>
    openModal({
      title: 'Tu vehículo',
      fields: [
        { name: 'placa', label: 'Placa', defaultValue: perfil?.placa ?? '', required: true },
        { name: 'color', label: 'Color', defaultValue: perfil?.color ?? '' },
      ],
      confirmLabel: 'Guardar',
      onConfirm: async (v) =>
        guardado(
          await guardarVehiculo({
            p_courier_id: miId(),
            p_tipo: perfil?.tipoVehiculo ?? 'moto',
            p_placa: (v.placa ?? '').toUpperCase().trim(),
            p_color: v.color ?? null,
          }),
          'Vehículo actualizado.',
        ),
    });

  const editarCuenta = () =>
    openModal({
      title: 'Dónde te pagamos',
      fields: [
        {
          name: 'banco',
          label: 'Billetera o banco',
          type: 'select',
          defaultValue: 'Nequi',
          options: ['Nequi', 'Daviplata', 'Bancolombia'].map((x) => ({ value: x, label: x })),
        },
        { name: 'numero', label: 'Número de cuenta o celular', required: true },
      ],
      confirmLabel: 'Guardar cuenta',
      onConfirm: async (v) =>
        guardado(
          await guardarCuentaRetiro({
            p_courier_id: miId(),
            p_metodo: v.banco ?? 'Nequi',
            p_cuenta: (v.numero ?? '').trim(),
          }),
          'Cuenta de pago actualizada.',
        ),
    });

  const activarAvisos = async () => {
    if (!('Notification' in window)) return toast('Este navegador no permite avisos.', 'warn');
    const p = await Notification.requestPermission();
    setAvisos(p);
    if (p !== 'granted') return toast('Activa los avisos en los ajustes del navegador.', 'warn');
    await suscribirPush([], session?.token);
    toast('Avisos activados.', 'success');
  };

  const marca = marcaDe(perfil?.cuenta);
  const fila = (icono: ReactNode, titulo: string, valor: string, onClick: () => void) => (
    <button type="button" onClick={onClick} className={s.item}>
      <i>{icono}</i>
      <div>
        <b>{titulo}</b>
        <small>{valor}</small>
      </div>
      <ChevronRight size={19} aria-hidden="true" />
    </button>
  );

  return (
    <Marco>
      <div role="main" className={s.hoja}>
        <section className={`${s.foto} ${s.portada} ${c.perfil}`}>
          <img
            src={placa ? '/fotos/camioneta-via.webp' : '/fotos/equipo.webp'}
            srcSet={alta(placa ? 'camioneta-via' : 'equipo')}
            sizes="(min-width: 960px) 80vw, 100vw"
            alt=""
            style={{ objectPosition: placa ? '50% 66%' : '50% 30%' }}
          />
          <h1 className={s.titulo}>{perfil?.nombre ?? session?.firstName ?? 'Tu cuenta'}</h1>
          <p>
            {placa ? 'Conductor placa blanca' : 'Repartidor Domix'}
            {perfil?.rating != null ? (
              <>
                {' · '}
                <Star size={14} fill="currentColor" aria-hidden="true" />{' '}
                {perfil.rating.toLocaleString('es-CO')}
              </>
            ) : null}
            {perfil && !placa ? ` · ${perfil.entregas} entregas` : ''}
          </p>
        </section>
        <div className={s.dos}>
          <div className={s.col}>
            <button type="button" onClick={editarVehiculo} className={`${s.caja} ${c.vehiculo}`}>
              <div>
                <span className={s.suave}>Tu vehículo</span>
                <b>{perfil ? perfil.placa || 'Registra tu placa' : '—'}</b>
                <span>{perfil?.color || 'Tocar para editar'}</span>
              </div>
              <img
                src={placa ? '/fotos/camioneta.webp' : '/fotos/domi-moto.webp'}
                alt=""
                style={{ objectPosition: placa ? '50% 60%' : '62% 62%' }}
              />
            </button>
            <div className={s.lista}>
              {fila(
                marca ? <LogoPago marca={marca} /> : <Landmark size={20} aria-hidden="true" />,
                'Dónde te pagamos',
                perfil ? perfil.cuenta || 'Sin registrar' : '—',
                editarCuenta,
              )}
              {placa
                ? null
                : fila(
                    <MapPin size={20} aria-hidden="true" />,
                    'Tu zona',
                    perfil?.zona ?? '—',
                    editarZona,
                  )}
            </div>
            <Escena de={placa ? 'viaje' : 'barrio'} grande />
          </div>
          <div className={s.col}>
            <div className={s.lista}>
              {fila(
                <Bell size={20} aria-hidden="true" />,
                'Avisos en este celular',
                avisos === 'granted' ? 'Activados' : 'Tocar para activar',
                () => void activarAvisos(),
              )}
              {fila(
                <Volume2 size={20} aria-hidden="true" />,
                'Sonidos',
                suena ? 'Encendidos' : 'Apagados',
                () => {
                  activarSonido(!suena);
                  setSuena(!suena);
                  if (!suena) sonar('oferta');
                },
              )}
              <a href={WHATSAPP} target="_blank" rel="noreferrer" className={s.item}>
                <i>
                  <FileText size={20} aria-hidden="true" />
                </i>
                <div>
                  <b>Tus documentos</b>
                  <small>SOAT, licencia y tecnomecánica por WhatsApp</small>
                </div>
                <ChevronRight size={19} aria-hidden="true" />
              </a>
              {fila(
                <LifeBuoy size={20} aria-hidden="true" />,
                'Soporte',
                'Escríbenos y sigue tu caso',
                () => navigate('/soporte'),
              )}
              {fila(
                <CirclePlay size={20} aria-hidden="true" />,
                'Cómo funciona la app',
                'Ver la guía otra vez',
                () => repetirGuia(placa ? 'placa' : 'repartidor'),
              )}
            </div>
            <button
              type="button"
              className={s.boton2}
              onClick={() => {
                logout();
                navigate('/');
              }}
            >
              <LogOut size={19} aria-hidden="true" /> Cerrar sesión
            </button>
          </div>
        </div>
      </div>
    </Marco>
  );
}
