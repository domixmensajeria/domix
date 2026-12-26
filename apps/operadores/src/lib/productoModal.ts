import { empresaProductoGuardar, type ProductoEmpresa } from '@domix/api/empresa';
import { useDomixFeedback } from '@domix/ui';

/** Crear o cambiar un producto, desde el inventario o en medio de un envío. */
export function useProductoModal(listo: () => Promise<void> | void) {
  const { openModal, toast } = useDomixFeedback();
  return (p?: ProductoEmpresa) =>
    openModal({
      title: p ? 'Editar producto' : 'Nuevo producto',
      subtitle: 'Las medidas nos dicen en qué caja cabe.',
      fields: [
        { name: 'nombre', label: 'Nombre', defaultValue: p?.nombre ?? '', required: true },
        { name: 'sku', label: 'Referencia (SKU)', defaultValue: p?.sku ?? '' },
        {
          name: 'largo',
          label: 'Largo en cm',
          type: 'number',
          defaultValue: String(p?.largo ?? 20),
        },
        {
          name: 'ancho',
          label: 'Ancho en cm',
          type: 'number',
          defaultValue: String(p?.ancho ?? 15),
        },
        { name: 'alto', label: 'Alto en cm', type: 'number', defaultValue: String(p?.alto ?? 5) },
        {
          name: 'peso',
          label: 'Peso de una unidad en kg',
          defaultValue: String(p?.peso ?? 0.5),
          required: true,
        },
        {
          name: 'minimo',
          label: 'Avísame cuando queden',
          type: 'number',
          defaultValue: String(p?.minimo ?? 5),
        },
      ],
      confirmLabel: 'Guardar',
      onConfirm: async (v) => {
        const { data, error } = await empresaProductoGuardar({
          ...v,
          peso: (v.peso ?? '').replace(',', '.'),
          ...(p ? { id: String(p.id) } : {}),
        });
        if (error || !data?.ok) throw new Error(data?.error ?? 'No se guardó. Intenta de nuevo.');
        await listo();
        toast('Producto guardado.', 'success');
      },
    });
}
