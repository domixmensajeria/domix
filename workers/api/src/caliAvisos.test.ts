import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { correoViaje, qrPng, type ViajeCali } from './caliAvisos';

const V: ViajeCali = {
  id: 1,
  codigo: 'DX-7192A',
  pin: '4829',
  nombre: 'Laura <b>Riascos</b>',
  telefono: '3000000000',
  correo: 'l@x.co',
  puesto: 2,
  precio: 55000,
  abono: 16500,
  saldo: 38500,
  origen: 'Buenaventura',
  destino: 'Cali',
  hora: '2026-12-26T14:30:00Z',
  placa: 'WMK412',
  conductor: 'Marta',
  punto: 'Muelle El Piñal, Buenaventura',
};

describe('correos del viaje', () => {
  it('el tiquete lleva hora de Colombia, saldo, PIN y QR, y escapa el nombre', () => {
    const { subject, html } = correoViaje(V, 'confirmada');
    expect(subject).toMatch(/9:30/);
    expect(html).toContain('/api/cali/qr/DX-7192A.png');
    expect(html).toContain('$38.500');
    expect(html).toContain('Tu PIN para subir');
    expect(html).not.toContain('<b>Riascos');
  });
  it('al subir y al llegar ya no se repite el PIN', () => {
    for (const e of ['abordado', 'llegada'] as const)
      expect(correoViaje(V, e).html).not.toContain('Tu PIN para subir');
  });
  it('el QR es un PNG cuadrado que se puede abrir', async () => {
    const b = await qrPng('DX-7192A', 4);
    expect([...b.subarray(1, 4)].map((x) => String.fromCharCode(x)).join('')).toBe('PNG');
    const lado = new DataView(b.buffer).getUint32(16);
    const largo = new DataView(b.buffer).getUint32(33);
    expect(inflateSync(b.subarray(41, 41 + largo))).toHaveLength(lado * (lado + 1));
  });
});
