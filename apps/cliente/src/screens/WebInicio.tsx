import { Link } from 'react-router';
import { ArrowRight, Search } from 'lucide-react';
import { BarraFlotante } from '../lib/BarraFlotante';
import { PideAhora } from '../lib/PideAhora';
import { PedidoActivo } from '../lib/pedidoActivo';
import styles from './WebInicio.module.css';

const MAS = [
  { a: '/cali/encomienda', titulo: 'Encomiendas a Cali', texto: 'Cajas por medidas y peso, desde $26.000', foto: '/banners/banner-cali-corredor.jpg' },
  { a: '/logistica', titulo: 'Bodega y logística', texto: 'Guardamos y despachamos, desde $1.000 por unidad', foto: '/banners/banner-bodega-b2b.jpg' },
  { a: '/pedidos', titulo: 'Sigue tu pedido', texto: 'Mapa en vivo, avisos y PIN de entrega', foto: '/banners/banner-domicilios.jpg' },
];

/** Inicio en computador y tablet: lo mismo que en el celular, a lo ancho. */
export function WebInicio() {
  const nombre = (localStorage.getItem('domix_cliente_nombre') ?? '').split(' ')[0];
  return (
    <main className={styles.inicio}>
      <p>{nombre ? `Hola, ${nombre}` : 'Hola'} · Buenaventura y Cali</p>
      <h1>¿Qué llevamos hoy?</h1>
      <Link to="/pedir?buscar=1" className={styles.buscar}>
        <Search size={20} aria-hidden="true" />
        <span>Escribe a dónde vamos</span>
        <ArrowRight size={20} aria-hidden="true" />
      </Link>
      <PedidoActivo />
      <PideAhora ancha />
      <div className={styles.mas}>
        {MAS.map((m) => (
          <Link key={m.a} to={m.a}>
            <img src={m.foto} alt="" />
            <b>{m.titulo}</b>
            <span>{m.texto}</span>
          </Link>
        ))}
      </div>
      <BarraFlotante />
    </main>
  );
}
