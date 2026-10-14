/* ============================================================
   Lugares, Barrios y Tarifas de Buenaventura (Distrito Especial)
   ------------------------------------------------------------
   Basado en el Decreto Oficial No. 0048 de 2026 (09 FEB 2026)
   Secretaría de Tránsito y Transporte Distrital de Buenaventura.
   ============================================================ */

export const RECARGOS_DECRETO_2026 = {
  nocturno: 1000,        // 7:00 pm a 5:00 am
  dominicalFestivo: 200, // 6:00 am a 6:00 pm
  desvioRuta: 1800,
  carreraMinimaColectivo: 2800,
  servicioPorHoraTaxi: 23900,
};

export const ZONAS_DECRETO_2026 = [
  {
    zona: 1,
    tarifaTaxi: 7300,
    nombre: 'Zona 1 · Centro & Isla',
    barrios: ['Centro', 'Hotel Estación', 'Sociedad Portuaria (SPRBUN)', 'Pueblo Nuevo', 'Pascual de Andagoya', 'Los Alemanes', 'El Jorge'],
  },
  {
    zona: 2,
    tarifaTaxi: 8000,
    nombre: 'Zona 2 · Portuaria & El Piñal',
    barrios: ['El Lleras', 'Muelle 13', 'Antiguo ISS', 'Palo Seco', 'Avenida Portuaria', 'El Piñal', 'Puente El Piñal'],
  },
  {
    zona: 3,
    tarifaTaxi: 11000,
    nombre: 'Zona 3 · Kennedy & Juan XXIII',
    barrios: ['Paleras', 'Servibuque', 'Santa Cruz', 'Inmaculada', 'Kennedy', 'Santa Fe', 'San Francisco', 'San Luis', 'Juan XXIII'],
  },
  {
    zona: 4,
    tarifaTaxi: 11800,
    nombre: 'Zona 4 · Rockefeller & El Jardín',
    barrios: ['Rockefeller', 'El Jardín', 'El Modelo', 'María Eugenia'],
  },
  {
    zona: 5,
    tarifaTaxi: 12900,
    nombre: 'Zona 5 · Bellavista & Univalle',
    barrios: ['Bellavista', 'El Cristal', 'Galeón', 'Miraflores', 'Oriente', 'Transformación', 'Universidad del Valle (Univalle)'],
  },
  {
    zona: 6,
    tarifaTaxi: 14000,
    nombre: 'Zona 6 · Independencia & Colpuertos',
    barrios: ['Olímpico', 'El Bosque', 'Aduanal', 'Ciudadela Colpuertos', 'Manglares', 'Gran Colombia', 'Cristóbal Colón', 'Cascajal', 'El Carmen', 'La Independencia', '6 de Enero', '12 de Abril', 'El Dorado'],
  },
  {
    zona: 7,
    tarifaTaxi: 14600,
    nombre: 'Zona 7 · Los Pinos & El Retén',
    barrios: ['Antonio Nariño', 'Nueva Colombia', 'Los Pinos', 'Panamericano', 'Bolívar', 'Progreso', 'El Retén'],
  },
  {
    zona: 8,
    tarifaTaxi: 15200,
    nombre: 'Zona 8 · Ciudadela & Gamboa',
    barrios: ['Ciudadela Nueva Buenaventura', 'Gamboa', 'El Triunfo', 'Unión de Vivienda', 'Caldas', 'Nueva Granada', 'Cabal Pombo', 'Las Palmas', 'Jesús Adolescente', 'Cementerio Jardines del Pacífico'],
  },
  {
    zona: 9,
    tarifaTaxi: 17400,
    nombre: 'Zona 9 · Palacio del Coco & Comfamar',
    barrios: ['Palacio del Coco', 'Centro Recreacional Comfamar'],
  },
  {
    zona: 10,
    tarifaTaxi: 28200,
    nombre: 'Zona 10 · Aeropuerto & Zacarías',
    barrios: ['Aeropuerto Gerardo Tobar López', 'Zacarías'],
  },
];

