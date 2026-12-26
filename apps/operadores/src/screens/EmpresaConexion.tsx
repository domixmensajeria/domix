import { empresaLlaveBorrar, empresaLlaveCrear } from '@domix/api/empresa';
import { useDomixFeedback } from '@domix/ui';
import { Copy, KeyRound, LogOut, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import s from '../lib/app.module.css';
import { useCourierSession } from '../lib/CourierSessionProvider';
import { diaCorto, olvidarEmpresa, useEmpresa } from '../lib/empresa';
import { Marco } from '../lib/Marco';
import e from './Empresa.module.css';

const BASE = 'https://api.domixmensajeria.com/empresas/v1';
const EJEMPLOS = [
  {
    n: 'Crear un envío',
    d: 'Cuando tu tienda o tu facturador registra una venta.',
    c: `curl -X POST ${BASE}/envios \\
  -H "Authorization: Bearer TU_LLAVE" \\
  -H "Content-Type: application/json" \\
  -d '{
    "externo": "PEDIDO-1024",
    "destinatario": "Laura Riascos",
    "telefono": "3001234567",
    "direccion": "Calle 6 # 12-40, Bellavista",
    "ciudad": "Buenaventura",
    "empaque": "caja",
    "items": [{ "sku": "CAM-1", "cantidad": 2 }]
  }'`,
  },
  {
    n: 'Adjuntar la factura electrónica',
    d: 'Con el número y el CUFE que entrega la DIAN.',
    c: `curl -X PUT ${BASE}/envios/ENV-XXXXXXX/factura \\
  -H "Authorization: Bearer TU_LLAVE" \\
  -H "Content-Type: application/json" \\
  -d '{ "numero": "FE-1024", "cufe": "…" }'`,
  },
  {
    n: 'Consultar tu inventario',
    d: 'Para mostrar en tu tienda lo que de verdad hay.',
    c: `curl ${BASE}/productos \\
  -H "Authorization: Bearer TU_LLAVE"`,
  },
  {
    n: 'Ver cómo va un envío',
    d: 'Estado, factura y seguimiento.',
    c: `curl ${BASE}/envios/ENV-XXXXXXX \\
  -H "Authorization: Bearer TU_LLAVE"`,
  },
];

/** Llaves para conectar la tienda, el inventario o el software de facturación de la empresa. */
export function EmpresaConexion() {
  const { datos, cargar } = useEmpresa();
  const { logout } = useCourierSession();
  const { openModal, toast } = useDomixFeedback();
  const navigate = useNavigate();
  const [nueva, setNueva] = useState<string | null>(null);
  const [cual, setCual] = useState(0);
  const copiar = (t: string) =>
    void navigator.clipboard.writeText(t).then(() => toast('Copiado.', 'success'));
  const crear = () =>
    openModal({
      title: 'Nueva llave',
      subtitle: 'Una por cada programa, así puedes borrar solo esa.',
      fields: [
        { name: 'nombre', label: '¿Qué vas a conectar?', placeholder: 'Mi tienda', required: true },
      ],
      confirmLabel: 'Crear llave',
      onConfirm: async (v) => {
        const { data } = await empresaLlaveCrear(v.nombre ?? '');
        if (!data?.ok || !data.llave) throw new Error(data?.error ?? 'No se creó.');
        setNueva(data.llave);
        await cargar();
      },
    });
  const borrar = (id: number, nombre: string) =>
    openModal({
      title: `¿Borrar la llave de ${nombre}?`,
      subtitle: 'Ese programa deja de conectarse de inmediato.',
      danger: true,
      confirmLabel: 'Sí, borrar',
      onConfirm: async () => {
        await empresaLlaveBorrar(id);
        await cargar();
      },
    });
  const x = EJEMPLOS[cual]!;
  return (
    <Marco accion={{ texto: 'Nueva llave', onClick: crear, I: KeyRound }}>
      <div role="main" className={s.hoja}>
        <h1 className={s.titulo}>Conecta tu software</h1>
        <div className={s.dos}>
          <div className={s.col}>
            <p className={s.suave}>
              Tu tienda, tu inventario o tu programa de facturación electrónica pueden crear envíos
              en Domix sin que nadie los escriba dos veces.
            </p>
            {nueva ? (
              <div className={e.llave} role="status">
                <b>Cópiala ahora. No la volvemos a mostrar.</b>
                <button type="button" onClick={() => copiar(nueva)}>
                  <code translate="no">{nueva}</code>
                  <Copy size={18} aria-label="Copiar" />
                </button>
              </div>
            ) : null}
            {datos?.llaves.length ? (
              <div className={s.lista}>
                {datos.llaves.map((l) => (
                  <div key={l.id} className={s.item}>
                    <i>
                      <KeyRound size={20} aria-hidden="true" />
                    </i>
                    <div>
                      <b>{l.nombre}</b>
                      <small>
                        Termina en {l.final}
                        {l.usada_at ? `, usada ${diaCorto(l.usada_at)}` : ', sin usar'}
                      </small>
                    </div>
                    <button
                      type="button"
                      className={s.redondo}
                      aria-label={`Borrar la llave de ${l.nombre}`}
                      onClick={() => borrar(l.id, l.nombre)}
                    >
                      <Trash2 size={18} aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
            <button type="button" className={s.boton} onClick={crear}>
              <KeyRound size={19} aria-hidden="true" /> Crear una llave
            </button>
            <section className={s.caja}>
              <h2 className={s.h2}>Facturación electrónica</h2>
              <p className={s.suave} style={{ marginTop: 8 }}>
                Tú sigues facturando ante la DIAN con tu programa de siempre. Aquí el envío guarda
                el número y el CUFE, y con un toque abres la factura en la página de la DIAN.
              </p>
            </section>
            <button
              type="button"
              className={s.boton2}
              onClick={() => {
                olvidarEmpresa();
                logout();
                navigate('/');
              }}
            >
              <LogOut size={19} aria-hidden="true" /> Cerrar sesión
            </button>
          </div>
          <div className={s.col}>
            <section className={e.ejemplo}>
              <div role="group" aria-label="Ejemplos">
                {EJEMPLOS.map((k, i) => (
                  <button
                    key={k.n}
                    type="button"
                    aria-pressed={i === cual}
                    onClick={() => setCual(i)}
                  >
                    {k.n}
                  </button>
                ))}
              </div>
              <p>{x.d}</p>
              <pre translate="no">{x.c}</pre>
              <button type="button" className={s.boton2} onClick={() => copiar(x.c)}>
                <Copy size={18} aria-hidden="true" /> Copiar ejemplo
              </button>
            </section>
          </div>
        </div>
      </div>
    </Marco>
  );
}
