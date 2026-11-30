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

function roundHistorical(value) {
  if (!Number.isFinite(value)) return null;

  const scaled = value * 1000;
  const rounded = Math.abs(scaled % 1) === 0.5
    ? 2 * Math.round(scaled / 2)
    : Math.round(scaled);
  return rounded / 1000;
}

export function createAgeDistributionModel(rows) {
  return rows.map(row => ({
    edad: row.edad,
    casos: roundHistorical(row.porcentaje_casos),
    hospitalizados: roundHistorical(row.porcentaje_hospitalizados),
    uci: roundHistorical(row.porcentaje_uci),
    fallecidos: roundHistorical(row.porcentaje_fallecidos)
  }));
}

export function createAgeHospitalisationModel(rows) {
  return rows.map(row => {
    const percentage = count => row.casos
      ? roundHistorical(count * 100 / row.casos)
      : null;

    return {
      edad: row.edad,
      hospitalizados: percentage(row.hospitalizados),
      uci: percentage(row.uci),
      fallecidos: percentage(row.fallecidos)
    };
  });
}

export function createAgeIncidenceModel(rows, grupos, startDate) {
  const filteredRows = rows
    .filter(row => row.fecha >= startDate)
    .sort((left, right) => left.fecha.localeCompare(right.fecha));

  return {
    grupos,
    rows: filteredRows,
    latestDate: filteredRows.at(-1)?.fecha ?? null
  };
}

export function createCorrectedSeriesModel(series) {
  const byDate = (left, right) => left.fecha.localeCompare(right.fecha);
  const positivos = [...series.positivos].sort(byDate);
  const fallecidos = [...series.fallecidos].sort(byDate);

  return {
    positivos,
    fallecidos,
    fallecidos_mes: [...series.fallecidos_mes]
      .sort((left, right) => left.orden - right.orden),
    latestDate: positivos.at(-1)?.fecha ?? fallecidos.at(-1)?.fecha ?? null
  };
}

const HOSPITAL_SEARCH_FIELDS = ['fecha', 'total', 'uci', 'hospitalizados'];

export function createHospitalModel(rows) {
  const sortedRows = [...rows]
    .sort((left, right) => left.fecha.localeCompare(right.fecha));

  return {
    rows: sortedRows,
    weekly: sortedRows.filter(row =>
      row.semanal !== null && row.semanal !== undefined
    )
  };
}

export function createHospitalTableModel(rows, {
  search = '',
  sortKey = 'fecha',
  sortDirection = 'asc',
  page = 1,
  pageSize = 10,
  searchText = row => HOSPITAL_SEARCH_FIELDS
    .map(key => row[key])
    .join(' ')
} = {}) {
  const normalizedSearch = search.trim().toLocaleLowerCase('es');
  const filteredRows = normalizedSearch
    ? rows.filter(row =>
      searchText(row).toLocaleLowerCase('es').includes(normalizedSearch)
    )
    : rows;
  const sortedRows = [...filteredRows].sort((left, right) => {
    const leftValue = left[sortKey];
    const rightValue = right[sortKey];
    const comparison = typeof leftValue === 'number' && typeof rightValue === 'number'
      ? leftValue - rightValue
      : String(leftValue).localeCompare(String(rightValue), 'es');
    return sortDirection === 'desc' ? -comparison : comparison;
  });
  const safePageSize = Math.max(1, pageSize);
  const totalRows = sortedRows.length;
  const pageCount = Math.max(1, Math.ceil(totalRows / safePageSize));
  const currentPage = Math.min(Math.max(1, page), pageCount);
  const startIndex = (currentPage - 1) * safePageSize;
  const endIndex = Math.min(startIndex + safePageSize, totalRows);

  return {
    rows: sortedRows.slice(startIndex, endIndex),
    totalRows,
    page: currentPage,
    pageCount,
    start: totalRows ? startIndex + 1 : 0,
    end: endIndex
  };
}

export function municipalityOptions(rows) {
  return [...new Set(rows.map(row => row.territorio))]
    .sort((left, right) => left.localeCompare(right, 'es'));
}

export function createMunicipalityModel(
  rows,
  seniorRows,
  selectedTerritory,
  seniorDate = null
) {
  const territoryRows = rows
    .filter(row => row.territorio === selectedTerritory)
    .sort((left, right) => left.fecha.localeCompare(right.fecha));
  const latest = territoryRows.at(-1) ?? null;
  const selectedSeniorDate = seniorDate ?? latest?.fecha ?? null;
  const seniorRate = latest && selectedSeniorDate
    ? seniorRows.find(row =>
      row.fecha === selectedSeniorDate && row.territorio === latest.distrito
    ) ?? null
    : null;

  return {
    rows: territoryRows,
    latest,
    seniorRate,
    latestDate: latest?.fecha ?? null
  };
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
