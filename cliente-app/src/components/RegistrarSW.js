'use client';

import { useEffect } from 'react';

/* Registra el service worker. Solo en producción: en desarrollo estorba,
   porque sirve versiones viejas mientras uno edita. */
export default function RegistrarSW() {
  /* El navegador avisa "se puede instalar" una sola vez y a veces antes de que la pantalla
     esté lista: se guarda el aviso para que el botón Instalar lo use con un toque. */
  useEffect(() => {
    const antes = (e) => { e.preventDefault(); window.__dxInstall = e; window.dispatchEvent(new Event('dx-install-listo')); };
    const instalada = () => { window.__dxInstall = null; try { localStorage.setItem('domix_instalar_hecho', '1'); } catch { /* ignorar */ } window.dispatchEvent(new Event('dx-instalada')); };
    window.addEventListener('beforeinstallprompt', antes);
    window.addEventListener('appinstalled', instalada);
    return () => { window.removeEventListener('beforeinstallprompt', antes); window.removeEventListener('appinstalled', instalada); };
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Sin service worker la app funciona igual, solo sin modo sin conexión.
    });
  }, []);
  return null;
}
