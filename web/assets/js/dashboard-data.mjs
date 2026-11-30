const AGGREGATE_TERRITORIES = new Set([
  'Axarquía',
  'Costa del Sol',
  'La Vega',
  'Málaga',
  'Málaga (distrito)',
  'Serranía',
  'Valle del Guadalhorce'
]);

export const DISTRICTS = [
  'Málaga',
  'Axarquía',
  'Costa del Sol',
  'La Vega',
  'Málaga (distrito)',
  'Valle del Guadalhorce',
  'Serranía'
];

export const INCIDENCE_14_SCALE = [
  { limit: 25, color: '#e8f5b3' },
  { limit: 50, color: '#fffcab' },
  { limit: 150, color: '#ffc563' },
  { limit: 250, color: '#ed754f' },
  { limit: Infinity, color: '#aa4d50' }
];

export const INCIDENCE_7_SCALE = [
  { limit: 10, color: '#e8f5b3' },
  { limit: 25, color: '#fffcab' },
  { limit: 75, color: '#ffc563' },
  { limit: 125, color: '#ed754f' },
  { limit: Infinity, color: '#aa4d50' }
];

export function availableDates(rows) {
  return [...new Set(rows.map(row => row.fecha))].sort();
}

export function incidenceColor(value, scale) {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '#aa4d50';
  }

  return scale.find(step => value <= step.limit).color;
}

export function municipalitiesAboveThreshold(rows, selectedDate, threshold) {
  return rows
    .filter(row =>
      row.fecha === selectedDate &&
      !AGGREGATE_TERRITORIES.has(row.territorio) &&
      row.tasa_PDIA_14_dias >= threshold
    )
    .sort((left, right) => right.tasa_PDIA_14_dias - left.tasa_PDIA_14_dias);
}

export function rankingMaximum(rows, threshold) {
  return Math.max(
    threshold,
    ...rows.map(row => row.tasa_PDIA_14_dias)
  ) * 1.15;
}

export function createSummaryModel(rows, selectedDate, selectedDistricts, seniorRows = []) {
  const selectedDistrictSet = new Set(selectedDistricts);
  const seniorRatesByTerritory = new Map(
    seniorRows
      .filter(row => row.fecha === selectedDate)
      .map(row => [row.territorio, row])
  );

  const tableRows = rows
    .filter(row =>
      row.fecha === selectedDate &&
      selectedDistrictSet.has(row.distrito) &&
      !AGGREGATE_TERRITORIES.has(row.territorio)
    )
    .map(row => {
      const seniorRate = seniorRatesByTerritory.get(row.distrito);

      return {
        ...row,
        tasa_PDIA_14_dias_mayores: seniorRate?.tasa_PDIA_14_dias ?? null,
        tasa_PDIA_7_dias_mayores: seniorRate?.tasa_PDIA_7_dias ?? null
      };
    });

  return {
    mapRows: tableRows,
    tableRows
  };
}
