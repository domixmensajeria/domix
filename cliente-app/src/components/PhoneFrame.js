'use client';

/* Contenedor responsivo mobile-first:
   - En celular ocupa el 100% de la pantalla.
   - En tablet y desktop se muestra centrado (sin marco de celular),
     adaptado para navegar y pedir cómodamente desde la web. */
export default function PhoneFrame({ children }) {
  return (
    <div className="dx-device">
      <div className="dx-screen">{children}</div>
    </div>
  );
}
