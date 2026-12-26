/**
 * Onda de Material al tocar: nace donde está el dedo y se abre dentro del botón o la tarjeta.
 * Un solo oyente para toda la página; la pinta `dx-onda` en Material.module.css.
 */
export function iniciarOndas() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  addEventListener(
    'pointerdown',
    (e) => {
      const caja = (e.target as Element | null)?.closest?.<HTMLElement>('[data-onda]');
      if (!caja || e.button) return;
      const r = caja.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const radio = Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y));
      const marco = document.createElement('dx-onda');
      const onda = document.createElement('i');
      onda.style.cssText = `left:${x - radio}px;top:${y - radio}px;width:${radio * 2}px;height:${radio * 2}px`;
      marco.append(onda);
      caja.append(marco);
      const fin = () => marco.remove();
      onda.addEventListener('animationend', fin, { once: true });
      setTimeout(fin, 900);
    },
    { passive: true },
  );
}
