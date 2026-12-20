import { useEffect, useId, useRef, useState } from 'react';

export interface SugerenciaDireccion {
  label: string;
  lat: number;
  lon: number;
}

export interface BuscadorDireccionProps {
  id?: string;
  etiqueta: string;
  placeholder?: string;
  /** Texto actual del campo (controlado desde fuera para poder fijarlo al elegir en el mapa). */
  valor: string;
  /** El usuario escribió: la selección anterior ya no es válida. */
  onEscribir: (texto: string) => void;
  onElegir: (s: SugerenciaDireccion) => void;
  buscar: (q: string, signal: AbortSignal) => Promise<SugerenciaDireccion[]>;
  /** Acciones extra bajo la lista (p. ej. "Usar mi ubicación", "Marcar en el mapa"). */
  acciones?: Array<{ texto: string; onClick: () => void }>;
  confirmado?: boolean;
}

/**
 * Campo con autocompletado: espera 350 ms tras escribir, cancela búsquedas viejas y muestra
 * hasta 6 sugerencias. Navegable con teclado (↑ ↓ Enter Esc) y accesible (combobox/listbox).
 */
export function BuscadorDireccion({
  id,
  etiqueta,
  placeholder,
  valor,
  onEscribir,
  onElegir,
  buscar,
  acciones,
  confirmado,
}: BuscadorDireccionProps) {
  const auto = useId();
  const inputId = id ?? auto;
  const [abierto, setAbierto] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [items, setItems] = useState<SugerenciaDireccion[] | null>(null);
  const [activo, setActivo] = useState(-1);
  const timer = useRef<number | undefined>(undefined);
  const ctrl = useRef<AbortController | null>(null);

  // La búsqueda se programa desde el manejador de escritura (no desde un efecto).
  const programar = (texto: string) => {
    window.clearTimeout(timer.current);
    ctrl.current?.abort();
    if (texto.trim().length < 3) {
      setItems(null);
      setCargando(false);
      return;
    }
    setCargando(true);
    timer.current = window.setTimeout(() => {
      const c = new AbortController();
      ctrl.current = c;
      buscar(texto, c.signal)
        .then((r) => {
          if (c.signal.aborted) return;
          setItems(r);
          setActivo(-1);
        })
        .catch(() => {
          if (!c.signal.aborted) setItems([]);
        })
        .finally(() => {
          if (!c.signal.aborted) setCargando(false);
        });
    }, 350);
  };

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const elegir = (s: SugerenciaDireccion) => {
    setAbierto(false);
    setItems(null);
    onElegir(s);
  };

  return (
    <div style={{ position: 'relative' }}>
      <label
        htmlFor={inputId}
        style={{
          fontSize: 12,
          fontWeight: 500,
          color: 'var(--dx-suave, #616E80)',
          display: 'block',
        }}
      >
        {etiqueta}
        {confirmado ? (
          <span aria-label="ubicación confirmada" style={{ color: '#6E8F52', marginLeft: 6 }}>
            ✓
          </span>
        ) : null}
      </label>
      <input
        id={inputId}
        role="combobox"
        aria-expanded={abierto && (items?.length ?? 0) > 0}
        aria-controls={`${inputId}-lista`}
        aria-autocomplete="list"
        autoComplete="off"
        value={valor}
        placeholder={placeholder}
        onFocus={() => setAbierto(true)}
        onBlur={() => window.setTimeout(() => setAbierto(false), 160)}
        onChange={(e) => {
          setAbierto(true);
          onEscribir(e.target.value);
          programar(e.target.value);
        }}
        onKeyDown={(e) => {
          const n = items?.length ?? 0;
          if (e.key === 'ArrowDown' && n) {
            e.preventDefault();
            setActivo((a) => (a + 1) % n);
          } else if (e.key === 'ArrowUp' && n) {
            e.preventDefault();
            setActivo((a) => (a <= 0 ? n - 1 : a - 1));
          } else if (e.key === 'Enter' && items && activo >= 0 && items[activo]) {
            e.preventDefault();
            elegir(items[activo]);
          } else if (e.key === 'Escape') setAbierto(false);
        }}
        style={{
          border: 0,
          background: 'transparent',
          width: '100%',
          padding: 0,
          font: 'inherit',
          fontSize: 16,
          fontWeight: 600,
          marginTop: 2,
          color: 'inherit',
          outline: 'none',
          textOverflow: 'ellipsis',
        }}
      />
      {abierto && (cargando || items || acciones?.length) ? (
        <ul
          id={`${inputId}-lista`}
          role="listbox"
          style={{
            position: 'absolute',
            left: -8,
            right: -8,
            top: '100%',
            zIndex: 50,
            margin: '6px 0 0',
            padding: 6,
            listStyle: 'none',
            background: 'var(--dx-sup, #fff)',
            borderRadius: 16,
            boxShadow: '0 14px 34px -10px rgba(14,34,56,.35), 0 0 0 1px rgba(14,34,56,.06)',
            maxHeight: 260,
            overflowY: 'auto',
          }}
        >
          {cargando && !items ? (
            <li style={{ padding: '10px 12px', fontSize: 13, color: 'var(--dx-suave, #616E80)' }}>
              Buscando…
            </li>
          ) : null}
          {items?.length === 0 ? (
            <li style={{ padding: '10px 12px', fontSize: 13, color: 'var(--dx-suave, #616E80)' }}>
              No encontramos esa dirección. Prueba con el barrio o márcala en el mapa.
            </li>
          ) : null}
          {items?.map((s, i) => (
            <li
              key={`${s.lat},${s.lon},${i}`}
              role="option"
              aria-selected={i === activo}
              onMouseDown={(e) => {
                e.preventDefault();
                elegir(s);
              }}
              style={{
                padding: '10px 12px',
                borderRadius: 12,
                fontSize: 14,
                cursor: 'pointer',
                background: i === activo ? 'var(--dx-sup2, #F2EEE6)' : 'transparent',
                color: 'var(--dx-tinta, #0E2238)',
              }}
            >
              {s.label}
            </li>
          ))}
          {acciones?.map((a) => (
            <li key={a.texto} role="presentation">
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setAbierto(false);
                  a.onClick();
                }}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  border: 0,
                  background: 'transparent',
                  padding: '10px 12px',
                  borderRadius: 12,
                  font: 'inherit',
                  fontSize: 14,
                  fontWeight: 600,
                  color: 'var(--dx-acento, #436527)',
                  cursor: 'pointer',
                }}
              >
                {a.texto}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
