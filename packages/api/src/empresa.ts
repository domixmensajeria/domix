import { callRpc } from './client';

export interface ProductoEmpresa {
  id: number;
  sku: string;
  nombre: string;
  largo: number;
  ancho: number;
  alto: number;
  peso: number;
  stock: number;
  minimo: number;
}
export interface ItemEmpresa {
  id: number;
  sku: string;
  nombre: string;
  cantidad: number;
}
export interface CajaIngreso {
  n: number;
  largo: number;
  ancho: number;
  alto: number;
  peso: number;
  items: ItemEmpresa[];
}
export interface IngresoEmpresa {
  codigo: string;
  estado: 'por_llegar' | 'recibido' | 'cancelado';
  bodega: string;
  modo: 'llevo' | 'recogen';
  direccion: string | null;
  fecha: string;
  cajas: CajaIngreso[];
  recibido: Record<string, number> | null;
  nota: string | null;
  creado_at: string;
  empresa?: string;
}
export type EstadoDespacho = 'nuevo' | 'empacado' | 'en_camino' | 'entregado' | 'cancelado';
export interface DespachoEmpresa {
  codigo: string;
  estado: EstadoDespacho;
  origen: 'panel' | 'api';
  externo: string | null;
  destinatario: string;
  telefono: string;
  direccion: string;
  ciudad: string;
  empaque: 'sobre' | 'bolsa' | 'caja' | 'fragil';
  items: ItemEmpresa[];
  nota: string | null;
  tarifa: number;
  factura: { numero: string | null; cufe: string | null } | null;
  seguimiento: string | null;
  creado_at: string;
  empresa?: string;
}
export interface InicioEmpresa {
  ok: boolean;
  error?: string;
  empresa: {
    id: string;
    nombre: string;
    nit: string | null;
    contacto: string;
    telefono: string;
    correo: string | null;
    direccion: string;
    ciudad: string;
    nicho: string | null;
    tarifa: number;
  };
  productos: ProductoEmpresa[];
  ingresos: IngresoEmpresa[];
  despachos: DespachoEmpresa[];
  llaves: Array<{
    id: number;
    nombre: string;
    final: string;
    creada_at: string;
    usada_at: string | null;
  }>;
}
type Resp = { ok: boolean; error?: string; codigo?: string; llave?: string; id?: number };

export const empresaRegistrar = (p: Record<string, unknown>) =>
  callRpc<Resp>('empresa_registrar', { p });
export const empresaInicio = () => callRpc<InicioEmpresa>('empresa_inicio');
export const empresaProductoGuardar = (p: Record<string, unknown>) =>
  callRpc<Resp>('empresa_producto_guardar', { p });
export const empresaProductoArchivar = (p_id: number) =>
  callRpc<Resp>('empresa_producto_archivar', { p_id });
export const empresaIngresoCrear = (p: Record<string, unknown>) =>
  callRpc<Resp>('empresa_ingreso_crear', { p });
export const empresaIngresoCancelar = (p_codigo: string) =>
  callRpc<Resp>('empresa_ingreso_cancelar', { p_codigo });
export const empresaDespachoCrear = (p: Record<string, unknown>) =>
  callRpc<Resp>('empresa_despacho_crear', { p });
export const empresaDespachoCancelar = (p_codigo: string) =>
  callRpc<Resp>('empresa_despacho_cancelar', { p_codigo });
export const empresaLlaveCrear = (p_nombre: string) =>
  callRpc<Resp>('empresa_llave_crear', { p_nombre });
export const empresaLlaveBorrar = (p_id: number) => callRpc<Resp>('empresa_llave_borrar', { p_id });

// ── Equipo Domix ──
export interface EmpresaPanel {
  id: string;
  nombre: string;
  nit: string | null;
  contacto: string;
  telefono: string;
  ciudad: string;
  nicho: string | null;
  tarifa: number;
  activa: boolean;
  unidades: number;
  envios_mes: number;
}
export const empresasPanel = () =>
  callRpc<{ empresas: EmpresaPanel[]; ingresos: IngresoEmpresa[]; despachos: DespachoEmpresa[] }>(
    'empresas_panel',
  );
export const empresaIngresoRecibir = (
  p_codigo: string,
  p_recibido: Record<string, number>,
  p_nota?: string,
) =>
  callRpc<Resp>('empresa_ingreso_recibir', {
    p_codigo,
    p_recibido,
    p_nota: p_nota || null,
  });
export const empresaDespachoMover = (p_codigo: string, p_estado: string, p_seguimiento?: string) =>
  callRpc<Resp>('empresa_despacho_mover', {
    p_codigo,
    p_estado,
    p_seguimiento: p_seguimiento || null,
  });
