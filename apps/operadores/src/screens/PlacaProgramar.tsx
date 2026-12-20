import { caliProgramarMiSalida } from '@domix/api';
import { caliDemanda } from '@domix/api/rpcs';
import { copFormatter } from '@domix/core/format';
import { liquidacionPuestoCali, PRECIO_PUESTO_REFERENCIA } from '@domix/core/pricing';
import { Carro, useDomixFeedback } from '@domix/ui';
import { Minus, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import s from '../lib/app.module.css';
import { Marco } from '../lib/Marco';
import { cuandoSale, horaLarga } from '../lib/placa';
import c from './PlacaProgramar.module.css';

const NETO_PUESTO = liquidacionPuestoCali(PRECIO_PUESTO_REFERENCIA).conductorNeto;
/** Tope que acepta el servidor por salida. */
const MAX_PUESTOS = 8;
const HORAS = ['05:30', '07:00', '09:00', '11:00', '14:00', '17:00'];
const ESPERAS = [15, 30, 45, 60];

const proximos = () => {
  const b = new Date();
  return Array.from(
    { length: 7 },
    (_, n) => new Date(b.getFullYear(), b.getMonth(), b.getDate() + n),
  );
};
const nombreDia = (d: Date, n: number) => {
  const t =
    n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : d.toLocaleDateString('es-CO', { weekday: 'long' });
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const unir = (d: Date, hora: string) => {
  const [h = 0, m = 0] = hora.split(':').map(Number);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m);
};

export function PlacaProgramar() {
  const { toast } = useDomixFeedback();
  const navigate = useNavigate();
  const [dias] = useState(proximos);
  const [ahora] = useState(() => Date.now());
  const [alCali, setAlCali] = useState(true);
  const [dia, setDia] = useState(1);
  const [hora, setHora] = useState('09:00');
  const [otra, setOtra] = useState(false);
  const [espera, setEspera] = useState(30);
  const [puestos, setPuestos] = useState(4);
  const [publicando, setPublicando] = useState(false);
  const [demanda, setDemanda] = useState<
    Array<{ origen: string; fecha: string; personas: number }>
  >([]);

  useEffect(() => {
    let vivo = true;
    void caliDemanda().then(({ data }) => {
      if (vivo && Array.isArray(data)) setDemanda(data as typeof demanda);
    });
    return () => {
      vivo = false;
    };
  }, []);
  const esperan = (d: Date) =>
    Number(
      demanda.find(
        (x) =>
          x.origen === (alCali ? 'Buenaventura' : 'Cali') &&
          x.fecha === d.toLocaleDateString('sv-SE'),
      )?.personas ?? 0,
    );

  const inicio = unir(dias[dia]!, hora);
  const pasada = Number.isNaN(inicio.getTime()) || inicio.getTime() < ahora;
  const neto = copFormatter(puestos * NETO_PUESTO);

  const publicar = async () => {
    if (pasada || publicando) return;
    setPublicando(true);
    const { data, error } = await caliProgramarMiSalida({
      p_origen: alCali ? 'Buenaventura' : 'Cali',
      p_destino: alCali ? 'Cali' : 'Buenaventura',
      p_hora_inicio: inicio.toISOString(),
      p_hora_fin: new Date(inicio.getTime() + espera * 60000).toISOString(),
      p_puestos: puestos,
    });
    setPublicando(false);
    if (error || !data) {
      toast(error?.message.replace(/^.*?:\s*/, '') || 'No pudimos publicar la salida.', 'warn');
      return;
    }
    toast('Salida publicada. Los pasajeros ya pueden reservar.', 'success');
    navigate('/cali');
  };

  return (
    <Marco>
      <div role="main" className={`${s.hoja} ${c.pagina}`}>
        <div className={s.col}>
          <section className={`${s.foto} ${s.portada} ${c.tope}`}>
            <img src="/fotos/camioneta-via.webp" alt="" style={{ objectPosition: '50% 64%' }} />
            <h1 className={s.titulo}>¿Cuándo sales?</h1>
          </section>

          <div className={s.grupo} role="group" aria-label="Hacia dónde vas">
            {[true, false].map((v) => (
              <button
                key={String(v)}
                type="button"
                aria-pressed={alCali === v}
                onClick={() => setAlCali(v)}
                className={s.opcion}
              >
                {v ? 'A Cali' : 'A Buenaventura'}
              </button>
            ))}
          </div>

          <div>
            <h2 className={c.rotulo}>Día</h2>
            <div className={s.opciones}>
              {dias.map((d, i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={dia === i}
                  onClick={() => setDia(i)}
                  className={s.opcion}
                >
                  {nombreDia(d, i)}
                  <small>{d.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}</small>
                  {esperan(d) ? <em>{esperan(d)} esperan</em> : null}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className={c.rotulo}>Hora</h2>
            <div className={c.horas}>
              {HORAS.map((h) => (
                <button
                  key={h}
                  type="button"
                  disabled={unir(dias[dia]!, h).getTime() < ahora}
                  aria-pressed={!otra && hora === h}
                  onClick={() => {
                    setOtra(false);
                    setHora(h);
                  }}
                  className={s.opcion}
                >
                  {horaLarga(unir(dias[dia]!, h).toISOString())}
                </button>
              ))}
            </div>
            <label className={c.otra} data-on={otra || undefined}>
              Otra hora
              <input
                type="time"
                value={hora}
                onChange={(e) => {
                  if (!e.target.value) return;
                  setOtra(true);
                  setHora(e.target.value);
                }}
              />
            </label>
          </div>

          <div>
            <h2 className={c.rotulo}>¿Cuánto esperas a que se llene?</h2>
            <div className={s.grupo}>
              {ESPERAS.map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={espera === m}
                  onClick={() => setEspera(m)}
                  className={`${s.opcion} ${c.igual}`}
                >
                  {m} min
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className={c.resumen}>
          <div className={s.fila}>
            <h2 className={s.h2}>Puestos para vender</h2>
            <div className={c.contador}>
              <button
                type="button"
                aria-label="Un puesto menos"
                disabled={puestos === 1}
                onClick={() => setPuestos((n) => n - 1)}
                className={s.redondo}
              >
                <Minus size={20} aria-hidden="true" />
              </button>
              <b aria-live="polite">{puestos}</b>
              <button
                type="button"
                aria-label="Un puesto más"
                disabled={puestos === MAX_PUESTOS}
                onClick={() => setPuestos((n) => n + 1)}
                className={s.redondo}
              >
                <Plus size={20} aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className={c.carro}>
            <Carro key={puestos} total={puestos} luces={false} />
          </div>
          <div>
            <span className={s.suave}>Si se llena, te quedan</span>
            <div className={s.cifra}>{neto}</div>
            <p className={s.suave}>
              {copFormatter(NETO_PUESTO)} por puesto, el 90% de{' '}
              {copFormatter(PRECIO_PUESTO_REFERENCIA)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void publicar()}
            disabled={pasada || publicando}
            className={s.boton}
          >
            {publicando ? 'Publicando…' : pasada ? 'Esa hora ya pasó' : 'Publicar salida'}
          </button>
          {pasada ? null : (
            <p className={`${s.suave} ${c.frase}`}>
              {nombreDia(dias[dia]!, dia)} a las {horaLarga(inicio.toISOString())},{' '}
              {cuandoSale(inicio.toISOString()).toLowerCase()}
            </p>
          )}
        </div>
      </div>
    </Marco>
  );
}
