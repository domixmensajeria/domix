'use client';

import { Suspense } from 'react';
import PedidoMapa from '../../components/PedidoMapa';

/* Pedir: el mismo mapa con precios de la portada, a pantalla completa. */
export default function PedirPage() {
  return <Suspense fallback={<div style={{ flex: 1 }} />}><PedidoMapa sinMapa /></Suspense>;
}
