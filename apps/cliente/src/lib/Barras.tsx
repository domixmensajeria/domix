import JsBarcode from 'jsbarcode';
import { useEffect, useRef } from 'react';

/** Código de barras de un ticket u orden. */
export function Barras({ codigo }: { codigo: string }) {
  const ref = useRef<SVGSVGElement | null>(null);
  useEffect(() => {
    if (ref.current && codigo) {
      JsBarcode(ref.current, codigo, {
        format: 'CODE128',
        displayValue: false,
        margin: 0,
        height: 54,
        width: 2,
        background: 'transparent',
        lineColor: '#111112',
      });
    }
  }, [codigo]);
  return <svg ref={ref} preserveAspectRatio="none" aria-hidden="true" />;
}
