import { LocateFixed } from 'lucide-react';
import { useRef, useState } from 'react';
import { BuscadorDireccion, type SugerenciaDireccion } from './BuscadorDireccion';
import s from './DireccionMapa.module.css';
import { MapaDomix } from './MapaPerezoso';

export interface Lugar {
  texto: string;
  punto: { lat: number; lon: number } | null;
}
/** Cómo busca direcciones cada app. */
export interface FuenteMapa {
  tileUrl: string;
  centro: { lat: number; lon: number };
  buscar: (q: string, signal: AbortSignal) => Promise<SugerenciaDireccion[]>;
  desdePunto: (lat: number, lon: number) => Promise<SugerenciaDireccion | null>;
}

/**
 * Dirección con su mapa: se escribe, se usa la ubicación o se toca el mapa. Las tres dejan el mismo
 * punto y el texto siempre se puede corregir.
 */
export function DireccionMapa({
  etiqueta,
  lugar,
  onCambiar,
  fuente,
  otros,
  alto = 190,
}: {
  etiqueta: string;
  lugar: Lugar;
  onCambiar: (l: Lugar) => void;
  fuente: FuenteMapa;
  /** Direcciones que ya se agregaron, para verlas en el mismo mapa. */
  otros?: ReadonlyArray<{ lat: number; lon: number }>;
  alto?: number;
}) {
  const [aviso, setAviso] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  const turno = useRef(0);
  const marcar = async (lat: number, lon: number) => {
    const yo = ++turno.current;
    setAviso(null);
    onCambiar({ texto: lugar.texto || 'Punto en el mapa', punto: { lat, lon } });
    const d = await fuente.desdePunto(lat, lon).catch(() => null);
    // Si ya tocó otro punto, esta respuesta llegó tarde.
    if (yo === turno.current && d) onCambiar({ texto: d.label, punto: { lat, lon } });
  };
  const aqui = () => {
    setBuscando(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setBuscando(false);
        void marcar(p.coords.latitude, p.coords.longitude);
      },
      () => {
        setBuscando(false);
        setAviso('Activa el permiso de ubicación o escribe la dirección.');
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  };
  return (
    <div className={s.caja}>
      <div className={s.campo}>
        <BuscadorDireccion
          etiqueta={etiqueta}
          placeholder="Calle, barrio o lugar"
          valor={lugar.texto}
          confirmado={lugar.punto !== null}
          buscar={fuente.buscar}
          onEscribir={(texto) => {
            turno.current++;
            onCambiar({ texto, punto: null });
          }}
          onElegir={(x) => onCambiar({ texto: x.label, punto: { lat: x.lat, lon: x.lon } })}
        />
        <button type="button" aria-label="Usar mi ubicación" disabled={buscando} onClick={aqui}>
          <LocateFixed size={20} aria-hidden="true" />
        </button>
      </div>
      <div className={s.mapa} style={{ height: alto }}>
        <MapaDomix
          tileUrl={fuente.tileUrl}
          center={lugar.punto ?? fuente.centro}
          zoom={lugar.punto ? 16 : 13}
          destino={lugar.punto}
          puntos={(otros ?? []).map((p) => ({ ...p, color: '#F5F5F4' }))}
          onTocar={(p) => void marcar(p.lat, p.lon)}
          ariaLabel={`Mapa para ${etiqueta.toLowerCase()}`}
        />
        {lugar.punto ? null : <span>Toca el mapa para marcar el punto</span>}
      </div>
      {aviso ? (
        <p role="alert" className={s.aviso}>
          {aviso}
        </p>
      ) : null}
    </div>
  );
}
