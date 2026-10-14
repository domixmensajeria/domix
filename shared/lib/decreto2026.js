/* ============================================================
   Tarifas Oficiales de Transporte Buenaventura - Vigencia 2026
   Decreto No. 0048 de 2026 (09 FEB 2026)
   Alcaldía Distrital / Secretaría de Tránsito y Transporte
   ============================================================ */

export const RECARGOS_OFICIALES = {
  recargoNocturno: 1000,         // 7:00 pm a 5:00 am
  recargoDominicalFestivo: 200,  // 6:00 am a 6:00 pm
  desvioRuta: 1800,              // Desvío del inicialmente contratado
  carreraMinimaColectivo: 2800,  // Menos de 2.5 km
  servicioPorHoraTaxi: 23900,
  servicioPorHoraCampero: 21700,
  servicioPorHoraMicrobus: 47800,
  servicioPorHoraBus: 64100,
};

export const TARIFAS_TAXI_ZONAS = [
  { zona: 1, valor: 7300, cobertura: 'Hotel Estación, SPRBUN, Pueblo Nuevo, Pascual de Andagoya, Los Alemanes hasta El Jorge' },
  { zona: 2, valor: 8000, cobertura: 'El Lleras, Muelle 13, Antiguo ISS, Palo Seco, Av. Portuaria hasta El Piñal' },
  { zona: 3, valor: 11000, cobertura: 'Paleras, Servibuque, Santa Cruz, Inmaculada, Kennedy, Santa Fe, San Francisco, San Luis hasta Juan 23' },
  { zona: 4, valor: 11800, cobertura: 'Rockefeller, El Jardín, El Modelo hasta María Eugenia' },
  { zona: 5, valor: 12900, cobertura: 'Bellavista, Cristal, Galeón, Miraflores, Oriente, Transformación hasta Univalle' },
  { zona: 6, valor: 14000, cobertura: 'Olímpico, El Bosque, Aduanal, Colpuertos, Manglares, Gran Colombia, Cristóbal Colón, Cascajal, El Carmen, Independencia, 6 de Enero, 12 de Abril hasta El Dorado' },
  { zona: 7, valor: 14600, cobertura: 'Antonio Nariño, Nueva Colombia, Los Pinos, Panamericano, Bolívar, Progreso hasta El Retén' },
  { zona: 8, valor: 15200, cobertura: 'Ciudadela Nueva Buenaventura, Gamboa, El Triunfo, Unión de Vivienda, Caldas, Nueva Granada, Cabal Pombo, Las Palmas, Jesús Adolescente, Cementerio Jardines del Pacífico' },
  { zona: 9, valor: 17400, cobertura: 'Palacio del Coco, Centro Recreacional Comfamar' },
  { zona: 10, valor: 28200, cobertura: 'Aeropuerto Buenaventura - Zacarías' },
];

export const TARIFAS_RURALES = [
  { destino: 'Parador del Pacífico', valor: 32700 },
  { destino: 'Corregimiento de Córdoba', valor: 43600 },
  { destino: 'Corregimiento de Zaragoza', valor: 54500 },
  { destino: 'Balneario Los Tubos', valor: 76300 },
  { destino: 'Balneario La Delfina a Puerto Aguadulce', valor: 87200 },
];
