import { BUENAVENTURA, COBERTURA_BOUNDS, TILE_URL } from '@domix/api';
import { getSupabaseClient } from '@domix/api/client';
import { conductorResumen } from '@domix/api/rpcs';
import { copFormatter } from '@domix/core/format';
import { MapaDomix, useDomixFeedback } from '@domix/ui';
import { CheckCircle2, ChevronRight, Circle, Power, Zap } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import s from '../lib/app.module.css';
import { useCourierSession } from '../lib/CourierSessionProvider';
import {
  aTuFavor,
  haversineKm,
  km1,
  NOMBRE_SERVICIO,
  rechazadas,
  useEnLinea,
  usePorcentajes,
  usePosicion,
  useTrabajos,
} from '../lib/jobs';
import { Marco, Portada } from '../lib/Marco';
import c from './RepCabina.module.css';

export function RepCabina() {
  const [on, setOn] = useEnLinea();
  const { toast } = useDomixFeedback();
  const { session, bonosNoLeidos, markBonusesRead } = useCourierSession();
  const pos = usePosicion(on);
  const pct = usePorcentajes();
  const { ofertas, activo, error } = useTrabajos(on);
  const [hoy, setHoy] = useState<{ viajes: number; ganado: number } | null>(null);
  const [requisitos, setRequisitos] = useState<{
    placa: boolean;
    cuenta: boolean;
  } | null>(null);

  useEffect(() => {
    let vivo = true;
    const pid = session?.profileId;
    if (!pid) return;
    const sb = getSupabaseClient();
    void Promise.all([
      sb
        .from('vehicles')
        .select('plate')
        .eq('courier_id', pid)
        .eq('is_active', true)
        .maybeSingle(),
      sb.from('courier_profiles').select('payout_account').eq('id', pid).maybeSingle(),
    ]).then(([v, cp]) => {
      if (!vivo) return;
      const plate = (v.data as { plate?: string } | null)?.plate ?? '';
      const payout = (cp.data as { payout_account?: string } | null)?.payout_account ?? '';
      setRequisitos({ placa: Boolean(plate.trim()), cuenta: Boolean(payout.trim()) });
    });
    return () => {
      vivo = false;
    };
  }, [session?.profileId]);

  useEffect(() => {
    let vivo = true;
    void conductorResumen(1).then(({ data }) => {
      const r = data as { ok?: boolean; total?: { viajes?: number; ganado?: number } } | null;
      if (vivo && r?.ok)
        setHoy({ viajes: Number(r.total?.viajes ?? 0), ganado: Number(r.total?.ganado ?? 0) });
    });
    return () => {
      vivo = false;
    };
  }, [activo?.id]);

  const visibles = useMemo(
    () => (ofertas ?? []).filter((o) => !rechazadas().includes(o.id)),
    [ofertas],
  );
  const puntos = useMemo(
    () =>
      visibles
        .filter((o) => o.pickup_lat != null && o.pickup_lon != null)
        .map((o) => ({
          lat: o.pickup_lat!,
          lon: o.pickup_lon!,
          titulo: o.pickup_address,
          color: '#7CC243',
        })),
    [visibles],
  );

  const cambiar = () => {
    setOn(!on);
    toast(
      on
        ? 'Te desconectaste. No verás pedidos nuevos.'
        : 'Estás en línea. Ya ves los pedidos abiertos.',
      on ? 'info' : 'success',
    );
  };

  const resumen = (
    <div className={`${s.caja} ${c.hoy}`}>
      <div>
        <span className={s.suave}>Ganado hoy</span>
        <div className={s.cifra}>{hoy ? copFormatter(hoy.ganado) : '—'}</div>
      </div>
      <Link to="/ganancias" className={s.fila}>
        <span>
          {hoy ? `${hoy.viajes} ${hoy.viajes === 1 ? 'entrega' : 'entregas'}` : 'Tu saldo'}
        </span>
        <ChevronRight size={19} aria-hidden="true" />
      </Link>
    </div>
  );
  const curso = activo ? (
    <Link to="/home/entrega" className={c.curso}>
      <div>
        <small>Servicio en curso</small>
        <b>{activo.status === 'assigned' ? activo.pickup_address : activo.dropoff_address}</b>
      </div>
      <ChevronRight size={24} aria-hidden="true" />
    </Link>
  ) : null;
  const bonos = bonosNoLeidos.map((b) => (
    <div key={b.id} className={`${s.caja} ${s.fila}`}>
      <div>
        <b>Recibiste {copFormatter(Number(b.monto))}</b>
        <p className={s.suave}>{b.motivo}</p>
      </div>
      <button type="button" className={s.enlace} onClick={() => void markBonusesRead()}>
        Entendido
      </button>
    </div>
  ));

  const checklist =
    requisitos && (!requisitos.placa || !requisitos.cuenta) ? (
      <div className={s.caja} style={{ display: 'grid', gap: 10 }}>
        <div className={s.fila}>
          <b>Completa tu perfil para activarte</b>
          <Link to="/cuenta" className={s.enlace}>
            Completar
          </Link>
        </div>
        <div style={{ display: 'grid', gap: 6, fontSize: 13.5 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={16} color="#7CC243" aria-hidden="true" />
            WhatsApp verificado · acceso al panel habilitado
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {requisitos.placa ? (
              <CheckCircle2 size={16} color="#7CC243" aria-hidden="true" />
            ) : (
              <Circle size={16} color="#A3A3A6" aria-hidden="true" />
            )}
            Placa y datos del vehículo
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {requisitos.cuenta ? (
              <CheckCircle2 size={16} color="#7CC243" aria-hidden="true" />
            ) : (
              <Circle size={16} color="#A3A3A6" aria-hidden="true" />
            )}
            Cuenta Nequi, Daviplata o banco para tus pagos
          </span>
        </div>
      </div>
    ) : null;

  if (!on) {
    return (
      <Marco {...(activo ? { aviso: '/home/entrega' } : {})}>
        <div role="main" className={s.hoja}>
          <div className={s.dos}>
            <Portada
              foto="domi-moto"
              foco="55% 30%"
              alto
              titulo={`Hola, ${session?.firstName ?? 'domi'}. ¿Arrancamos?`}
              texto="Conéctate para ver los pedidos de Buenaventura."
            >
              <button
                type="button"
                role="switch"
                aria-checked={false}
                onClick={cambiar}
                className={`${s.boton} ${c.conectar}`}
              >
                <Power size={21} aria-hidden="true" /> Conectarme
              </button>
            </Portada>
            <div className={s.col}>
              {checklist}
              {curso}
              {bonos}
              {resumen}
            </div>
          </div>
        </div>
      </Marco>
    );
  }

  return (
    <Marco {...(activo ? { aviso: '/home/entrega' } : {})}>
      <div role="main" className={s.conmapa}>
        <div className={s.mapa}>
          <MapaDomix
            tileUrl={TILE_URL}
            center={pos ?? BUENAVENTURA}
            zoom={15}
            bounds={COBERTURA_BOUNDS}
            vivo={pos}
            puntos={puntos}
            ariaLabel="Mapa de tu zona con los pedidos abiertos"
          />
          <div className={s.sobre}>
            <button type="button" role="switch" aria-checked onClick={cambiar} className={c.linea}>
              <i aria-hidden="true" /> En línea
              <Power size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className={s.panel}>
          {curso}
          {bonos}
          <div className={s.fila}>
            <h1 className={s.h2}>
              {visibles.length
                ? `${visibles.length} ${visibles.length === 1 ? 'pedido abierto' : 'pedidos abiertos'}`
                : 'Buscando pedidos'}
            </h1>
            {visibles.length ? null : <span className={c.radar} aria-hidden="true" />}
          </div>
          {error ? (
            <p className={s.error}>
              No pudimos consultar los pedidos. Revisa tu conexión o vuelve a entrar.
            </p>
          ) : null}
          {!pos ? (
            <p className={s.suave}>
              Activa la ubicación del celular para ver qué tan cerca te queda cada uno.
            </p>
          ) : null}
          {visibles.map((o) => {
            const km =
              pos && o.pickup_lat != null && o.pickup_lon != null
                ? haversineKm(pos, { lat: o.pickup_lat, lon: o.pickup_lon })
                : null;
            return (
              <Link key={o.id} to={`/home/oferta?id=${o.id}`} className={c.oferta}>
                <div className={s.fila}>
                  <b>{copFormatter(aTuFavor(o, pct))}</b>
                  <span className={s.dato} data-gris={o.turbo ? undefined : true}>
                    {o.turbo ? <Zap size={13} aria-hidden="true" /> : null}
                    {NOMBRE_SERVICIO[o.service_type] ?? o.service_type}
                  </span>
                </div>
                <div className={s.ruta}>
                  <i />
                  <div>
                    <b>{o.pickup_address}</b>
                    <small>{km != null ? `A ${km1(km)} km de ti` : 'Recogida'}</small>
                  </div>
                  <i />
                  <div>
                    <b>{o.dropoff_address}</b>
                    <small>
                      {o.distance_km != null
                        ? `${km1(Number(o.distance_km))} km de recorrido`
                        : 'Entrega'}
                    </small>
                  </div>
                </div>
              </Link>
            );
          })}
          {!visibles.length ? (
            <div className={s.foto}>
              <img src="/fotos/reparto.webp" alt="" style={{ objectPosition: '50% 30%' }} />
              <b>Esta pantalla se actualiza sola</b>
              <p>Te avisamos apenas entre un pedido.</p>
            </div>
          ) : null}
          {resumen}
        </div>
      </div>
    </Marco>
  );
}
