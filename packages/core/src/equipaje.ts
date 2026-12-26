/** Artículos que un pasajero puede declarar en un viaje a Cali. */
export const EQUIPAJE_CALI = [
  { id: 'mochila', icono: '🎒', nombre: 'Mochila', nota: 'Portátil, ropa' },
  { id: 'mano', icono: '💼', nombre: 'Maleta de mano', nota: 'La del avión' },
  { id: 'maleta', icono: '🧳', nombre: 'Maleta grande', nota: 'Para varios días' },
  { id: 'caja', icono: '📦', nombre: 'Caja', nota: 'Mercado, regalos' },
  { id: 'mascota', icono: '🐾', nombre: 'Mascota', nota: 'En guacal' },
] as const;

export type Equipaje = Partial<Record<(typeof EQUIPAJE_CALI)[number]['id'], number>>;

/** Resumen que entiende la reserva: ninguno, pequeno o grande. */
export function tallaEquipaje(e: Equipaje): 'ninguno' | 'pequeno' | 'grande' {
  if (e.maleta || e.caja) return 'grande';
  return Object.values(e).some(Boolean) ? 'pequeno' : 'ninguno';
}

export function textoEquipaje(e: Equipaje | null | undefined): string[] {
  return EQUIPAJE_CALI.filter((a) => e?.[a.id]).map((a) => `${a.icono} ${e![a.id]} ${a.nombre}`);
}