export const LUGARES_BUENAVENTURA = [
  // --- Zona 1 ---
  { nombre: 'Centro', zona: 1, tipo: 'barrio', lat: 3.88840, lon: -77.07712 },
  { nombre: 'Hotel Estación', zona: 1, tipo: 'referencia', lat: 3.88910, lon: -77.07890 },
  { nombre: 'Sociedad Portuaria (SPRBUN)', zona: 1, tipo: 'referencia', lat: 3.88918, lon: -77.07998 },
  { nombre: 'Pueblo Nuevo', zona: 1, tipo: 'barrio', lat: 3.88339, lon: -77.07487 },
  { nombre: 'El Jorge', zona: 1, tipo: 'barrio', lat: 3.88580, lon: -77.07200 },
  { nombre: 'Pascual de Andagoya', zona: 1, tipo: 'barrio', lat: 3.88600, lon: -77.07600 },
  { nombre: 'Los Alemanes', zona: 1, tipo: 'barrio', lat: 3.88720, lon: -77.07350 },

  // --- Zona 2 ---
  { nombre: 'El Lleras', zona: 2, tipo: 'barrio', lat: 3.88210, lon: -77.06890 },
  { nombre: 'Muelle Turístico / Muelle 13', zona: 2, tipo: 'referencia', lat: 3.88889, lon: -77.08091 },
  { nombre: 'Antiguo ISS', zona: 2, tipo: 'salud', lat: 3.88410, lon: -77.06100 },
  { nombre: 'Palo Seco', zona: 2, tipo: 'barrio', lat: 3.88350, lon: -77.05900 },
  { nombre: 'El Piñal', zona: 2, tipo: 'barrio', lat: 3.88305, lon: -77.05573 },
  { nombre: 'Puente El Piñal (Paso Isla - Continente)', zona: 2, tipo: 'referencia', lat: 3.88280, lon: -77.05650 },

  // --- Zona 3 ---
  { nombre: 'Paleras', zona: 3, tipo: 'barrio', lat: 3.88100, lon: -77.04500 },
  { nombre: 'Santa Cruz', zona: 3, tipo: 'barrio', lat: 3.88050, lon: -77.04000 },
  { nombre: 'Inmaculada', zona: 3, tipo: 'barrio', lat: 3.87900, lon: -77.03700 },
  { nombre: 'Kennedy', zona: 3, tipo: 'barrio', lat: 3.87820, lon: -77.03400 },
  { nombre: 'San Luis', zona: 3, tipo: 'barrio', lat: 3.87650, lon: -77.03300 },
  { nombre: 'Juan XXIII', zona: 3, tipo: 'barrio', lat: 3.87746, lon: -77.03149 },

  // --- Zona 4 ---
  { nombre: 'Rockefeller', zona: 4, tipo: 'barrio', lat: 3.88200, lon: -77.02800 },
  { nombre: 'El Jardín', zona: 4, tipo: 'barrio', lat: 3.88150, lon: -77.02600 },
  { nombre: 'El Modelo', zona: 4, tipo: 'barrio', lat: 3.88000, lon: -77.02400 },
  { nombre: 'María Eugenia', zona: 4, tipo: 'barrio', lat: 3.87700, lon: -77.02500 },

  // --- Zona 5 ---
  { nombre: 'Bellavista', zona: 5, tipo: 'barrio', lat: 3.88097, lon: -77.02290 },
  { nombre: 'El Cristal', zona: 5, tipo: 'barrio', lat: 3.87200, lon: -76.99200 },
  { nombre: 'Galeón', zona: 5, tipo: 'barrio', lat: 3.87950, lon: -77.02100 },
  { nombre: 'Miraflores', zona: 5, tipo: 'barrio', lat: 3.87850, lon: -77.02000 },
  { nombre: 'Transformación', zona: 5, tipo: 'barrio', lat: 3.87500, lon: -77.01800 },
  { nombre: 'Universidad del Valle (Univalle)', zona: 5, tipo: 'educacion', lat: 3.87400, lon: -77.01600 },

  // --- Zona 6 ---
  { nombre: 'La Independencia', zona: 6, tipo: 'barrio', lat: 3.87543, lon: -77.00015 },
  { nombre: 'Ciudadela Colpuertos', zona: 6, tipo: 'barrio', lat: 3.87400, lon: -77.00900 },
  { nombre: 'Olímpico', zona: 6, tipo: 'barrio', lat: 3.87600, lon: -77.01200 },
  { nombre: 'El Bosque', zona: 6, tipo: 'barrio', lat: 3.87500, lon: -77.01100 },
  { nombre: 'Cascajal', zona: 6, tipo: 'barrio', lat: 3.87450, lon: -77.00500 },
  { nombre: 'El Carmen', zona: 6, tipo: 'barrio', lat: 3.87350, lon: -77.00300 },
  { nombre: 'Seis de Enero', zona: 6, tipo: 'barrio', lat: 3.87300, lon: -77.00100 },
  { nombre: 'El Dorado', zona: 6, tipo: 'barrio', lat: 3.87100, lon: -76.99800 },

  // --- Zona 7 ---
  { nombre: 'Antonio Nariño', zona: 7, tipo: 'barrio', lat: 3.87000, lon: -76.99500 },
  { nombre: 'Los Pinos', zona: 7, tipo: 'barrio', lat: 3.86900, lon: -76.99300 },
  { nombre: 'Panamericano', zona: 7, tipo: 'barrio', lat: 3.86700, lon: -76.99100 },
  { nombre: 'Simón Bolívar', zona: 7, tipo: 'barrio', lat: 3.86500, lon: -76.98900 },
  { nombre: 'El Retén', zona: 7, tipo: 'referencia', lat: 3.86200, lon: -76.98500 },

  // --- Zona 8 ---
  { nombre: 'Ciudadela Nueva Buenaventura', zona: 8, tipo: 'barrio', lat: 3.86800, lon: -76.98300 },
  { nombre: 'Gamboa', zona: 8, tipo: 'barrio', lat: 3.88600, lon: -77.05000 },
  { nombre: 'El Triunfo', zona: 8, tipo: 'barrio', lat: 3.86750, lon: -76.98000 },
  { nombre: 'Nueva Granada', zona: 8, tipo: 'barrio', lat: 3.86600, lon: -76.97800 },
  { nombre: 'Cabal Pombo', zona: 8, tipo: 'barrio', lat: 3.86400, lon: -76.97500 },
  { nombre: 'Jesús Adolescente', zona: 8, tipo: 'referencia', lat: 3.86300, lon: -76.97300 },

  // --- Zona 9 y 10 ---
  { nombre: 'Centro Recreacional Comfamar', zona: 9, tipo: 'referencia', lat: 3.85800, lon: -76.96000 },
  { nombre: 'Palacio del Coco', zona: 9, tipo: 'referencia', lat: 3.85600, lon: -76.95500 },
  { nombre: 'Aeropuerto Gerardo Tobar López', zona: 10, tipo: 'referencia', lat: 3.82100, lon: -76.99200 },
  { nombre: 'Zacarías', zona: 10, tipo: 'sector', lat: 3.81500, lon: -76.98000 },

  // --- Puntos de Salud, Educación y Comercio Clave ---
  { nombre: 'Terminal de Transportes de Buenaventura', zona: 1, tipo: 'referencia', lat: 3.89015, lon: -77.07366 },
  { nombre: 'Malecón Bahía de la Cruz', zona: 1, tipo: 'referencia', lat: 3.88950, lon: -77.07800 },
  { nombre: 'Alcaldía Distrital (Edificio CAD)', zona: 1, tipo: 'gobierno', lat: 3.88850, lon: -77.07650 },
  { nombre: 'Clínica Santa Sofía del Pacífico', zona: 3, tipo: 'salud', lat: 3.88250, lon: -77.04200 },
  { nombre: 'Hospital Distrital Luis Ablanque de la Plata', zona: 5, tipo: 'salud', lat: 3.87800, lon: -77.01900 },
  { nombre: 'Éxito Brisas del Pacífico', zona: 5, tipo: 'comercio', lat: 3.88100, lon: -77.02500 },
  { nombre: 'Universidad del Pacífico (Campus)', zona: 7, tipo: 'educacion', lat: 3.84757, lon: -76.99723 },
  { nombre: 'SENA Buenaventura', zona: 3, tipo: 'educacion', lat: 3.88400, lon: -77.04800 },
];

export const BARRIOS_SIN_MAPEAR = [
  'Nayita',
  'Montechino',
  'San Antonio',
  'La Fortaleza',
  'Cristo Rey',
  'Viento Libre',
  'La Playita',
  'Punta del Este',
];

function normalizar(texto) {
  return (texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function buscarLugaresLocales(consulta) {
  const q = normalizar(consulta);
  if (q.length < 2) return [];

  const conCoordenadas = LUGARES_BUENAVENTURA
    .filter((l) => normalizar(l.nombre).includes(q) || normalizar(String(l.zona)).includes(q))
    .map((l) => ({
      label: `${l.nombre}, Buenaventura (Zona ${l.zona || 1})`,
      lat: l.lat,
      lon: l.lon,
      local: true,
      tipo: l.tipo,
      zona: l.zona,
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
