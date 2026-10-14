/* ============================================================
   Lugares y Barrios de Buenaventura (Distrito Especial)
   ------------------------------------------------------------
   Cobertura verificada en Isla Cascajal, Continente y puntos
   estratégicos de comercio y transporte del puerto.
   ============================================================ */

export const LUGARES_BUENAVENTURA = [
  // --- Barrios y sectores neurálgicos ---
  { nombre: 'Centro', tipo: 'barrio', lat: 3.88840, lon: -77.07712 },
  { nombre: 'Pueblo Nuevo', tipo: 'barrio', lat: 3.88339, lon: -77.07487 },
  { nombre: 'Bellavista', tipo: 'barrio', lat: 3.88097, lon: -77.02290 },
  { nombre: 'La Independencia', tipo: 'barrio', lat: 3.87543, lon: -77.00015 },
  { nombre: 'Juan XXIII', tipo: 'barrio', lat: 3.87746, lon: -77.03149 },
  { nombre: 'El Piñal', tipo: 'barrio', lat: 3.88305, lon: -77.05573 },
  { nombre: 'La Playita', tipo: 'barrio', lat: 3.87760, lon: -77.06668 },
  { nombre: 'Isla Cascajal', tipo: 'sector', lat: 3.88338, lon: -77.06607 },
  { nombre: 'El Pailón', tipo: 'sector', lat: 3.86540, lon: -76.99613 },
  { nombre: 'Gamboa', tipo: 'barrio', lat: 3.88600, lon: -77.05000 },
  { nombre: 'El Cristal', tipo: 'barrio', lat: 3.87200, lon: -76.99200 },
  { nombre: 'San Buenaventura (R-9)', tipo: 'barrio', lat: 3.87050, lon: -77.01800 },
  { nombre: 'Matías Mulumba', tipo: 'barrio', lat: 3.86900, lon: -76.98500 },
  { nombre: 'Punta del Este', tipo: 'barrio', lat: 3.88120, lon: -77.06200 },
  { nombre: 'Viento Libre', tipo: 'barrio', lat: 3.88510, lon: -77.07150 },

  // --- Puntos de referencia y comercio ---
  { nombre: 'Muelle Turístico', tipo: 'referencia', lat: 3.88889, lon: -77.08091 },
  { nombre: 'Terminal Marítimo (SPRBUN)', tipo: 'referencia', lat: 3.88918, lon: -77.07998 },
  { nombre: 'Terminal de Transportes de Buenaventura', tipo: 'referencia', lat: 3.89015, lon: -77.07366 },
  { nombre: 'Malecón Bahía de la Cruz', tipo: 'referencia', lat: 3.88950, lon: -77.07800 },
  { nombre: 'Éxito Brisas del Pacífico', tipo: 'comercio', lat: 3.88100, lon: -77.02500 },
  { nombre: 'Hospital Distrital Luis Ablanque de la Plata', tipo: 'salud', lat: 3.87800, lon: -77.01900 },
  { nombre: 'Clínica Santa Sofía del Pacífico', tipo: 'salud', lat: 3.88250, lon: -77.04200 },
  { nombre: 'Puente El Piñal (Paso Isla - Continente)', tipo: 'referencia', lat: 3.88280, lon: -77.05650 },
  { nombre: 'Universidad del Pacífico (Campus)', tipo: 'educacion', lat: 3.84757, lon: -76.99723 },
  { nombre: 'SENA Buenaventura', tipo: 'educacion', lat: 3.88400, lon: -77.04800 },
  { nombre: 'Alcaldía Distrital (Edificio CAD)', tipo: 'gobierno', lat: 3.88850, lon: -77.07650 },
];

/* Barrios populares adicionales que se pueden buscar por nombre y marcar en mapa */
export const BARRIOS_SIN_MAPEAR = [
  'El Jorge',
  'Cristo Rey',
  'Nayita',
  'Santa Cruz',
  'Los Álamos',
  'El Triunfo',
  'Los Pinos',
  'Lleras',
  'Montechino',
  'San Antonio',
  'La Fortaleza',
  'Seis de Enero',
];

function normalizar(texto) {
  return (texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')   // quita tildes
    .trim();
}

export function buscarLugaresLocales(consulta) {
  const q = normalizar(consulta);
  if (q.length < 2) return [];

  const conCoordenadas = LUGARES_BUENAVENTURA
    .filter((l) => normalizar(l.nombre).includes(q))
    .map((l) => ({
      label: `${l.nombre}, Buenaventura`,
      lat: l.lat,
      lon: l.lon,
      local: true,
      tipo: l.tipo,
    }));

  const sinCoordenadas = BARRIOS_SIN_MAPEAR
    .filter((b) => normalizar(b).includes(q))
    .map((b) => ({
      label: `${b}, Buenaventura`,
      lat: null,
      lon: null,
      local: true,
      requierePin: true,
      tipo: 'barrio',
    }));

  return [...conCoordenadas, ...sinCoordenadas];
}
