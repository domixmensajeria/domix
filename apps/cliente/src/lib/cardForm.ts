import { useState, type ChangeEvent } from 'react';

export interface CardFormState {
  n: string;
  nom: string;
  v: string;
  c: string;
  f: boolean;
}

export function useCardFormLogic(): Record<string, any> {
  const [state, setRawState] = useState<CardFormState>({
    n: '4242 4242 4242 4242',
    nom: 'Yuli Riascos',
    v: '08/29',
    c: '',
    f: false,
  });
  const setState = (patch: Partial<CardFormState>) =>
    setRawState((prev) => ({ ...prev, ...patch }));
  const bind =
    (k: keyof CardFormState, clean: (v: string) => string) => (e: ChangeEvent<HTMLInputElement>) =>
      setState({ [k]: clean(e.target.value) });

  const d = state.n.replace(/\D/g, '');
  const red =
    d[0] === '4'
      ? 'Visa'
      : /^(5[1-5]|2[2-7])/.test(d)
        ? 'Mastercard'
        : /^3[47]/.test(d)
          ? 'Amex'
          : 'Tarjeta';

  return {
    n: state.n,
    nom: state.nom,
    v: state.v,
    c: state.c,
    red,
    nT: `${d}••••••••••••••••`
      .slice(0, 16)
      .replace(/(.{4})/g, '$1 ')
      .trim(),
    nomT: (state.nom || 'Tu nombre').toUpperCase(),
    vT: state.v || 'MM/AA',
    cT: state.c || '•••',
    giro: state.f ? 'rotateY(180deg)' : 'rotateY(0deg)',
    setN: bind('n', (x) =>
      x
        .replace(/\D/g, '')
        .slice(0, 16)
        .replace(/(.{4})(?=.)/g, '$1 '),
    ),
    setNom: bind('nom', (x) => x.slice(0, 22)),
    setV: bind('v', (x) => {
      const y = x.replace(/\D/g, '').slice(0, 4);
      return y.length > 2 ? `${y.slice(0, 2)}/${y.slice(2)}` : y;
    }),
    setC: bind('c', (x) => x.replace(/\D/g, '').slice(0, 4)),
    fi: () => setState({ f: true }),
    fo: () => setState({ f: false }),
  };
}
