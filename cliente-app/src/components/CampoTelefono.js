'use client';

import { useMemo } from 'react';
import { Icon } from './ui';

/* Campo de celular con indicativo de país. Arranca en Colombia 🇨🇴 +57 y se puede cambiar.
   El valor que entrega es el número completo: "+57 3157924906". Si viene sin "+", se asume Colombia
   (así los celulares guardados antes de este selector siguen funcionando). */

export const PAISES = [
  { c: 'CO', n: 'Colombia', d: '57', f: '🇨🇴' },
  { c: 'US', n: 'Estados Unidos / Canadá', d: '1', f: '🇺🇸' },
  { c: 'VE', n: 'Venezuela', d: '58', f: '🇻🇪' },
  { c: 'EC', n: 'Ecuador', d: '593', f: '🇪🇨' },
  { c: 'PE', n: 'Perú', d: '51', f: '🇵🇪' },
  { c: 'PA', n: 'Panamá', d: '507', f: '🇵🇦' },
  { c: 'MX', n: 'México', d: '52', f: '🇲🇽' },
  { c: 'BR', n: 'Brasil', d: '55', f: '🇧🇷' },
  { c: 'CL', n: 'Chile', d: '56', f: '🇨🇱' },
  { c: 'AR', n: 'Argentina', d: '54', f: '🇦🇷' },
  { c: 'ES', n: 'España', d: '34', f: '🇪🇸' },
];

const POR_PREFIJO = [...PAISES].sort((a, b) => b.d.length - a.d.length);

/** Separa "+57 315 792 4906" en { pais, nacional }. Sin "+" se asume Colombia. */
export function partirTelefono(valor) {
  const crudo = String(valor || '').trim();
  const digitos = crudo.replace(/\D/g, '');
  if (crudo.startsWith('+')) {
    const p = POR_PREFIJO.find((x) => digitos.startsWith(x.d));
    if (p) return { pais: p, nacional: digitos.slice(p.d.length) };
  }
  const co = PAISES[0];
  // "573157924906" (12 dígitos) también es Colombia
  const nacional = digitos.length > 10 && digitos.startsWith('57') ? digitos.slice(2) : digitos;
  return { pais: co, nacional: nacional.slice(0, 10) };
}

const formatearNacional = (pais, n) =>
  pais.c === 'CO' ? [n.slice(0, 3), n.slice(3, 6), n.slice(6, 10)].filter(Boolean).join(' ') : n;

export const armarTelefono = (pais, nacional) => (nacional ? `+${pais.d} ${nacional}` : '');

/** Colombia: 10 dígitos y empieza por 3. Otros países: al menos 6 dígitos. */
export function telefonoValido(valor) {
  const { pais, nacional } = partirTelefono(valor);
  return pais.c === 'CO' ? nacional.length === 10 && nacional.startsWith('3') : nacional.length >= 6;
}

/** Texto cómodo para mostrar: "🇨🇴 +57 315 792 4906". */
export function mostrarTelefono(valor) {
  const { pais, nacional } = partirTelefono(valor);
  return nacional ? `${pais.f} +${pais.d} ${formatearNacional(pais, nacional)}` : '';
}

/**
 * estilo "claro": cajas grises redondeadas (pantallas blancas de Cali).
 * estilo "tema": igual que los demás campos de la app (con etiqueta arriba).
 */
export default function CampoTelefono({ value, onChange, estilo = 'tema', label, required, placeholder, autoFocus }) {
  const { pais, nacional } = useMemo(() => partirTelefono(value), [value]);
  const claro = estilo === 'claro';

  const cambiarPais = (e) => {
    const nuevo = PAISES.find((p) => p.c === e.target.value) || PAISES[0];
    onChange(armarTelefono(nuevo, nacional.slice(0, nuevo.c === 'CO' ? 10 : 14)));
  };
  const cambiarNumero = (e) => {
    const solo = e.target.value.replace(/\D/g, '').slice(0, pais.c === 'CO' ? 10 : 14);
    onChange(armarTelefono(pais, solo));
  };

  const caja = claro
    ? { height: 50, borderRadius: 14, background: '#f5f5f5', color: '#111' }
    : { height: 54, borderRadius: 13, background: 'var(--sf)', color: 'var(--tx)' };

  return (
    <label style={{ display: 'block' }}>
      {label && <span style={{ display: 'block', font: '700 12px Manrope,sans-serif', color: claro ? '#666' : 'var(--mu)', marginBottom: 7 }}>{label}</span>}
      <span style={{ display: 'flex', alignItems: 'stretch', gap: 8 }}>
        {/* Selector de país: la píldora se ve, el select nativo va encima (abre el selector del celular) */}
        <span style={{ position: 'relative', flex: 'none', display: 'flex', alignItems: 'center', gap: 6, padding: '0 11px', ...caja }}>
          <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>{pais.f}</span>
          <span style={{ font: '700 14px Manrope,sans-serif' }}>+{pais.d}</span>
          <Icon name="expand_more" size={16} color={claro ? '#888' : 'var(--mu)'} />
          <select
            aria-label="País del celular"
            value={pais.c}
            onChange={cambiarPais}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }}
          >
            {PAISES.map((p) => <option key={p.c} value={p.c}>{p.f} {p.n} (+{p.d})</option>)}
          </select>
        </span>
        <input
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          required={required}
          autoFocus={autoFocus}
          value={formatearNacional(pais, nacional)}
          onChange={cambiarNumero}
          placeholder={placeholder || (pais.c === 'CO' ? '315 792 4906' : 'Número')}
          style={{ flex: 1, minWidth: 0, padding: '0 16px', font: '600 15px Manrope,sans-serif', ...caja }}
        />
      </span>
    </label>
  );
}
