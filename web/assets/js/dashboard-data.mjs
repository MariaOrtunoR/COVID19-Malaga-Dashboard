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

// The evolution charts show the six district aggregates, not the province row.
export const EVOLUTION_DISTRICTS = DISTRICTS
  .filter(district => district !== 'Málaga')
  .sort((left, right) => left.localeCompare(right, 'es'));

export const VACCINATION_AGE_GROUPS = [
  '12 - 19 años',
  '20 - 29 años',
  '30 - 39 años',
  '40 - 49 años',
  '50 - 59 años',
  '60 - 69 años',
  '70 - 79 años',
  '≥ 80 años'
];

export const HEATMAP_STOPS = [
  { value: 0, color: '#e8f5b3' },
  { value: 62.5, color: '#fffcab' },
  { value: 125, color: '#ffc563' },
  { value: 187.5, color: '#ed754f' },
  { value: 250, color: '#aa4d50' }
];

function hexToRgb(color) {
  return [
    Number.parseInt(color.slice(1, 3), 16),
    Number.parseInt(color.slice(3, 5), 16),
    Number.parseInt(color.slice(5, 7), 16)
  ];
}

function rgbToHex(red, green, blue) {
  return `#${[red, green, blue]
    .map(channel => Math.round(channel).toString(16).padStart(2, '0'))
    .join('')}`;
}

export function heatmapColor(value) {
  if (!Number.isFinite(value)) return '#aa4d50';

  const clamped = Math.max(0, Math.min(250, value));
  for (let index = 0; index < HEATMAP_STOPS.length - 1; index += 1) {
    const lower = HEATMAP_STOPS[index];
    const upper = HEATMAP_STOPS[index + 1];
    if (clamped <= upper.value) {
      const ratio = (clamped - lower.value) / (upper.value - lower.value);
      const lowerRgb = hexToRgb(lower.color);
      const upperRgb = hexToRgb(upper.color);
      return rgbToHex(
        lowerRgb[0] + (upperRgb[0] - lowerRgb[0]) * ratio,
        lowerRgb[1] + (upperRgb[1] - lowerRgb[1]) * ratio,
        lowerRgb[2] + (upperRgb[2] - lowerRgb[2]) * ratio
      );
    }
  }

  return HEATMAP_STOPS.at(-1).color;
}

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

function roundHistorical(value, digits) {
  if (!Number.isFinite(value)) return null;

  const factor = 10 ** digits;
  const scaled = value * factor;
  const rounded = Math.abs(scaled % 1) === 0.5
    ? 2 * Math.round(scaled / 2)
    : Math.round(scaled);
  return rounded / factor;
}

export function createAgeDistributionModel(rows) {
  return rows.map(row => ({
    edad: row.edad,
    casos: roundHistorical(row.porcentaje_casos, 3),
    hospitalizados: roundHistorical(row.porcentaje_hospitalizados, 3),
    uci: roundHistorical(row.porcentaje_uci, 3),
    fallecidos: roundHistorical(row.porcentaje_fallecidos, 3)
  }));
}

export function createAgeHospitalisationModel(rows) {
  return rows.map(row => {
    const percentage = count => row.casos
      ? roundHistorical(count * 100 / row.casos, 3)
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

export function createPagedTableModel(rows, {
  search = '',
  sortKey = 'fecha',
  sortDirection = 'asc',
  page = 1,
  pageSize = 10,
  searchText = row => Object.values(row)
    .filter(value => value !== null && value !== undefined)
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

export function createHospitalTableModel(rows, options = {}) {
  return createPagedTableModel(rows, {
    ...options,
    searchText: options.searchText ?? (row => HOSPITAL_SEARCH_FIELDS
      .map(key => row[key])
      .join(' '))
  });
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

export function createVaccinationModel(rows) {
  const sortedRows = [...rows]
    .sort((left, right) => left.fecha.localeCompare(right.fecha))
    .map(row => ({
      ...row,
      porcentaje_una_dosis: roundHistorical(row.una_dosis * 100 / row.poblacion, 2),
      porcentaje_dos_dosis: roundHistorical(row.dos_dosis * 100 / row.poblacion, 2)
    }));

  return {
    rows: sortedRows,
    latest: sortedRows.at(-1) ?? null
  };
}

export function createVaccinationAgeModel(rows) {
  const dates = [...new Set(rows.map(row => row.fecha))].sort();
  const latestDate = [...dates].reverse().find(date =>
    VACCINATION_AGE_GROUPS.every(group =>
      rows.some(row => row.fecha === date && row.edades === group)
    )
  ) ?? dates.at(-1) ?? '';
  const order = new Map(VACCINATION_AGE_GROUPS.map((group, index) => [group, index]));

  return {
    latestDate,
    rows: rows
      .filter(row => row.fecha === latestDate)
      .sort((left, right) =>
        (order.get(left.edades) ?? Infinity) - (order.get(right.edades) ?? Infinity)
      )
  };
}

export function createDistrictModel(
  rows,
  seniorRows,
  selectedDistrict,
  selectedDate = null
) {
  const selectedRows = rows
    .filter(row => row.territorio === selectedDistrict)
    .sort((left, right) => left.fecha.localeCompare(right.fecha));
  const latest = selectedRows.at(-1) ?? null;
  const selectedSeniorDate = selectedDate ?? latest?.fecha ?? null;
  const seniorRate = latest && selectedSeniorDate
    ? seniorRows.find(row =>
      row.fecha === selectedSeniorDate && row.territorio === selectedDistrict
    ) ?? null
    : null;
  const heatmapRows = rows.filter(row =>
    row.distrito === selectedDistrict && row.territorio !== selectedDistrict
  );
  const municipalities = [...new Set(heatmapRows.map(row => row.territorio))]
    .sort((left, right) => left.localeCompare(right, 'es'));
  const dates = [...new Set(heatmapRows.map(row => row.fecha))].sort();

  return {
    latest,
    seniorRate,
    heatmapRows,
    municipalities,
    dates
  };
}

export function createDistrictEvolutionModel(rows, seniorRows) {
  const districtRows = rows
    .filter(row => EVOLUTION_DISTRICTS.includes(row.territorio))
    .sort((left, right) => left.fecha.localeCompare(right.fecha));

  return {
    districts: EVOLUTION_DISTRICTS.map(name => ({
      name,
      rows: districtRows.filter(row => row.territorio === name)
    })),
    seniorDistricts: EVOLUTION_DISTRICTS.map(name => ({
      name,
      rows: seniorRows
        .filter(row => row.territorio === name)
        .sort((left, right) => left.fecha.localeCompare(right.fecha))
    }))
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
