import {
  caliConfig,
  caliDemanda,
  caliPonermeDisponible,
  caliSalidasPublicas,
} from '@domix/api/rpcs';
import { escucharVivo } from '@domix/api/vivo';
import { bloquesDelDia, diasDeVenta, TABLERO_BASE, type TableroCali } from '@domix/core';
import { copFormatter } from '@domix/core/format';
import { liquidacionPuestoCali } from '@domix/core/pricing';
import { sonar, useDomixFeedback } from '@domix/ui';
import { ArrowLeftRight, Minus, Plus, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { alta, Escena } from '../lib/Escena';
import s from '../lib/app.module.css';
import { Marco } from '../lib/Marco';
import { horaLarga } from '../lib/placa';
import c from './PlacaProgramar.module.css';

/** Tablero de turnos: un carro cada 35 minutos. Se toma el siguiente en un toque o se elige otro. */
export function PlacaProgramar() {
  const { toast } = useDomixFeedback();
  const navigate = useNavigate();
  const [ahora, setAhora] = useState(() => Date.now());
  const [origen, setOrigen] = useState(
    () => localStorage.getItem('domix_placa_origen') ?? 'Buenaventura',
  );
  const destino = origen === 'Cali' ? 'Buenaventura' : 'Cali';
  const [diaElegido, setDia] = useState<string | null>(null);
  const [hora, setHora] = useState<number | null>(null);
  const [puestos, setPuestos] = useState(4);
  const [enviando, setEnviando] = useState(false);
  const [tablero, setTablero] = useState<TableroCali>(TABLERO_BASE);
  const [tomados, setTomados] = useState<Record<number, string>>({});
  const [demanda, setDemanda] = useState<
    Array<{ origen: string; fecha: string; hora?: string | null; personas: number }>
  >([]);

  useEffect(() => {
    let vivo = true;
    void caliConfig().then(({ data }) => {
      const t = data as TableroCali | null;
      if (vivo && t?.tramos?.length) setTablero(t);
    });
    return () => {
      vivo = false;
    };
  }, []);
  useEffect(() => {
    let vivo = true;
    const cargar = () => {
      void caliDemanda().then(({ data }) => {
        if (vivo && Array.isArray(data)) setDemanda(data as typeof demanda);
      });
      void caliSalidasPublicas(origen).then(({ data }) => {
        if (!vivo) return;
        setAhora(Date.now());
        const lista = (Array.isArray(data) ? data : []) as Array<{
          hora: string;
          conductor: string | null;
        }>;
        setTomados(
          Object.fromEntries(
            lista.map((x) => [new Date(x.hora).getTime(), x.conductor ?? 'Ocupado']),
          ),
        );
      });
    };
    cargar();
    const t = window.setInterval(cargar, 10000);
    const callar = escucharVivo(['conductores:cali'], cargar);
    return () => {
      callar();
      vivo = false;
      window.clearInterval(t);
    };
  }, [origen]);

  // Se trabaja en el día: solo hoy y mañana.
  const dias = diasDeVenta(ahora);
  const quedan = (d: string) => bloquesDelDia(tablero, d).filter((h) => h > ahora);
  const dia = diaElegido ?? (quedan(dias[0]).length ? dias[0] : dias[1]);
  const bloques = quedan(dia);
  const siguiente = dias.flatMap(quedan).find((h) => !tomados[h] && h > ahora + 10 * 60000) ?? null;
  const esperan = (h: number) =>
    demanda.reduce(
      (t, x) =>
        x.origen === origen && x.hora && new Date(x.hora).getTime() === h
          ? t + Number(x.personas)
          : t,
      0,
    );
  const esperanDia = (d: string) =>
    demanda.reduce(
      (t, x) => (x.origen === origen && x.fecha === d ? t + Number(x.personas) : t),
      0,
    );
  const elegida = hora && hora > ahora ? hora : null;
  const gana = (n: number) =>
    tablero.tramos
      .reduce((t, x) => [Math.min(t[0]!, x.precio), Math.max(t[1]!, x.precio)], [Infinity, 0])
      .map((p) => copFormatter(n * liquidacionPuestoCali(p).conductorNeto));
  const [desde, hasta] = gana(puestos);

  const tomar = async () => {
    if (enviando) return;
    setEnviando(true);
    const { data, error } = await caliPonermeDisponible(
      origen,
      elegida ? new Date(elegida).toISOString() : null,
      puestos,
    );
    setEnviando(false);
    if (error || !data?.hora) {
      toast(
        (/could not find/i.test(error?.message ?? '') ? '' : error?.message) ||
          'No pudimos darte el turno. Intenta en unos minutos.',
        'warn',
      );
      return;
    }
    localStorage.setItem('domix_placa_origen', origen);
    sonar('listo');
    toast(`Turno de las ${horaLarga(data.hora)}. Ya te ven los pasajeros.`, 'success');
    navigate('/cali');
  };

  return (
    <Marco
      accion={{
        texto: enviando
          ? 'Un momento…'
          : elegida
            ? `Salir a las ${horaLarga(new Date(elegida).toISOString()).replace(/\s.*/, '')}`
            : 'Tomar el próximo',
        onClick: () => void tomar(),
        disabled: enviando,
        I: Zap,
      }}
    >
      <div role="main" className={`${s.hoja} ${c.pagina}`}>
        <header className={c.tope}>
          <h1 className={s.titulo}>
            {origen}
            <br />a {destino}
          </h1>
          <button
            type="button"
            className={s.redondo}
            aria-label={`Salir desde ${destino}`}
            onClick={() => {
              sonar('toque');
              setOrigen(destino);
              setHora(null);
            }}
          >
            <ArrowLeftRight size={20} aria-hidden="true" />
          </button>
        </header>

        <section className={c.proximo}>
          <img
            src="/fotos/camioneta-via.webp"
            srcSet={alta('camioneta-via')}
            sizes="(min-width: 960px) 60vw, 100vw"
            alt=""
          />
          <div>
            <span>Próximo turno libre</span>
            <b>{siguiente ? horaLarga(new Date(siguiente).toISOString()) : 'Sin turnos'}</b>
            <p>
              Lleno te deja entre {desde} y {hasta}
            </p>
          </div>
          <div className={c.contador}>
            <button
              type="button"
              aria-label="Un puesto menos"
              disabled={puestos === 1}
              onClick={() => setPuestos((n) => n - 1)}
            >
              <Minus size={17} aria-hidden="true" />
            </button>
            <em aria-live="polite">
              {puestos} <small>puestos</small>
            </em>
            <button
              type="button"
              aria-label="Un puesto más"
              disabled={puestos === 8}
              onClick={() => setPuestos((n) => n + 1)}
            >
              <Plus size={17} aria-hidden="true" />
            </button>
          </div>
        </section>

        <div className={c.dias} role="group" aria-label="Día">
          {dias.map((k, n) => {
            const e = esperanDia(k);
            return (
              <button
                key={k}
                type="button"
                aria-pressed={dia === k}
                onClick={() => {
                  setDia(k);
                  setHora(null);
                }}
              >
                {n ? 'Mañana' : 'Hoy'}
                {e ? <i aria-label={`${e} personas esperan carro`}>{e}</i> : null}
              </button>
            );
          })}
        </div>

        <div className={c.turnos}>
          {bloques.map((h) => {
            const quien = tomados[h];
            const [t, ...resto] = horaLarga(new Date(h).toISOString()).split(/\s/);
            const m = resto.join(' ');
            const gente = quien ? 0 : esperan(h);
            return (
              <button
                key={h}
                type="button"
                disabled={Boolean(quien)}
                aria-pressed={elegida === h}
                data-gente={gente || undefined}
                onClick={() => {
                  sonar('toque');
                  setHora(elegida === h ? null : h);
                }}
              >
                <b>{t}</b>
                <small>
                  {quien ??
                    (gente
                      ? `${gente} ${gente === 1 ? 'espera' : 'esperan'}`
                      : h === siguiente
                        ? 'Próximo'
                        : m)}
                </small>
              </button>
            );
          })}
          {!bloques.length ? <p className={s.suave}>Por hoy no quedan turnos.</p> : null}
        </div>
        <Escena de="pasajeros" />
      </div>
    </Marco>
  );
}
