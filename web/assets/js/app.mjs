import {
  DISTRICTS,
  EVOLUTION_DISTRICTS,
  HEATMAP_STOPS,
  INCIDENCE_7_SCALE,
  INCIDENCE_14_SCALE,
  availableDates,
  createAgeDistributionModel,
  createAgeHospitalisationModel,
  createAgeIncidenceModel,
  createCorrectedSeriesModel,
  createDistrictEvolutionModel,
  createDistrictModel,
  createHospitalModel,
  createHospitalTableModel,
  createMunicipalityModel,
  createPagedTableModel,
  createSummaryModel,
  createVaccinationAgeModel,
  createVaccinationModel,
  heatmapColor,
  incidenceColor,
  municipalitiesAboveThreshold,
  municipalityOptions,
  rankingMaximum
} from './dashboard-data.mjs';

const $ = selector => document.querySelector(selector);
const MAP_SIZE = { width: 720, height: 490, padding: 12 };
const AGE_START_DATE = '2020-12-15';
const CORRECTED_POSITIVES_SCALE = {
  maximum: 2100,
  ticks: [0, 500, 1000, 1500, 2000]
};
const MONTHLY_DEATHS_SCALE = {
  maximum: 550,
  ticks: [0, 100, 200, 300, 400, 500]
};
const CORRECTED_PERIODS = {
  firstStart: '2020-02-15',
  firstEnd: '2020-05-10',
  firstLabel: '2020-03-28',
  secondStart: '2020-05-11',
  lineValue: 1980,
  labelValue: 2050,
  tailDays: 15
};
const HOSPITAL_OCCUPANCY_SCALE = {
  minimum: 0,
  maximum: 50,
  ticks: [0, 10, 20, 30, 40, 50]
};
const HOSPITAL_THRESHOLDS = {
  occupancy: [
    { value: 2, color: '#FFFCAB' },
    { value: 5, color: '#ffc563' },
    { value: 10, color: '#ed754f' },
    { value: 15, color: '#AA4D50' }
  ],
  icu: [
    { value: 5, color: '#FFFCAB' },
    { value: 10, color: '#ffc563' },
    { value: 15, color: '#ed754f' },
    { value: 25, color: '#AA4D50' }
  ]
};
const HOSPITAL_OCCUPANCY_THRESHOLD_VALUES =
  HOSPITAL_THRESHOLDS.occupancy.map(threshold => threshold.value);
const HOSPITAL_ICU_THRESHOLD_VALUES =
  HOSPITAL_THRESHOLDS.icu.map(threshold => threshold.value);
const MUNICIPALITY_INITIAL_POSITION = 70;
const IA_14_THRESHOLDS = [25, 50, 150, 250];
const IA_7_THRESHOLDS = [10, 25, 75, 125];
const SENIOR_IA_14_THRESHOLDS = [20, 50, 100, 150];
const SENIOR_IA_7_THRESHOLDS = [10, 25, 50, 75];
const MUNICIPALITY_IA_THRESHOLDS = IA_14_THRESHOLDS.map((value, index) => ({
  value,
  color: ['#FFFCAB', '#ffc563', '#ed754f', '#AA4D50'][index]
}));
const DISTRICT_INITIAL = 'Málaga (distrito)';
const DISTRICT_EVOLUTION_COLORS = {
  'Axarquía': '#e3f5b3',
  'Costa del Sol': '#ffea97',
  'La Vega': '#ffc563',
  'Málaga (distrito)': '#ed754f',
  'Serranía': '#AA4D50',
  'Valle del Guadalhorce': '#aaaaaa'
};
const VACCINE_COLORS = {
  first: '#def090',
  full: '#18ac5b',
  rest: '#e5e5e5'
};
// R shows 8414240 in the full-schedule subtitle while dividing by 8464411.
const ANDALUCIA_FULL_POPULATION = 8414240;

const AGE_LINE_COLORS = [
  '#D53E4F',
  '#F46D43',
  '#FDAE61',
  '#FEE08B',
  '#FFFFBF',
  '#E6F598',
  '#ABDDA4',
  '#66C2A5',
  '#3288BD'
];

const AGE_DISTRIBUTION_SERIES = [
  { key: 'casos', label: 'Casos', color: '#ffc563' },
  { key: 'hospitalizados', label: 'Hospitalizados', color: '#e1cef1' },
  { key: 'uci', label: 'UCI', color: '#8a61ad' },
  { key: 'fallecidos', label: 'Fallecidos', color: '#915A5A' }
];

const AGE_HOSPITALISATION_SERIES = [
  { key: 'hospitalizados', label: 'Hospitalizados', color: '#e1cef1' },
  { key: 'uci', label: 'UCI', color: '#8a61ad' },
  { key: 'fallecidos', label: 'Fallecidos', color: '#915A5A' }
];

const vaccinationTableRenderers = {};

const state = {
  rows: [],
  seniorRows: [],
  geojson: null,
  date: '',
  districts: new Set(DISTRICTS),
  search: '',
  threshold: 500,
  ageDistribution: [],
  ageIncidence: { grupos: [], andalucia: [], malaga: [] },
  correctedSeries: null,
  municipality: '',
  district: '',
  vaccinationsAndalucia: null,
  vaccinationsMalaga: null,
  vaccinationAgeRows: null,
  vaccineTables: {
    malaga: {
      search: '',
      sortKey: 'fecha',
      sortDirection: 'asc',
      page: 1,
      pageSize: 10
    },
    andalucia: {
      search: '',
      sortKey: 'fecha',
      sortDirection: 'asc',
      page: 1,
      pageSize: 10
    }
  },
  hospitalRows: [],
  hospitalTable: {
    search: '',
    sortKey: 'fecha',
    sortDirection: 'asc',
    page: 1,
    pageSize: 10
  }
};

const normalizedName = value => String(value)
  .normalize('NFD')
  .replace(/\p{Diacritic}/gu, '')
  .toLocaleLowerCase('es');

const dateFormat = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: 'long',
  year: 'numeric'
});

const monthYearFormat = new Intl.DateTimeFormat('es-ES', {
  month: 'short',
  year: '2-digit'
});

function formatDate(value) {
  return dateFormat.format(new Date(`${value}T00:00:00`));
}

function addDays(value, days) {
  const date = new Date(`${value}T00:00:00`);
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatNumber(value, digits = 1) {
  return value === null || value === undefined
    ? '—'
    : new Intl.NumberFormat('es-ES', {
      minimumFractionDigits: 0,
      maximumFractionDigits: digits
    }).format(value);
}

function formatPercent(value) {
  return value === null || value === undefined
    ? '—'
    : `${formatNumber(value, 3)} %`;
}

function severityClass(value, thresholds) {
  if (value === null || value === undefined) return 'metric--na';
  const index = thresholds.findIndex(limit => value <= limit);
  return [
    'metric--low',
    'metric--medium-low',
    'metric--medium',
    'metric--high',
    'metric--critical'
  ][index === -1 ? 4 : index];
}

function setupChartTooltips() {
  const tooltip = document.createElement('div');
  tooltip.className = 'chart-tooltip';
  tooltip.setAttribute('role', 'tooltip');
  document.body.append(tooltip);

  const moveTitle = title => {
    const mark = title.parentElement;
    if (!mark || !mark.matches('path, circle, rect, line, polyline, text, g')) return;

    const text = title.textContent.trim();
    title.remove();
    if (!text) return;

    mark.dataset.tooltip = text;
    if (mark.hasAttribute('tabindex') && !mark.getAttribute('aria-label')) {
      mark.setAttribute('aria-label', text);
    }
  };

  const scan = root => {
    if (!(root instanceof Element)) return;
    if (root.matches('svg title')) moveTitle(root);
    root.querySelectorAll('svg title').forEach(moveTitle);
  };

  scan(document.documentElement);
  new MutationObserver(mutations => {
    mutations.forEach(mutation => mutation.addedNodes.forEach(scan));
  }).observe(document.body, { childList: true, subtree: true });

  let activeMark = null;
  const markFrom = target => target.closest?.(
    'svg path[data-tooltip], svg circle[data-tooltip], svg rect[data-tooltip], svg line[data-tooltip], svg polyline[data-tooltip], svg text[data-tooltip]'
  ) ?? null;

  const position = (mark, event) => {
    const padding = 14;
    const rect = tooltip.getBoundingClientRect();
    const point = event
      ? { x: event.clientX, y: event.clientY }
      : { x: mark.getBoundingClientRect().left, y: mark.getBoundingClientRect().top };
    let left = Math.min(window.innerWidth - rect.width - 8, point.x + padding);
    let top = point.y - rect.height - padding;
    left = Math.max(8, left);
    if (top < 8) top = point.y + padding;
    top = Math.min(window.innerHeight - rect.height - 8, Math.max(8, top));
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
  };

  const show = (mark, event) => {
    const text = mark.dataset.tooltip;
    if (!text) return;

    activeMark = mark;
    tooltip.replaceChildren();
    const separator = text.indexOf(': ');
    if (separator > 0) {
      const label = document.createElement('span');
      label.textContent = text.slice(0, separator);
      const value = document.createElement('strong');
      value.textContent = text.slice(separator + 2);
      tooltip.append(label, value);
    } else {
      tooltip.textContent = text;
    }
    tooltip.style.display = 'block';
    position(mark, event);
  };

  const hide = () => {
    activeMark = null;
    tooltip.style.display = 'none';
  };

  document.addEventListener('pointerover', event => {
    const mark = markFrom(event.target);
    if (mark) show(mark, event);
  });
  document.addEventListener('pointermove', event => {
    if (activeMark) position(activeMark, event);
  });
  document.addEventListener('pointerout', event => {
    const mark = markFrom(event.target);
    if (mark && mark === activeMark && !mark.contains(event.relatedTarget)) hide();
  });
  document.addEventListener('focusin', event => {
    const mark = markFrom(event.target);
    if (mark) show(mark);
  });
  document.addEventListener('focusout', event => {
    const mark = markFrom(event.target);
    if (mark && mark === activeMark) hide();
  });
  window.addEventListener('scroll', hide, { passive: true });
  window.addEventListener('resize', hide);
}

function metric(value, thresholds, digits = 1) {
  const display = value === null || value === undefined
    ? '—'
    : formatNumber(value, digits);
  return `<span class="metric ${severityClass(value, thresholds)}">${display}</span>`;
}

function setupSubTabs({
  tabSelector,
  viewSelector,
  dataKey,
  onRender
}) {
  document.querySelectorAll(tabSelector).forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll(tabSelector).forEach(button => {
        const active = button === tab;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
      });
      document.querySelectorAll(viewSelector).forEach(view => {
        const active = view.id === tab.dataset[dataKey];
        view.classList.toggle('is-active', active);
        view.hidden = !active;
      });
      onRender?.();
    });
  });
}

function setupFilters() {
  const dateSelect = $('#date-filter');
  const dates = availableDates(state.rows);
  state.date = dates.at(-1);

  dateSelect.replaceChildren(
    ...dates.reverse().map(date => new Option(formatDate(date), date))
  );
  dateSelect.value = state.date;
  dateSelect.addEventListener('change', event => {
    state.date = event.target.value;
    render();
  });

  const districtFilter = $('#district-filter');
  districtFilter.replaceChildren(...DISTRICTS.map(district => {
    const label = document.createElement('label');
    label.className = 'district-chip';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'district-chip-input';
    checkbox.checked = true;
    checkbox.value = district;
    label.classList.toggle('is-selected', checkbox.checked);
    checkbox.addEventListener('change', event => {
      label.classList.toggle('is-selected', event.target.checked);
      if (event.target.checked) state.districts.add(district);
      else state.districts.delete(district);
      render();
    });
    const text = document.createElement('span');
    text.textContent = district;
    label.append(checkbox, text);
    return label;
  }));

  $('#table-search').addEventListener('input', event => {
    state.search = normalizedName(event.target.value.trim());
    renderTable(currentModel());
  });

  $('#threshold-filter').addEventListener('change', event => {
    state.threshold = Number(event.target.value);
    renderIncidenceTwo();
  });

  setupSubTabs({
    tabSelector: '.summary-tab[data-summary-view]',
    viewSelector: '#summary-section .summary-view',
    dataKey: 'summaryView',
    onRender: () => renderActiveSummaryView()
  });

  let resizeFrame = null;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => {
      renderActivePrimaryView({ chartsOnly: true });
    });
  });
}

function currentModel() {
  return createSummaryModel(
    state.rows,
    state.date,
    [...state.districts],
    state.seniorRows
  );
}

function pointsForGeometry(geometry) {
  const polygons = geometry.type === 'Polygon'
    ? [geometry.coordinates]
    : geometry.coordinates;
  return polygons.flat(2).filter(point => Array.isArray(point) && typeof point[0] === 'number');
}

function getBounds(features) {
  const points = features.flatMap(feature => pointsForGeometry(feature.geometry));
  return points.reduce((bounds, [x, y]) => ({
    minX: Math.min(bounds.minX, x),
    maxX: Math.max(bounds.maxX, x),
    minY: Math.min(bounds.minY, y),
    maxY: Math.max(bounds.maxY, y)
  }), { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity });
}

function projectPoint([longitude, latitude], bounds) {
  const { width, height, padding } = MAP_SIZE;
  const x = padding + ((longitude - bounds.minX) / (bounds.maxX - bounds.minX)) * (width - padding * 2);
  const y = height - padding - ((latitude - bounds.minY) / (bounds.maxY - bounds.minY)) * (height - padding * 2);
  return [x.toFixed(2), y.toFixed(2)];
}

function ringsToPath(rings, bounds) {
  return rings.map(ring => ring.map((point, index) => {
    const [x, y] = projectPoint(point, bounds);
    return `${index === 0 ? 'M' : 'L'}${x},${y}`;
  }).join(' ') + 'Z').join(' ');
}

function geometryToPath(geometry, bounds) {
  const polygons = geometry.type === 'Polygon'
    ? [geometry.coordinates]
    : geometry.coordinates;
  return polygons.map(polygon => ringsToPath(polygon, bounds)).join(' ');
}

function renderMap(container, rows, key, scale) {
  const rowsByTerritory = new Map(rows.map(row => [normalizedName(row.territorio), row]));
  const features = state.geojson.features.filter(feature =>
    rowsByTerritory.has(normalizedName(feature.properties.NAMEUNIT))
  );
  const bounds = getBounds(state.geojson.features);

  container.replaceChildren();
  const namespace = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(namespace, 'svg');
  svg.setAttribute('viewBox', `0 0 ${MAP_SIZE.width} ${MAP_SIZE.height}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  svg.setAttribute('aria-label', 'Mapa municipal interactivo de incidencia acumulada');

  for (const feature of features) {
    const municipality = feature.properties.NAMEUNIT;
    const row = rowsByTerritory.get(normalizedName(municipality));
    const path = document.createElementNS(namespace, 'path');
    path.setAttribute('d', geometryToPath(feature.geometry, bounds));
    path.setAttribute('fill', incidenceColor(row[key], scale));
    path.setAttribute('tabindex', '0');
    path.setAttribute('role', 'img');
    path.setAttribute('aria-label', `${municipality}: ${formatNumber(row[key])} casos por 100.000 habitantes`);
    const title = document.createElementNS(namespace, 'title');
    title.textContent = `${municipality}: ${formatNumber(row[key])} por 100.000 habitantes`;
    path.append(title);
    svg.append(path);
  }

  if (features.length === 0) {
    container.textContent = 'No hay municipios disponibles para los filtros seleccionados.';
    return;
  }

  container.append(svg);
}

function renderTable(model) {
  const filteredRows = model.tableRows
    .filter(row => normalizedName(row.territorio).includes(state.search))
    .sort((a, b) => a.territorio.localeCompare(b.territorio, 'es'));

  $('#summary-table-body').innerHTML = filteredRows.map(row => `
    <tr>
      <td>${row.territorio}</td>
      <td>${row.distrito}</td>
      <td>${metric(row.tasa_PDIA_14_dias, IA_14_THRESHOLDS)}</td>
      <td>${metric(row.tasa_PDIA_7_dias, IA_7_THRESHOLDS)}</td>
      <td>${metric(row.tasa_PDIA_14_dias_mayores, SENIOR_IA_14_THRESHOLDS)}</td>
      <td>${metric(row.tasa_PDIA_7_dias_mayores, SENIOR_IA_7_THRESHOLDS)}</td>
      <td>${metric(row.ocupacion_hospitalizados, HOSPITAL_OCCUPANCY_THRESHOLD_VALUES)}</td>
      <td>${metric(row.ocupacion_UCI, HOSPITAL_ICU_THRESHOLD_VALUES)}</td>
    </tr>
  `).join('');

  $('#table-count').textContent = `${filteredRows.length} municipios mostrados.`;
}

function svgElement(name, attributes = {}) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', name);
  Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
  return element;
}

function appendText(svg, text, attributes = {}) {
  const label = svgElement('text', attributes);
  label.textContent = text;
  svg.append(label);
}

function renderLineChart(container, rows, key) {
  container.replaceChildren();
  if (!rows.length) {
    container.textContent = 'No hay datos disponibles para este periodo.';
    return;
  }

  const { width, svg, xAt, yAt } = createTimeSeriesChart(container, {
    firstDate: rows[0].fecha,
    lastDate: rows.at(-1).fecha,
    maximum: 100,
    ticks: [0, 25, 50, 75, 100],
    mobileHeight: 260,
    desktopHeight: 300
  });

  const path = rows.map((row, index) =>
    `${index ? 'L' : 'M'}${xAt(row.fecha).toFixed(2)},${yAt(row[key]).toFixed(2)}`
  ).join(' ');
  const area = [
    `M${xAt(rows[0].fecha).toFixed(2)},${yAt(0).toFixed(2)}`,
    ...rows.map(row => `L${xAt(row.fecha).toFixed(2)},${yAt(row[key]).toFixed(2)}`),
    `L${xAt(rows.at(-1).fecha).toFixed(2)},${yAt(0).toFixed(2)}`,
    'Z'
  ].join(' ');
  svg.append(svgElement('path', { d: area, fill: '#8a61ad', 'fill-opacity': .08 }));
  svg.append(svgElement('path', { d: path, class: 'chart-line' }));

  const pointStep = Math.max(1, Math.ceil(rows.length / (width < 560 ? 6 : 10)));
  rows.forEach((row, index) => {
    const x = xAt(row.fecha);
    const y = yAt(row[key]);
    const value = `${formatDate(row.fecha)}: ${formatNumber(row[key], 2)} %`;
    if (index % pointStep === 0 || index === rows.length - 1) {
      const point = svgElement('circle', { cx: x, cy: y, r: 2.8, class: 'chart-point', tabindex: '0' });
      const title = svgElement('title');
      title.textContent = value;
      point.append(title);
      svg.append(point);
    }
    const hit = svgElement('circle', {
      cx: x,
      cy: y,
      r: 7,
      fill: 'transparent',
      class: 'hover-hit',
      'pointer-events': 'all'
    });
    const hitTitle = svgElement('title');
    hitTitle.textContent = value;
    hit.append(hitTitle);
    svg.append(hit);
  });

  container.append(svg);
}

function renderThresholdRanking(container, rows) {
  container.replaceChildren();
  if (!rows.length) {
    container.textContent = 'No hay municipios que superen el umbral para la fecha seleccionada.';
    return;
  }

  const width = Math.max(320, Math.round(container.clientWidth || 860));
  const rowHeight = width < 560 ? 22 : 16;
  const padding = { top: 34, right: 18, bottom: 12, left: width < 560 ? 126 : 182 };
  const height = padding.top + rows.length * rowHeight + padding.bottom;
  const usableWidth = width - padding.left - padding.right;
  const maximum = rankingMaximum(rows, state.threshold);
  const xAt = value => padding.left + (value / maximum) * usableWidth;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(ratio => maximum * ratio);
  const svg = svgElement('svg', {
    viewBox: `0 0 ${width} ${height}`,
    preserveAspectRatio: 'xMidYMid meet',
    'aria-hidden': 'true',
    focusable: 'false'
  });
  svg.style.width = '100%';
  svg.style.height = 'auto';

  ticks.forEach(value => {
    const x = xAt(value);
    svg.append(svgElement('line', {
      x1: x,
      y1: padding.top - 8,
      x2: x,
      y2: padding.top + rows.length * rowHeight,
      class: 'chart-grid'
    }));
    appendText(svg, formatNumber(value, 0), {
      x,
      y: 14,
      'text-anchor': value === 0 ? 'start' : value === ticks.at(-1) ? 'end' : 'middle',
      class: 'chart-axis-label'
    });
  });

  rows.forEach((row, index) => {
    const value = row.tasa_PDIA_14_dias;
    const y = padding.top + index * rowHeight;
    const bar = svgElement('rect', {
      x: padding.left,
      y: y + rowHeight * 0.18,
      width: Math.max(1, xAt(value) - padding.left),
      height: rowHeight * 0.64,
      rx: 4,
      class: row.poblacion >= 10000 ? 'chart-bar--large' : 'chart-bar--small',
      tabindex: '0'
    });
    const title = svgElement('title');
    title.textContent = `${row.territorio}: ${formatNumber(value)} por 100.000 habitantes`;
    bar.append(title);
    svg.append(bar);
    appendText(svg, row.territorio, {
      x: padding.left - 8,
      y: y + rowHeight * 0.7,
      'text-anchor': 'end',
      class: 'chart-axis-label'
    });
  });

  container.append(svg);
}

function renderTrendData(tableId, rows, key) {
  $(tableId).innerHTML = rows.map(row => `
    <tr><td>${formatDate(row.fecha)}</td><td>${formatNumber(row[key], 2)} %</td></tr>
  `).join('');
}

function niceStep(roughStep) {
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const normalized = roughStep / magnitude;
  const multiplier = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return multiplier * magnitude;
}

function niceScale(maxValue) {
  if (!Number.isFinite(maxValue) || maxValue <= 0) {
    return { maximum: 1, ticks: [0, 1] };
  }

  const step = niceStep(maxValue / 5);
  const maximum = Math.ceil(maxValue / step) * step;
  const ticks = [];

  for (let value = 0; value <= maximum + step / 2; value += step) {
    ticks.push(value);
  }

  return { maximum, ticks };
}

function rangeScale(minValue, maxValue, targetTicks = 5) {
  if (!Number.isFinite(minValue) || !Number.isFinite(maxValue)) {
    return { minimum: 0, maximum: 1, ticks: [0, 1] };
  }

  if (minValue === maxValue) {
    minValue -= 1;
    maxValue += 1;
  }

  const step = niceStep((maxValue - minValue) / targetTicks);
  const firstTick = Math.ceil(minValue / step) * step;
  const ticks = [];

  for (let value = firstTick; value <= maxValue + step / 2; value += step) {
    ticks.push(value);
  }

  return { minimum: minValue, maximum: maxValue, ticks };
}

function barScale(maxValue) {
  if (!Number.isFinite(maxValue) || maxValue <= 0) {
    return { maximum: 1, ticks: [0, 1] };
  }

  const step = niceStep(maxValue / 4);
  const ticks = [];

  for (let value = 0; value <= maxValue; value += step) {
    ticks.push(value);
  }

  return { maximum: maxValue, ticks };
}

function createChartCanvas(container, mobileHeight, desktopHeight) {
  const width = Math.max(320, Math.round(container.clientWidth || 860));
  const height = width < 560 ? mobileHeight : desktopHeight;
  const svg = svgElement('svg', {
    viewBox: `0 0 ${width} ${height}`,
    'aria-hidden': 'true',
    focusable: 'false'
  });
  svg.style.width = '100%';
  svg.style.height = 'auto';
  return { width, height, svg };
}

function appendHoverPoints(svg, points, labelFor, radius = 7) {
  points.forEach(point => {
    const hit = svgElement('circle', {
      cx: point.x,
      cy: point.y,
      r: radius,
      fill: 'transparent',
      class: 'hover-hit',
      'pointer-events': 'all'
    });
    const title = svgElement('title');
    title.textContent = labelFor(point);
    hit.append(title);
    svg.append(hit);
  });
}

function barWidthForChart(chart, ratio = 0.7) {
  const dayWidth = (chart.width - chart.padding.left - chart.padding.right) /
    Math.max((chart.lastTime - chart.firstTime) / 86400000, 1);
  return Math.max(0.8, dayWidth * ratio);
}

function createTimeSeriesChart(container, options) {
  const { width, height, svg } = createChartCanvas(
    container,
    options.mobileHeight ?? 300,
    options.desktopHeight ?? 380
  );
  const padding = {
    top: options.top ?? 16,
    right: 18,
    bottom: 38,
    left: width < 560 ? 42 : 54
  };
  const usableWidth = width - padding.left - padding.right;
  const usableHeight = height - padding.top - padding.bottom;
  const firstTime = new Date(`${options.firstDate}T00:00:00`).getTime();
  const lastTime = new Date(`${options.lastDate}T00:00:00`).getTime();
  const xAtTime = timestamp => padding.left +
    ((timestamp - firstTime) / Math.max(lastTime - firstTime, 1)) * usableWidth;
  const xAt = value => xAtTime(new Date(`${value}T00:00:00`).getTime());
  const minimum = options.minimum ?? 0;
  const range = Math.max(options.maximum - minimum, 1);
  const yAt = value => padding.top + usableHeight -
    ((value - minimum) / range) * usableHeight;
  const baseline = padding.top + usableHeight;

  options.ticks.forEach(value => {
    const y = yAt(value);
    svg.append(svgElement('line', {
      x1: padding.left,
      y1: y,
      x2: width - padding.right,
      y2: y,
      class: 'chart-grid'
    }));
    appendText(svg, formatNumber(value, 0), {
      x: padding.left - 7,
      y: y + 4,
      'text-anchor': 'end',
      class: 'chart-axis-label'
    });
  });

  const tickCount = width < 560 ? 3 : 5;
  for (let index = 0; index < tickCount; index += 1) {
    const timestamp = firstTime + ((lastTime - firstTime) * index) / (tickCount - 1);
    const x = xAtTime(timestamp);
    svg.append(svgElement('line', {
      x1: x,
      y1: padding.top,
      x2: x,
      y2: baseline,
      class: 'chart-grid'
    }));
    appendText(svg, monthYearFormat.format(new Date(timestamp)), {
      x,
      y: height - 8,
      'text-anchor': 'middle',
      class: 'chart-axis-label'
    });
  }

  return { width, height, svg, padding, xAt, xAtTime, yAt, baseline, firstTime, lastTime };
}

function renderLegend(container, groups) {
  container.replaceChildren();

  groups.forEach(group => {
    if (group.title) {
      const title = document.createElement('span');
      title.className = 'legend-title';
      title.textContent = group.title;
      container.append(title);
    }

    group.items.forEach(item => {
      const wrapper = document.createElement('span');
      wrapper.className = 'legend-item';
      const swatch = document.createElement('span');

      if (item.shape === 'square') {
        swatch.className = 'legend-swatch';
        swatch.style.backgroundColor = item.color;
      } else {
        swatch.className = item.threshold
          ? 'legend-threshold'
          : `legend-line${item.dashed ? ' legend-line--dashed' : ''}`;
        swatch.style.color = item.color;
      }

      swatch.setAttribute('aria-hidden', 'true');
      wrapper.append(swatch, document.createTextNode(item.label));
      container.append(wrapper);
    });
  });
}

function renderAgeLegend(container, groups) {
  renderLegend(container, [{
    items: groups.map((group, index) => ({
      label: group,
      color: AGE_LINE_COLORS[index % AGE_LINE_COLORS.length],
      shape: 'square'
    }))
  }]);
}

function renderAgeLineChart(container, model, title) {
  container.replaceChildren();

  if (!model.rows.length || !model.grupos.length) {
    container.textContent = 'No hay datos disponibles para este periodo.';
    return;
  }

  const maximumValue = Math.max(...model.rows.flatMap(row => row.valores));
  const scale = niceScale(maximumValue);
  const { width, svg, padding, xAt, yAt } = createTimeSeriesChart(container, {
    firstDate: model.rows[0].fecha,
    lastDate: model.rows.at(-1).fecha,
    maximum: scale.maximum,
    ticks: scale.ticks
  });

  const thresholdY = yAt(250);
  svg.append(svgElement('line', {
    x1: padding.left,
    y1: thresholdY,
    x2: width - padding.right,
    y2: thresholdY,
    class: 'chart-threshold'
  }));
  appendText(svg, '250', {
    x: width - padding.right,
    y: thresholdY - 5,
    'text-anchor': 'end',
    class: 'chart-threshold-label'
  });

  model.grupos.forEach((group, groupIndex) => {
    const color = AGE_LINE_COLORS[groupIndex % AGE_LINE_COLORS.length];
    const path = model.rows.map((row, index) => {
      const x = xAt(row.fecha);
      const y = yAt(row.valores[groupIndex] ?? 0);
      return `${index ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`;
    }).join(' ');
    const line = svgElement('path', { d: path, class: 'age-line', stroke: color });
    const lineTitle = svgElement('title');
    lineTitle.textContent = `${group}: ${title}`;
    line.append(lineTitle);
    svg.append(line);

    const pointStep = Math.max(1, Math.ceil(model.rows.length / (width < 560 ? 8 : 12)));
    model.rows.forEach((row, index) => {
      if (index % pointStep !== 0 && index !== model.rows.length - 1) return;
      const point = svgElement('circle', {
        cx: xAt(row.fecha),
        cy: yAt(row.valores[groupIndex] ?? 0),
        r: 2.2,
        fill: color
      });
      const pointTitle = svgElement('title');
      pointTitle.textContent = `${formatDate(row.fecha)} · ${group}: ${formatNumber(row.valores[groupIndex])}`;
      point.append(pointTitle);
      svg.append(point);
    });

    appendHoverPoints(
      svg,
      model.rows.map(row => ({
        x: xAt(row.fecha),
        y: yAt(row.valores[groupIndex] ?? 0),
        row
      })),
      point => `${formatDate(point.row.fecha)} · ${group}: ${formatNumber(point.row.valores[groupIndex])}`,
      6
    );
  });

  container.append(svg);
}

function renderAgeBars(container, metric, rows, maximum) {
  const width = Math.max(200, Math.round(container.clientWidth || 260));
  const rowHeight = width < 260 ? 13 : 14;
  const padding = {
    top: 8,
    right: width < 260 ? 42 : 48,
    bottom: 24,
    left: width < 260 ? 84 : 100
  };
  const usableWidth = Math.max(30, width - padding.left - padding.right);
  const usableHeight = rows.length * rowHeight;
  const height = padding.top + usableHeight + padding.bottom;
  const svg = svgElement('svg', {
    viewBox: `0 0 ${width} ${height}`,
    'aria-hidden': 'true',
    focusable: 'false'
  });
  svg.style.width = '100%';
  svg.style.height = 'auto';

  for (let value = 0; value <= maximum; value += 10) {
    const x = padding.left + (value / maximum) * usableWidth;
    svg.append(svgElement('line', {
      x1: x,
      y1: padding.top,
      x2: x,
      y2: padding.top + usableHeight,
      class: 'chart-grid'
    }));
    appendText(svg, `${formatNumber(value, 0)}%`, {
      x,
      y: height - 6,
      'text-anchor': 'middle',
      class: 'chart-axis-label'
    });
  }

  rows.forEach((row, index) => {
    const value = row[metric.key] ?? 0;
    const y = padding.top + (rows.length - 1 - index) * rowHeight;
    const barWidth = Math.max(0, (value / maximum) * usableWidth);
    const bar = svgElement('rect', {
      x: padding.left,
      y: y + 1.5,
      width: barWidth,
      height: rowHeight - 3,
      rx: Math.min(3, barWidth / 2),
      fill: metric.color,
      class: 'age-bar'
    });
    const title = svgElement('title');
    title.textContent = `${row.edad}: ${formatPercent(value)}`;
    bar.append(title);
    svg.append(bar);
    appendText(svg, formatPercent(value), {
      x: padding.left + barWidth + 3,
      y: y + rowHeight * 0.72,
      class: 'age-bar-label'
    });
    appendText(svg, row.edad, {
      x: padding.left - 5,
      y: y + rowHeight * 0.72,
      'text-anchor': 'end',
      class: 'age-axis-label'
    });
  });

  container.append(svg);
}

function renderAgeFacetChart(container, series, rows, maximum) {
  container.replaceChildren();

  if (!rows.length) {
    container.textContent = 'No hay datos disponibles para este periodo.';
    return;
  }

  const wrapper = document.createElement('div');
  wrapper.className = 'age-facets';
  const facets = series.map(metric => {
    const facet = document.createElement('section');
    facet.className = 'age-facet';
    const heading = document.createElement('h4');
    heading.textContent = metric.label;
    const plot = document.createElement('div');
    plot.className = 'age-facet-plot';
    plot.setAttribute('role', 'img');
    plot.setAttribute('aria-label', `${metric.label} por tramo de edad`);
    facet.append(heading, plot);
    wrapper.append(facet);
    return { metric, plot };
  });

  container.append(wrapper);
  facets.forEach(({ metric, plot }) => renderAgeBars(plot, metric, rows, maximum));
}

function renderAgeIncidenceTable(headSelector, bodySelector, model) {
  const head = $(headSelector);
  head.replaceChildren();
  const dateHeader = document.createElement('th');
  dateHeader.scope = 'col';
  dateHeader.textContent = 'Fecha';
  head.append(dateHeader);
  model.grupos.forEach(group => {
    const groupHeader = document.createElement('th');
    groupHeader.scope = 'col';
    groupHeader.textContent = group;
    head.append(groupHeader);
  });

  $(bodySelector).innerHTML = model.rows.map(row => `
    <tr>
      <td>${formatDate(row.fecha)}</td>
      ${row.valores.map(value => `<td>${formatNumber(value)}</td>`).join('')}
    </tr>
  `).join('');
}

function renderAgeMetricTable(bodySelector, rows, series) {
  $(bodySelector).innerHTML = rows.map(row => `
    <tr>
      <td>${row.edad}</td>
      ${series.map(metric => `<td>${formatPercent(row[metric.key])}</td>`).join('')}
    </tr>
  `).join('');
}

function renderAgeGroups() {
  const distribution = createAgeDistributionModel(state.ageDistribution);
  const hospitalisation = createAgeHospitalisationModel(state.ageDistribution);
  const andalucia = createAgeIncidenceModel(
    state.ageIncidence.andalucia,
    state.ageIncidence.grupos,
    AGE_START_DATE
  );
  const malaga = createAgeIncidenceModel(
    state.ageIncidence.malaga,
    state.ageIncidence.grupos,
    AGE_START_DATE
  );

  renderAgeLegend($('#age-andalucia-legend'), andalucia.grupos);
  renderAgeLegend($('#age-malaga-legend'), malaga.grupos);
  $('#age-andalucia-subtitle').textContent = `A partir del 15 de diciembre. Actualizado el día: ${andalucia.latestDate}.`;
  $('#age-malaga-subtitle').textContent = `A partir del 15 de diciembre. Actualizado el día: ${malaga.latestDate}.`;
  renderAgeLineChart(
    $('#age-andalucia-chart'),
    andalucia,
    'Incidencia acumulada por tramos de edad en Andalucía'
  );
  renderAgeLineChart(
    $('#age-malaga-chart'),
    malaga,
    'Incidencia acumulada por tramos de edad en Málaga'
  );
  renderAgeIncidenceTable('#age-andalucia-head', '#age-andalucia-data', andalucia);
  renderAgeIncidenceTable('#age-malaga-head', '#age-malaga-data', malaga);
  renderAgeFacetChart(
    $('#age-distribution-chart'),
    AGE_DISTRIBUTION_SERIES,
    distribution,
    30
  );
  renderAgeFacetChart(
    $('#age-hospitalisation-chart'),
    AGE_HOSPITALISATION_SERIES,
    hospitalisation,
    50
  );
  renderAgeMetricTable(
    '#age-distribution-data',
    distribution,
    AGE_DISTRIBUTION_SERIES
  );
  renderAgeMetricTable(
    '#age-hospitalisation-data',
    hospitalisation,
    AGE_HOSPITALISATION_SERIES
  );
}

function renderCorrectedLineChart(container, rows, options) {
  container.replaceChildren();

  if (!rows.length) {
    container.textContent = 'No hay datos disponibles para este periodo.';
    return;
  }

  const maximumValue = Math.max(...rows.map(row => row.valor));
  const fallbackScale = niceScale(maximumValue);
  const scale = options.scale ?? fallbackScale;
  const firstDate = options.periods
    ? CORRECTED_PERIODS.firstStart
    : rows[0].fecha;
  const lastDate = options.periods
    ? addDays(rows.at(-1).fecha, CORRECTED_PERIODS.tailDays)
    : rows.at(-1).fecha;
  const { width, svg, padding, xAt, xAtTime, yAt, baseline, lastTime } =
    createTimeSeriesChart(container, {
      firstDate,
      lastDate,
      maximum: scale.maximum,
      ticks: scale.ticks,
      top: options.periods ? 30 : 16
    });

  const points = rows.map(row => ({
    x: xAt(row.fecha),
    y: yAt(row.valor),
    row
  }));

  if (options.fill) {
    const area = [
      `M${points[0].x.toFixed(2)},${baseline.toFixed(2)}`,
      ...points.map(point => `L${point.x.toFixed(2)},${point.y.toFixed(2)}`),
      `L${points.at(-1).x.toFixed(2)},${baseline.toFixed(2)}`,
      'Z'
    ].join(' ');
    svg.append(svgElement('path', { d: area, fill: options.color, class: 'series-area' }));
  }

  const line = points.map((point, index) =>
    `${index ? 'L' : 'M'}${point.x.toFixed(2)},${point.y.toFixed(2)}`
  ).join(' ');
  svg.append(svgElement('path', {
    d: line,
    class: 'series-line',
    stroke: options.color
  }));

  if (options.periods) {
    const periodY = yAt(CORRECTED_PERIODS.lineValue);
    const labelY = yAt(CORRECTED_PERIODS.labelValue);
    const secondStartTime = new Date(
      `${CORRECTED_PERIODS.secondStart}T00:00:00`
    ).getTime();

    svg.append(svgElement('line', {
      x1: xAt(CORRECTED_PERIODS.firstStart),
      y1: periodY,
      x2: xAt(CORRECTED_PERIODS.firstEnd),
      y2: periodY,
      stroke: '#7f7f7f',
      'stroke-width': 2.5
    }));
    svg.append(svgElement('line', {
      x1: xAt(CORRECTED_PERIODS.secondStart),
      y1: periodY,
      x2: xAt(lastDate),
      y2: periodY,
      stroke: '#333333',
      'stroke-width': 2.5
    }));
    appendText(svg, 'Periodo 1', {
      x: xAt(CORRECTED_PERIODS.firstLabel),
      y: labelY,
      'text-anchor': 'middle',
      class: 'series-period-label'
    });
    appendText(svg, 'Periodo 2', {
      x: xAtTime((secondStartTime + lastTime) / 2),
      y: labelY,
      'text-anchor': 'middle',
      class: 'series-period-label'
    });
  }

  const pointStep = Math.max(1, Math.ceil(rows.length / (width < 560 ? 8 : 12)));
  points.forEach((point, index) => {
    if (index % pointStep !== 0 && index !== points.length - 1) return;
    const marker = svgElement('circle', {
      cx: point.x,
      cy: point.y,
      r: 2.2,
      fill: options.color
    });
    const markerTitle = svgElement('title');
    markerTitle.textContent = `${formatDate(point.row.fecha)}: ${formatNumber(point.row.valor)}`;
    marker.append(markerTitle);
    svg.append(marker);
  });

  appendHoverPoints(
    svg,
    points,
    point => `${formatDate(point.row.fecha)}: ${formatNumber(point.row.valor)}`,
    7
  );

  container.append(svg);
}

function renderMonthlyDeathsChart(container, rows) {
  container.replaceChildren();

  if (!rows.length) {
    container.textContent = 'No hay datos disponibles para este periodo.';
    return;
  }

  const { width, height, svg } = createChartCanvas(container, 320, 360);
  const padding = {
    top: 24,
    right: 12,
    bottom: width < 560 ? 34 : 36,
    left: 42
  };
  const { maximum, ticks } = MONTHLY_DEATHS_SCALE;
  const usableWidth = width - padding.left - padding.right;
  const usableHeight = height - padding.top - padding.bottom;
  const barWidth = usableWidth / rows.length;
  const baseline = padding.top + usableHeight;
  const labelStep = Math.max(1, Math.ceil(rows.length / (width < 560 ? 7 : 11)));

  ticks.forEach(value => {
    const y = baseline - (value / maximum) * usableHeight;
    svg.append(svgElement('line', {
      x1: padding.left,
      y1: y,
      x2: width - padding.right,
      y2: y,
      class: 'chart-grid'
    }));
    appendText(svg, formatNumber(value, 0), {
      x: padding.left - 7,
      y: y + 4,
      'text-anchor': 'end',
      class: 'chart-axis-label'
    });
  });

  rows.forEach((row, index) => {
    const barHeight = (row.total / maximum) * usableHeight;
    const x = padding.left + index * barWidth;
    const barX = x + barWidth * 0.1;
    const barY = baseline - barHeight;
    const bar = svgElement('rect', {
      x: barX,
      y: barY,
      width: barWidth * 0.8,
      height: barHeight,
      rx: Math.min(4, Math.max(1, barWidth * 0.4)),
      fill: '#915A5A',
      class: 'series-bar'
    });
    const title = svgElement('title');
    title.textContent = `${row.etiqueta}: ${formatNumber(row.total)} fallecidos`;
    bar.append(title);
    svg.append(bar);
    const labelX = x + barWidth / 2;
    appendText(svg, formatNumber(row.total, 0), {
      x: labelX,
      y: barY - 4,
      'text-anchor': 'middle',
      class: 'series-bar-label'
    });
    if (index % labelStep === 0 || index === rows.length - 1) {
      const [year, month] = row.etiqueta.split('-');
      const label = monthYearFormat.format(new Date(
        `${year}-${month.padStart(2, '0')}-01T00:00:00`
      ));
      appendText(svg, label, {
        x: labelX,
        y: height - 9,
        'text-anchor': 'middle',
        class: 'series-axis-label'
      });
    }
  });

  container.append(svg);
}

function currentCorrectedSeriesModel() {
  return state.correctedSeries
    ? createCorrectedSeriesModel(state.correctedSeries)
    : null;
}

function renderDailySeriesTable(bodySelector, rows) {
  $(bodySelector).innerHTML = rows.map(row => `
    <tr><td>${formatDate(row.fecha)}</td><td>${formatNumber(row.valor)}</td></tr>
  `).join('');
}

function renderMonthlyDeathsTable(rows) {
  $('#monthly-deaths-data').innerHTML = rows.map(row => `
    <tr><td>${row.etiqueta}</td><td>${formatNumber(row.total)}</td></tr>
  `).join('');
}

function showCorrectedSeriesError() {
  const message = 'No se han podido cargar los datos de la serie corregida.';
  ['#corrected-positives-chart', '#corrected-deaths-chart', '#monthly-deaths-chart']
    .forEach(selector => {
      $(selector).textContent = message;
    });
}

function renderCorrectedSeriesCharts(model = currentCorrectedSeriesModel()) {
  if (!model) {
    showCorrectedSeriesError();
    return;
  }

  const subtitle = `Actualizado a fecha de ${model.latestDate}.`;
  $('#corrected-positives-subtitle').textContent = subtitle;
  $('#corrected-deaths-subtitle').textContent = subtitle;
  $('#monthly-deaths-subtitle').textContent = subtitle;

  renderCorrectedLineChart($('#corrected-positives-chart'), model.positivos, {
    color: '#ffc563',
    scale: CORRECTED_POSITIVES_SCALE,
    periods: true
  });
  renderCorrectedLineChart($('#corrected-deaths-chart'), model.fallecidos, {
    color: '#915A5A',
    fill: true
  });
  renderMonthlyDeathsChart($('#monthly-deaths-chart'), model.fallecidos_mes);
}

function renderCorrectedSeriesTables(model = currentCorrectedSeriesModel()) {
  if (!model) return;

  renderDailySeriesTable('#corrected-positives-data', model.positivos);
  renderDailySeriesTable('#corrected-deaths-data', model.fallecidos);
  renderMonthlyDeathsTable(model.fallecidos_mes);
}

function renderCorrectedSeries() {
  const model = currentCorrectedSeriesModel();
  if (!model) {
    showCorrectedSeriesError();
    return;
  }

  renderCorrectedSeriesCharts(model);
  renderCorrectedSeriesTables(model);
}

function renderActiveSummaryView({ chartsOnly = false } = {}) {
  const activeView = document.querySelector('#summary-section .summary-view.is-active')?.id;

  if (activeView === 'incidence-two-view') {
    renderIncidenceTwo();
  } else if (activeView === 'age-groups-view') {
    renderAgeGroups();
  } else if (activeView === 'corrected-series-view') {
    if (chartsOnly) renderCorrectedSeriesCharts();
    else renderCorrectedSeries();
  }
}

function renderHospitalAdmissionsChart(container, rows) {
  container.replaceChildren();

  if (!rows.length) {
    container.textContent = 'No hay datos disponibles para este periodo.';
    return;
  }

  const scale = barScale(Math.max(...rows.map(row => row.total)));
  const {
    width,
    height,
    svg,
    padding,
    xAt,
    yAt,
    baseline,
    firstTime,
    lastTime
  } = createTimeSeriesChart(container, {
    firstDate: rows[0].fecha,
    lastDate: rows.at(-1).fecha,
    maximum: scale.maximum,
    ticks: scale.ticks
  });
  const barWidth = barWidthForChart({ width, padding, firstTime, lastTime });

  rows.forEach(row => {
    const center = xAt(row.fecha);
    const totalHeight = baseline - yAt(row.total);
    const totalBar = svgElement('rect', {
      x: center - barWidth / 2,
      y: yAt(row.total),
      width: barWidth,
      height: totalHeight,
      rx: Math.min(2, barWidth / 2),
      fill: '#e1cef1',
      class: 'hospital-bar-total'
    });
    const totalTitle = svgElement('title');
    totalTitle.textContent = `${formatDate(row.fecha)}: ${formatNumber(row.total)} ingresados, ${formatNumber(row.uci)} en UCI`;
    totalBar.append(totalTitle);
    svg.append(totalBar);

    const icuHeight = baseline - yAt(row.uci);
    const icuBar = svgElement('rect', {
      x: center - barWidth / 2,
      y: yAt(row.uci),
      width: barWidth,
      height: icuHeight,
      rx: Math.min(2, barWidth / 2),
      fill: '#8a61ad',
      class: 'hospital-bar-uci'
    });
    const icuTitle = svgElement('title');
    icuTitle.textContent = `${formatDate(row.fecha)}: ${formatNumber(row.uci)} en UCI`;
    icuBar.append(icuTitle);
    svg.append(icuBar);
  });

  appendText(svg, 'Ingresados', {
    x: 12,
    y: padding.top + (height - padding.top - padding.bottom) / 2,
    transform: `rotate(-90 12 ${padding.top + (height - padding.top - padding.bottom) / 2})`,
    'text-anchor': 'middle',
    class: 'chart-axis-label'
  });

  container.append(svg);
}

function thresholdLines(svg, chart, thresholds = []) {
  return thresholds.map(threshold => {
    const y = chart.yAt(threshold.value);
    const line = svgElement('line', {
      x1: chart.padding.left,
      y1: y,
      x2: chart.width - chart.padding.right,
      y2: y,
      stroke: threshold.color,
      'stroke-width': 1.2,
      'stroke-dasharray': '7 5',
      class: 'chart-threshold-line'
    });
    const title = svgElement('title');
    title.textContent = `Umbral ${formatNumber(threshold.value, 0)}`;
    line.append(title);
    return line;
  });
}

function renderHospitalLineChart(container, rows, options) {
  container.replaceChildren();

  if (!rows.length) {
    container.textContent = 'No hay datos disponibles para este periodo.';
    return;
  }

  const {
    width,
    svg,
    padding,
    xAt,
    yAt
  } = createTimeSeriesChart(container, {
    firstDate: rows[0].fecha,
    lastDate: rows.at(-1).fecha,
    minimum: options.scale.minimum ?? 0,
    maximum: options.scale.maximum,
    ticks: options.scale.ticks
  });

  const overlays = thresholdLines(svg, { width, padding, yAt }, options.thresholds);

  if (options.zeroLine) {
    const y = yAt(0);
    overlays.push(svgElement('line', {
      x1: padding.left,
      y1: y,
      x2: width - padding.right,
      y2: y,
      stroke: '#172b32',
      'stroke-width': 1.2,
      'stroke-dasharray': '7 5',
      class: 'chart-threshold-line'
    }));
  }

  const pointStep = Math.max(1, Math.ceil(rows.length / 16));
  options.series.forEach(series => {
    const points = rows
      .filter(row => row[series.key] !== null && row[series.key] !== undefined)
      .map(row => ({
        x: xAt(row.fecha),
        y: yAt(row[series.key]),
        row
      }))
      .filter(point => Number.isFinite(point.y));

    if (!points.length) return;

    const path = points.map((point, index) =>
      `${index ? 'L' : 'M'}${point.x.toFixed(2)},${point.y.toFixed(2)}`
    ).join(' ');
    const line = svgElement('path', {
      d: path,
      class: 'series-line',
      stroke: series.color
    });
    line.style.strokeWidth = `${series.width ?? 2.2}px`;
    if (series.dashed) line.setAttribute('stroke-dasharray', '7 5');
    const title = svgElement('title');
    title.textContent = series.label;
    line.append(title);
    svg.append(line);

    points.forEach((point, index) => {
      if (index % pointStep !== 0 && index !== points.length - 1) return;
      const marker = svgElement('circle', {
        cx: point.x,
        cy: point.y,
        r: 2.2,
        fill: series.color
      });
      const markerTitle = svgElement('title');
      markerTitle.textContent = `${formatDate(point.row.fecha)}: ${formatNumber(point.row[series.key], 2)} %`;
      marker.append(markerTitle);
      svg.append(marker);
    });

    appendHoverPoints(
      svg,
      points,
      point => `${formatDate(point.row.fecha)} · ${series.label}: ${formatNumber(point.row[series.key], 2)} %`,
      6
    );
  });

  overlays.forEach(line => svg.append(line));
  container.append(svg);
}

function currentHospitalModel() {
  return Array.isArray(state.hospitalRows)
    ? createHospitalModel(state.hospitalRows)
    : null;
}

function showHospitalError() {
  const message = 'No se han podido cargar los datos hospitalarios.';
  ['#hospital-admissions-chart', '#hospital-occupancy-chart', '#hospital-icu-chart', '#hospital-weekly-chart']
    .forEach(selector => {
      $(selector).textContent = message;
    });
  $('#hospital-table-body').innerHTML = `<tr><td colspan="4">${message}</td></tr>`;
}

function renderHospitalOccupancy(model = currentHospitalModel()) {
  if (!model) {
    showHospitalError();
    return;
  }

  renderLegend($('#hospital-admissions-legend'), [{
    items: [{ label: 'UCI', color: '#8a61ad' }]
  }]);
  renderLegend($('#hospital-occupancy-legend'), [
    {
      title: 'Camas',
      items: [
        { label: 'Actuales', color: '#e1cef1' },
        { label: 'Anteriores', color: 'grey', dashed: true }
      ]
    },
    {
      title: 'Umbrales',
      items: HOSPITAL_THRESHOLDS.occupancy.map(threshold => ({
        label: `${formatNumber(threshold.value, 0)} %`,
        color: threshold.color,
        threshold: true
      }))
    }
  ]);
  renderLegend($('#hospital-icu-legend'), [
    {
      title: 'Camas',
      items: [
        { label: 'Actuales', color: '#8a61ad' },
        { label: 'Anteriores', color: 'grey', dashed: true }
      ]
    },
    {
      title: 'Umbrales',
      items: HOSPITAL_THRESHOLDS.icu.map(threshold => ({
        label: `${formatNumber(threshold.value, 0)} %`,
        color: threshold.color,
        threshold: true
      }))
    }
  ]);
  renderLegend($('#hospital-weekly-legend'), [{
    items: [
      { label: 'Variación semanal', color: '#e1cef1' },
      { label: '0 %', color: '#172b32', threshold: true }
    ]
  }]);

  renderHospitalAdmissionsChart($('#hospital-admissions-chart'), model.rows);
  renderHospitalLineChart($('#hospital-occupancy-chart'), model.rows, {
    scale: HOSPITAL_OCCUPANCY_SCALE,
    thresholds: HOSPITAL_THRESHOLDS.occupancy,
    series: [
      {
        key: 'ocupacion_hospitalizados',
        label: 'Actuales',
        color: '#e1cef1',
        width: 2.4
      },
      {
        key: 'ocupacion_hospitalizados_anterior',
        label: 'Anteriores',
        color: 'grey',
        width: 1.6,
        dashed: true
      }
    ]
  });
  renderHospitalLineChart($('#hospital-icu-chart'), model.rows, {
    scale: HOSPITAL_OCCUPANCY_SCALE,
    thresholds: HOSPITAL_THRESHOLDS.icu,
    series: [
      {
        key: 'ocupacion_uci',
        label: 'Actuales',
        color: '#8a61ad',
        width: 2.4
      },
      {
        key: 'ocupacion_uci_anterior',
        label: 'Anteriores',
        color: 'grey',
        width: 1.6,
        dashed: true
      }
    ]
  });

  if (model.weekly.length) {
    const weeklyMinimum = Math.min(...model.weekly.map(row => row.semanal));
    const weeklyMaximum = Math.max(...model.weekly.map(row => row.semanal));
    renderHospitalLineChart($('#hospital-weekly-chart'), model.rows, {
      scale: rangeScale(weeklyMinimum, weeklyMaximum),
      zeroLine: true,
      series: [
        {
          key: 'semanal',
          label: 'Variación semanal',
          color: '#e1cef1'
        }
      ]
    });
  } else {
    $('#hospital-weekly-chart').textContent = 'No hay datos disponibles para este periodo.';
  }
}

function renderHospitalTable() {
  if (!Array.isArray(state.hospitalRows)) {
    showHospitalError();
    return;
  }

  const model = createHospitalTableModel(state.hospitalRows, {
    ...state.hospitalTable,
    searchText: row => [
      row.fecha,
      formatDate(row.fecha),
      row.total,
      row.uci,
      row.hospitalizados
    ].join(' ')
  });

  $('#hospital-table-body').innerHTML = model.rows.length
    ? model.rows.map(row => `
      <tr>
        <td>${formatDate(row.fecha)}</td>
        <td>${formatNumber(row.total)}</td>
        <td>${formatNumber(row.uci)}</td>
        <td>${formatNumber(row.hospitalizados)}</td>
      </tr>
    `).join('')
    : '<tr><td colspan="4">No hay registros que coincidan con la búsqueda.</td></tr>';
  $('#hospital-table-count').textContent = model.totalRows
    ? `${model.totalRows} ${model.totalRows === 1 ? 'registro' : 'registros'} · mostrando ${model.start}–${model.end}`
    : '0 registros';
  $('#hospital-table-page-info').textContent = `Página ${model.page} de ${model.pageCount}`;
  $('#hospital-table-prev').disabled = model.page <= 1;
  $('#hospital-table-next').disabled = model.page >= model.pageCount;

  document.querySelectorAll('#hospital-table .sort-button[data-sort-key]').forEach(button => {
    const header = button.closest('th');
    if (button.dataset.sortKey === state.hospitalTable.sortKey) {
      header.setAttribute(
        'aria-sort',
        state.hospitalTable.sortDirection === 'asc' ? 'ascending' : 'descending'
      );
    } else {
      header.removeAttribute('aria-sort');
    }
  });
}

function renderActiveHospitalsView({ chartsOnly = false } = {}) {
  if (!$('#hospital-occupancy-view').hidden) {
    renderHospitalOccupancy();
  }
  if (!chartsOnly && !$('#hospital-table-view').hidden) {
    renderHospitalTable();
  }
}

function renderActivePrimaryView({ chartsOnly = false } = {}) {
  if (!$('#summary-section').hidden) {
    renderActiveSummaryView({ chartsOnly });
  }
  if (!$('#hospitals-section').hidden) {
    renderActiveHospitalsView({ chartsOnly });
  }
  if (!$('#municipalities-section').hidden) {
    renderActiveMunicipalitiesView({ chartsOnly });
  }
  if (!$('#districts-section').hidden) {
    renderActiveDistrictsView({ chartsOnly });
  }
  if (!$('#vaccines-section').hidden) {
    renderActiveVaccinesView({ chartsOnly });
  }
}

function setupPrimaryTabs() {
  const tabs = [...document.querySelectorAll('.primary-tab[data-primary-view]')];
  const activate = tab => {
    tabs.forEach(button => {
      const active = button === tab;
      button.classList.toggle('is-active', active);
      if (active) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
    document.querySelectorAll('.dashboard-section').forEach(section => {
      section.hidden = section.id !== tab.dataset.primaryView;
    });
    $('#view-announcement').textContent =
      `Sección ${tab.textContent.trim()} seleccionada.`;
    renderActivePrimaryView();
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activate(tab));
    tab.addEventListener('keydown', event => {
      let nextIndex = null;
      if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = tabs.length - 1;
      if (nextIndex === null) return;

      event.preventDefault();
      tabs[nextIndex].focus();
      activate(tabs[nextIndex]);
    });
  });
}

function setupHospitals() {
  $('#hospital-table-search').addEventListener('input', event => {
    state.hospitalTable.search = event.target.value;
    state.hospitalTable.page = 1;
    renderHospitalTable();
  });

  $('#hospital-table-page-size').addEventListener('change', event => {
    state.hospitalTable.pageSize = Number(event.target.value);
    state.hospitalTable.page = 1;
    renderHospitalTable();
  });

  $('#hospital-table-prev').addEventListener('click', () => {
    state.hospitalTable.page = Math.max(1, state.hospitalTable.page - 1);
    renderHospitalTable();
  });

  $('#hospital-table-next').addEventListener('click', () => {
    state.hospitalTable.page += 1;
    renderHospitalTable();
  });

  document.querySelectorAll('#hospital-table .sort-button[data-sort-key]').forEach(button => {
    button.addEventListener('click', () => {
      const key = button.dataset.sortKey;
      if (state.hospitalTable.sortKey === key) {
        state.hospitalTable.sortDirection =
          state.hospitalTable.sortDirection === 'asc' ? 'desc' : 'asc';
      } else {
        state.hospitalTable.sortKey = key;
        state.hospitalTable.sortDirection = 'asc';
      }
      state.hospitalTable.page = 1;
      renderHospitalTable();
    });
  });

  setupSubTabs({
    tabSelector: '.summary-tab[data-hospital-view]',
    viewSelector: '#hospitals-section .summary-view',
    dataKey: 'hospitalView',
    onRender: () => renderActiveHospitalsView()
  });
}

function setupMunicipalities() {
  const options = municipalityOptions(state.rows);
  const select = $('#municipality-select');

  select.replaceChildren(...options.map(option => new Option(option, option)));
  state.municipality = options[MUNICIPALITY_INITIAL_POSITION - 1] ?? options[0] ?? '';
  select.value = state.municipality;
  select.addEventListener('change', event => {
    state.municipality = event.target.value;
    renderActiveMunicipalitiesView();
  });
}

function currentMunicipalityModel() {
  return state.municipality
    ? createMunicipalityModel(
      state.rows,
      state.seniorRows,
      state.municipality,
      state.date
    )
    : null;
}

function showMunicipalityEmpty() {
  const message = 'No hay datos disponibles para la selección.';
  $('#municipality-table-subtitle').textContent = message;
  $('#municipality-table-body').innerHTML = `<tr><td colspan="8">${message}</td></tr>`;
  ['#municipality-cases-chart', '#municipality-deaths-chart', '#municipality-active-chart', '#municipality-incidence-chart']
    .forEach(selector => {
      $(selector).textContent = message;
    });
}

function renderSituationTable(bodySelector, subtitleSelector, model) {
  const row = model.latest;
  if (!row) {
    $(subtitleSelector).textContent = 'No hay datos disponibles para la selección.';
    $(bodySelector).innerHTML = '<tr><td colspan="8">No hay datos disponibles para la selección.</td></tr>';
    return;
  }

  $(subtitleSelector).textContent = model.seniorRate &&
    model.seniorRate.fecha !== row.fecha
    ? `Situación a fecha de ${formatDate(row.fecha)}. IA de mayores a fecha de ${formatDate(model.seniorRate.fecha)}.`
    : `Situación a fecha de ${formatDate(row.fecha)}.`;
  $(bodySelector).innerHTML = `
    <tr>
      <td>${row.territorio}</td>
      <td>${row.distrito}</td>
      <td>${metric(row.tasa_PDIA_14_dias, IA_14_THRESHOLDS, 2)}</td>
      <td>${metric(row.tasa_PDIA_7_dias, IA_7_THRESHOLDS, 2)}</td>
      <td>${metric(model.seniorRate?.tasa_PDIA_14_dias, SENIOR_IA_14_THRESHOLDS, 2)}</td>
      <td>${metric(model.seniorRate?.tasa_PDIA_7_dias, SENIOR_IA_7_THRESHOLDS, 2)}</td>
      <td>${metric(row.ocupacion_hospitalizados, HOSPITAL_OCCUPANCY_THRESHOLD_VALUES, 2)}</td>
      <td>${metric(row.ocupacion_UCI, HOSPITAL_ICU_THRESHOLD_VALUES, 2)}</td>
    </tr>
  `;
}

function renderMunicipalityBarsChart(container, rows, options) {
  container.replaceChildren();

  const points = rows.filter(row =>
    row[options.key] !== null && row[options.key] !== undefined
  );
  if (!points.length) {
    container.textContent = 'No hay datos disponibles para este periodo.';
    return;
  }

  const values = points.map(row => row[options.key]);
  const minimum = Math.min(...values);
  const maximum = Math.max(1, ...values);
  const scale = rangeScale(minimum, maximum);
  const {
    width,
    svg,
    padding,
    xAt,
    yAt,
    firstTime,
    lastTime
  } = createTimeSeriesChart(container, {
    firstDate: rows[0].fecha,
    lastDate: rows.at(-1).fecha,
    minimum: scale.minimum,
    maximum: scale.maximum,
    ticks: scale.ticks
  });
  const barWidth = barWidthForChart({ width, padding, firstTime, lastTime });
  const zeroY = yAt(minimum > 0 ? minimum : 0);

  points.forEach(row => {
    const value = row[options.key];
    const valueY = yAt(value);
    const bar = svgElement('rect', {
      x: xAt(row.fecha) - barWidth / 2,
      y: Math.min(zeroY, valueY),
      width: barWidth,
      height: Math.abs(zeroY - valueY),
      rx: Math.min(3, barWidth / 2),
      fill: options.color,
      class: 'municipality-bar'
    });
    const title = svgElement('title');
    title.textContent = `${formatDate(row.fecha)}: ${formatNumber(value)}`;
    bar.append(title);
    svg.append(bar);
  });

  container.append(svg);
}

function renderMunicipalityLineChart(container, rows, options) {
  container.replaceChildren();

  const values = rows
    .filter(row => row[options.key] !== null && row[options.key] !== undefined)
    .map(row => row[options.key]);
  if (!values.length) {
    container.textContent = 'No hay datos disponibles para este periodo.';
    return;
  }
  const maximum = Math.max(1, Math.max(...values) * 1.1);
  const scale = rangeScale(0, maximum);
  const {
    width,
    svg,
    padding,
    xAt,
    yAt
  } = createTimeSeriesChart(container, {
    firstDate: rows[0].fecha,
    lastDate: rows.at(-1).fecha,
    minimum: 0,
    maximum: scale.maximum,
    ticks: scale.ticks
  });
  const overlays = thresholdLines(svg, { width, padding, yAt }, options.thresholds);

  const pathPoints = rows
    .filter(row => row[options.key] !== null && row[options.key] !== undefined)
    .map(row => ({
      x: xAt(row.fecha),
      y: yAt(row[options.key]),
      row
    }));
  const path = pathPoints.map((point, index) =>
    `${index ? 'L' : 'M'}${point.x.toFixed(2)},${point.y.toFixed(2)}`
  ).join(' ');
  const area = [
    `M${pathPoints[0].x.toFixed(2)},${yAt(0).toFixed(2)}`,
    ...pathPoints.map(point => `L${point.x.toFixed(2)},${point.y.toFixed(2)}`),
    `L${pathPoints.at(-1).x.toFixed(2)},${yAt(0).toFixed(2)}`,
    'Z'
  ].join(' ');
  svg.append(svgElement('path', {
    d: area,
    fill: options.color,
    'fill-opacity': .09
  }));
  const line = svgElement('path', {
    d: path,
    class: 'series-line',
    stroke: options.color
  });
  line.style.strokeWidth = '2px';
  svg.append(line);

  const pointStep = Math.max(1, Math.ceil(pathPoints.length / 16));
  pathPoints.forEach((point, index) => {
    if (index % pointStep !== 0 && index !== pathPoints.length - 1) return;
    const marker = svgElement('circle', {
      cx: point.x,
      cy: point.y,
      r: 2.2,
      fill: options.color
    });
    const title = svgElement('title');
    title.textContent = `${formatDate(point.row.fecha)}: ${formatNumber(point.row[options.key], options.labelDigits ?? 1)}`;
    marker.append(title);
    svg.append(marker);
  });

  appendHoverPoints(
    svg,
    pathPoints,
    point => `${formatDate(point.row.fecha)}: ${formatNumber(point.row[options.key], options.labelDigits ?? 1)}`,
    6
  );

  overlays.forEach(overlay => svg.append(overlay));
  container.append(svg);
}

function renderMunicipalityCharts(model) {
  renderMunicipalityBarsChart($('#municipality-cases-chart'), model.rows, {
    key: 'casos_nuevos',
    color: '#ffc563'
  });
  renderMunicipalityBarsChart($('#municipality-deaths-chart'), model.rows, {
    key: 'fallecidos_nuevos',
    color: '#915A5A'
  });
  renderMunicipalityLineChart($('#municipality-active-chart'), model.rows, {
    key: 'activos',
    color: '#C8EB80',
    labelDigits: 0
  });
  renderMunicipalityLineChart($('#municipality-incidence-chart'), model.rows, {
    key: 'tasa_PDIA_14_dias',
    color: '#6c5f5f',
    labelDigits: 2,
    thresholds: MUNICIPALITY_IA_THRESHOLDS
  });
}

function renderActiveMunicipalitiesView({ chartsOnly = false } = {}) {
  const model = currentMunicipalityModel();
  if (!model || !model.latest) {
    showMunicipalityEmpty();
    return;
  }

  const territory = model.latest.territorio;
  $('#municipality-cases-title').textContent = `Casos reportados PDIA en ${territory}`;
  $('#municipality-deaths-title').textContent = `Nº de defunciones notificadas en ${territory}`;
  $('#municipality-active-title').textContent = `Nº de casos activos en ${territory}`;
  $('#municipality-incidence-title').textContent = `IA (14 d.) por cada 100000 hab. en ${territory}`;
  if (!chartsOnly) {
    renderSituationTable(
      '#municipality-table-body',
      '#municipality-table-subtitle',
      model
    );
  }
  renderMunicipalityCharts(model);
}

const HEATMAP_LEGEND_BREAKS = [0, 25, 50, 150, 250];

function setupDistricts() {
  const select = $('#district-select');
  select.replaceChildren(...EVOLUTION_DISTRICTS.map(option => new Option(option, option)));
  state.district = DISTRICT_INITIAL;
  select.value = state.district;
  select.addEventListener('change', event => {
    state.district = event.target.value;
    renderActiveDistrictsView();
  });

  setupSubTabs({
    tabSelector: '.summary-tab[data-district-view]',
    viewSelector: '#districts-section .summary-view',
    dataKey: 'districtView',
    onRender: () => renderActiveDistrictsView()
  });
}

function currentDistrictModel() {
  return state.district
    ? createDistrictModel(state.rows, state.seniorRows, state.district, state.date)
    : null;
}

function showDistrictEmpty() {
  const message = 'No hay datos disponibles para la selección.';
  $('#district-table-subtitle').textContent = message;
  $('#district-table-body').innerHTML = `<tr><td colspan="8">${message}</td></tr>`;
  $('#district-heatmap').textContent = message;
  $('#district-heatmap-legend').replaceChildren();
  ['#district-evolution-chart', '#district-senior-chart'].forEach(selector => {
    $(selector).textContent = message;
  });
  ['#district-evolution-legend', '#district-senior-legend'].forEach(selector => {
    $(selector).replaceChildren();
  });
}

function renderHeatmapLegend(container) {
  container.replaceChildren();
  const title = document.createElement('span');
  title.className = 'heatmap-legend-title';
  title.textContent = 'IA (14d.)';
  const scale = document.createElement('span');
  scale.className = 'heatmap-legend-scale';
  const bar = document.createElement('span');
  bar.className = 'heatmap-legend-bar';
  bar.style.background = `linear-gradient(90deg, ${HEATMAP_STOPS
    .map(stop => `${stop.color} ${(stop.value / 250) * 100}%`)
    .join(', ')})`;
  scale.append(bar);

  HEATMAP_LEGEND_BREAKS.forEach(value => {
    const tick = document.createElement('span');
    tick.className = 'heatmap-legend-tick';
    tick.style.left = `${(value / 250) * 100}%`;
    tick.textContent = formatNumber(value, 0);
    scale.append(tick);
  });

  container.append(title, scale);
}

function heatmapKey(municipality, date) {
  return `${municipality}|${date}`;
}

function renderDistrictHeatmap(container, model) {
  container.replaceChildren();

  if (!model.heatmapRows.length) {
    container.textContent = 'No hay datos disponibles para este distrito.';
    return;
  }

  const viewportWidth = container.parentElement?.clientWidth || container.clientWidth || 900;
  const width = Math.max(680, Math.round(viewportWidth));
  const rowHeight = 18;
  const padding = { top: 8, right: 12, bottom: 50, left: 145 };
  const usableWidth = width - padding.left - padding.right;
  const columnWidth = usableWidth / model.dates.length;
  const height = padding.top + model.municipalities.length * rowHeight + padding.bottom;
  const values = new Map(model.heatmapRows.map(row => [
    heatmapKey(row.territorio, row.fecha),
    row.tasa_PDIA_14_dias
  ]));
  const svg = svgElement('svg', {
    viewBox: `0 0 ${width} ${height}`,
    'aria-hidden': 'true',
    focusable: 'false'
  });
  svg.style.width = `${width}px`;
  svg.style.height = 'auto';

  model.municipalities.forEach((municipality, rowIndex) => {
    const y = padding.top + rowIndex * rowHeight;
    appendText(svg, municipality, {
      x: padding.left - 6,
      y: y + rowHeight * 0.72,
      'text-anchor': 'end',
      class: 'heatmap-axis-label'
    });

    model.dates.forEach((date, dateIndex) => {
      const value = values.get(heatmapKey(municipality, date));
      const cell = svgElement('rect', {
        x: padding.left + dateIndex * columnWidth,
        y,
        width: Math.ceil(columnWidth * 100) / 100 + 0.25,
        height: rowHeight + 0.25,
        fill: heatmapColor(value),
        class: 'heatmap-cell'
      });
      const title = svgElement('title');
      title.textContent = `${municipality} · ${formatDate(date)}: ${formatNumber(value, 2)}`;
      cell.append(title);
      svg.append(cell);
    });
  });

  const centerY = padding.top + (model.municipalities.length * rowHeight) / 2;
  appendText(svg, 'Municipios', {
    x: 12,
    y: centerY,
    transform: `rotate(-90 12 ${centerY})`,
    'text-anchor': 'middle',
    class: 'heatmap-axis-title'
  });

  const labelStep = Math.max(1, Math.ceil(model.dates.length / 10));
  model.dates.forEach((date, index) => {
    if (index % labelStep !== 0 && index !== model.dates.length - 1) return;
    const x = padding.left + index * columnWidth + columnWidth / 2;
    appendText(svg, monthYearFormat.format(new Date(`${date}T00:00:00`)), {
      x,
      y: height - 8,
      transform: `rotate(-60 ${x} ${height - 8})`,
      'text-anchor': 'end',
      class: 'heatmap-axis-label'
    });
  });

  container.append(svg);
}

function renderDistrictEvolutionChart(container, groups, options) {
  container.replaceChildren();

  const allDates = groups.flatMap(group => group.rows.map(row => row.fecha));
  if (!allDates.length) {
    container.textContent = 'No hay datos disponibles para este periodo.';
    return;
  }

  const maximumValue = Math.max(
    ...groups.flatMap(group => group.rows.map(row => row.tasa_PDIA_14_dias))
  );
  const scale = niceScale(maximumValue);
  const {
    width,
    svg,
    padding,
    xAt,
    yAt
  } = createTimeSeriesChart(container, {
    firstDate: allDates.reduce((min, date) => date < min ? date : min),
    lastDate: allDates.reduce((max, date) => date > max ? date : max),
    maximum: scale.maximum,
    ticks: scale.ticks
  });

  const threshold = svgElement('line', {
    x1: padding.left,
    y1: yAt(options.threshold),
    x2: width - padding.right,
    y2: yAt(options.threshold),
    stroke: '#172b32',
    'stroke-width': 1.2,
    'stroke-dasharray': '7 5',
    class: 'chart-threshold-line'
  });
  const thresholdTitle = svgElement('title');
  thresholdTitle.textContent = `Umbral ${formatNumber(options.threshold, 0)}`;
  threshold.append(thresholdTitle);
  svg.append(threshold);

  groups.forEach(group => {
    const color = DISTRICT_EVOLUTION_COLORS[group.name];
    const points = group.rows
      .filter(row => row.tasa_PDIA_14_dias !== null && row.tasa_PDIA_14_dias !== undefined)
      .map(row => ({
        x: xAt(row.fecha),
        y: yAt(row.tasa_PDIA_14_dias),
        row
      }));
    if (!points.length) return;

    const line = svgElement('path', {
      d: points.map((point, index) =>
        `${index ? 'L' : 'M'}${point.x.toFixed(2)},${point.y.toFixed(2)}`
      ).join(' '),
      class: 'series-line',
      stroke: color
    });
    line.style.strokeWidth = '2px';
    const lineTitle = svgElement('title');
    lineTitle.textContent = group.name;
    line.append(lineTitle);
    svg.append(line);

    const pointStep = Math.max(1, Math.ceil(points.length / 12));
    points.forEach((point, index) => {
      if (index % pointStep !== 0 && index !== points.length - 1) return;
      const marker = svgElement('circle', {
        cx: point.x,
        cy: point.y,
        r: 2.2,
        fill: color
      });
      const markerTitle = svgElement('title');
      markerTitle.textContent = `${group.name} · ${formatDate(point.row.fecha)}: ${formatNumber(point.row.tasa_PDIA_14_dias, 2)}`;
      marker.append(markerTitle);
      svg.append(marker);
    });

    appendHoverPoints(
      svg,
      points,
      point => `${group.name} · ${formatDate(point.row.fecha)}: ${formatNumber(point.row.tasa_PDIA_14_dias, 2)}`,
      6
    );
  });

  container.append(svg);
}

function renderDistrictEvolution() {
  const model = createDistrictEvolutionModel(state.rows, state.seniorRows);
  renderDistrictEvolutionChart($('#district-evolution-chart'), model.districts, {
    threshold: 250
  });
  renderDistrictEvolutionChart($('#district-senior-chart'), model.seniorDistricts, {
    threshold: 150
  });
  renderLegend($('#district-evolution-legend'), [{
    items: model.districts.map(district => ({
      label: district.name,
      color: DISTRICT_EVOLUTION_COLORS[district.name]
    }))
  }]);
  renderLegend($('#district-senior-legend'), [{
    items: model.seniorDistricts.map(district => ({
      label: district.name,
      color: DISTRICT_EVOLUTION_COLORS[district.name]
    }))
  }]);
}

function renderActiveDistrictsView({ chartsOnly = false } = {}) {
  const model = currentDistrictModel();
  if (!model || !model.latest) {
    showDistrictEmpty();
    return;
  }

  $('#district-heatmap-title').textContent =
    `Incidencia Acumulada a 14 días en los municipios de ${state.district}`;

  if (!$('#district-overview-view').hidden) {
    if (!chartsOnly) {
      renderSituationTable(
        '#district-table-body',
        '#district-table-subtitle',
        model
      );
    }
    renderDistrictHeatmap($('#district-heatmap'), model);
    renderHeatmapLegend($('#district-heatmap-legend'));
  } else if (!$('#district-evolution-view').hidden) {
    renderDistrictEvolution();
  }
}

function donutPoint(centerX, centerY, radius, angle) {
  const radians = (angle - 90) * Math.PI / 180;
  return [
    centerX + radius * Math.cos(radians),
    centerY + radius * Math.sin(radians)
  ];
}

function donutSegmentPath(centerX, centerY, innerRadius, outerRadius, startAngle, endAngle) {
  const [outerStartX, outerStartY] = donutPoint(centerX, centerY, outerRadius, startAngle);
  const [outerEndX, outerEndY] = donutPoint(centerX, centerY, outerRadius, endAngle);
  const [innerEndX, innerEndY] = donutPoint(centerX, centerY, innerRadius, endAngle);
  const [innerStartX, innerStartY] = donutPoint(centerX, centerY, innerRadius, startAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;

  return [
    `M${outerStartX.toFixed(2)},${outerStartY.toFixed(2)}`,
    `A${outerRadius},${outerRadius} 0 ${largeArc} 1 ${outerEndX.toFixed(2)},${outerEndY.toFixed(2)}`,
    `L${innerEndX.toFixed(2)},${innerEndY.toFixed(2)}`,
    `A${innerRadius},${innerRadius} 0 ${largeArc} 0 ${innerStartX.toFixed(2)},${innerStartY.toFixed(2)}`,
    'Z'
  ].join(' ');
}

function renderVaccineDonut(container, percentage, color) {
  container.replaceChildren();

  const value = Number.isFinite(percentage)
    ? Math.max(0, Math.min(100, percentage))
    : 0;
  const remaining = 100 - value;
  const size = Math.max(220, Math.min(300, Math.round(container.clientWidth || 260)));
  const center = size / 2;
  const outerRadius = size * 0.43;
  const innerRadius = size * 0.25;
  const svg = svgElement('svg', {
    viewBox: `0 0 ${size} ${size}`,
    'aria-hidden': 'true',
    focusable: 'false'
  });
  svg.style.width = '100%';
  svg.style.height = 'auto';
  const remainingAngle = remaining / 100 * 360;

  if (remaining >= 100) {
    const circle = svgElement('circle', {
      cx: center,
      cy: center,
      r: (outerRadius + innerRadius) / 2,
      fill: 'none',
      stroke: VACCINE_COLORS.rest,
      'stroke-width': outerRadius - innerRadius
    });
    const title = svgElement('title');
    title.textContent = `Resto: ${formatNumber(remaining, 2)} %`;
    circle.append(title);
    svg.append(circle);
  } else if (value >= 100) {
    const circle = svgElement('circle', {
      cx: center,
      cy: center,
      r: (outerRadius + innerRadius) / 2,
      fill: 'none',
      stroke: color,
      'stroke-width': outerRadius - innerRadius
    });
    const title = svgElement('title');
    title.textContent = `Vacunados: ${formatNumber(value, 2)} %`;
    circle.append(title);
    svg.append(circle);
  } else {
    const remainingPath = svgElement('path', {
      d: donutSegmentPath(center, center, innerRadius, outerRadius, 0, remainingAngle),
      fill: VACCINE_COLORS.rest,
      stroke: 'white',
      'stroke-width': 2
    });
    const remainingTitle = svgElement('title');
    remainingTitle.textContent = `Resto: ${formatNumber(remaining, 2)} %`;
    remainingPath.append(remainingTitle);
    svg.append(remainingPath);

    const valuePath = svgElement('path', {
      d: donutSegmentPath(center, center, innerRadius, outerRadius, remainingAngle, 360),
      fill: color,
      stroke: 'white',
      'stroke-width': 2
    });
    const valueTitle = svgElement('title');
    valueTitle.textContent = `Vacunados: ${formatNumber(value, 2)} %`;
    valuePath.append(valueTitle);
    svg.append(valuePath);
  }

  container.append(svg);
}

function renderVaccinationDonuts(prefix, rows, region, fullPopulation = null) {
  const model = createVaccinationModel(rows);
  if (!model.latest) {
    showVaccinesError();
    return;
  }

  const latest = model.latest;
  const population = formatNumber(latest.poblacion, 0);
  const fullPopulationLabel = fullPopulation
    ? formatNumber(fullPopulation, 0)
    : population;
  $(`#vaccines-${prefix}-first-subtitle`).textContent =
    `En ${region}. Población total: ${population}. Actualizado a fecha de ${latest.fecha}.`;
  $(`#vaccines-${prefix}-full-subtitle`).textContent =
    `En ${region}. Población total: ${fullPopulationLabel}. Actualizado a fecha de ${latest.fecha}.`;
  renderVaccineDonut(
    $(`#vaccines-${prefix}-first-chart`),
    latest.porcentaje_una_dosis,
    VACCINE_COLORS.first
  );
  renderVaccineDonut(
    $(`#vaccines-${prefix}-full-chart`),
    latest.porcentaje_dos_dosis,
    VACCINE_COLORS.full
  );
}

function renderVaccinationAgeChart() {
  const container = $('#vaccines-age-chart');
  container.replaceChildren();
  const model = createVaccinationAgeModel(state.vaccinationAgeRows ?? []);
  if (!model.rows.length) {
    container.textContent = 'No hay datos disponibles para este periodo.';
    return;
  }

  const width = Math.max(320, Math.round(container.clientWidth || 860));
  const height = width < 560 ? 360 : 420;
  const padding = {
    top: 16,
    right: width < 560 ? 52 : 64,
    bottom: 32,
    left: width < 560 ? 100 : 120
  };
  const usableWidth = width - padding.left - padding.right;
  const usableHeight = height - padding.top - padding.bottom;
  const rowHeight = usableHeight / model.rows.length;
  const barHeight = Math.min(18, rowHeight * 0.58);
  const maximum = 110;
  const xAt = value => padding.left + (value / maximum) * usableWidth;
  const svg = svgElement('svg', {
    viewBox: `0 0 ${width} ${height}`,
    'aria-hidden': 'true',
    focusable: 'false'
  });
  svg.style.width = '100%';
  svg.style.height = 'auto';

  [0, 25, 50, 75, 100].forEach(value => {
    const x = xAt(value);
    svg.append(svgElement('line', {
      x1: x,
      y1: padding.top,
      x2: x,
      y2: padding.top + usableHeight,
      class: 'chart-grid'
    }));
    appendText(svg, `${formatNumber(value, 0)} %`, {
      x,
      y: height - 8,
      'text-anchor': 'middle',
      class: 'chart-axis-label'
    });
  });

  model.rows.forEach((row, index) => {
    const y = padding.top + (model.rows.length - 1 - index) * rowHeight + rowHeight / 2;
    const firstWidth = Math.max(0, xAt(row.porcentaje_una_dosis) - padding.left);
    const fullWidth = Math.max(0, xAt(row.porcentaje_dos_dosis) - padding.left);
    const firstBar = svgElement('rect', {
      x: padding.left,
      y: y - barHeight / 2,
      width: firstWidth,
      height: barHeight,
      rx: barHeight / 2,
      fill: VACCINE_COLORS.first,
      class: 'vaccine-age-bar'
    });
    const firstTitle = svgElement('title');
    firstTitle.textContent = `${row.edades} · Una dosis: ${formatPercent(row.porcentaje_una_dosis)}`;
    firstBar.append(firstTitle);
    svg.append(firstBar);

    const fullBar = svgElement('rect', {
      x: padding.left,
      y: y - barHeight / 2,
      width: fullWidth,
      height: barHeight,
      rx: barHeight / 2,
      fill: VACCINE_COLORS.full,
      class: 'vaccine-age-bar'
    });
    const fullTitle = svgElement('title');
    fullTitle.textContent = `${row.edades} · Pauta completa: ${formatPercent(row.porcentaje_dos_dosis)}`;
    fullBar.append(fullTitle);
    svg.append(fullBar);
    appendText(svg, `${formatNumber(row.porcentaje_una_dosis, 2)} %`, {
      x: padding.left + firstWidth + 5,
      y: y + 4,
      class: 'age-bar-label'
    });
    appendText(svg, row.edades, {
      x: padding.left - 6,
      y: y + 4,
      'text-anchor': 'end',
      class: 'age-axis-label'
    });
  });

  $('#vaccines-age-subtitle').textContent =
    `Verde claro: % con una dosis, Verde oscuro: % pauta completa. Fecha: ${model.latestDate}.`;
  renderLegend($('#vaccines-age-legend'), [{
    items: [
      { label: 'Una dosis', color: VACCINE_COLORS.first, shape: 'square' },
      { label: 'Pauta completa', color: VACCINE_COLORS.full, shape: 'square' }
    ]
  }]);
  container.append(svg);
}

function renderVaccinationTable(prefix, rows, tableState) {
  const model = createPagedTableModel(rows, {
    ...tableState,
    searchText: row => [
      row.fecha,
      formatDate(row.fecha),
      row.total,
      row.poblacion,
      row.una_dosis,
      row.porcentaje_una_dosis,
      row.dos_dosis,
      row.porcentaje_dos_dosis
    ].join(' ')
  });

  $(`#vaccines-${prefix}-body`).innerHTML = model.rows.length
    ? model.rows.map(row => `
      <tr>
        <td>${row.fecha}</td>
        <td>${formatNumber(row.total)}</td>
        <td>${formatNumber(row.poblacion)}</td>
        <td>${formatNumber(row.una_dosis)}</td>
        <td>${formatNumber(row.porcentaje_una_dosis, 2)}</td>
        <td>${formatNumber(row.dos_dosis)}</td>
        <td>${formatNumber(row.porcentaje_dos_dosis, 2)}</td>
      </tr>
    `).join('')
    : '<tr><td colspan="7">No hay registros que coincidan con la búsqueda.</td></tr>';
  $(`#vaccines-${prefix}-count`).textContent = model.totalRows
    ? `${model.totalRows} ${model.totalRows === 1 ? 'registro' : 'registros'} · mostrando ${model.start}–${model.end}`
    : '0 registros';
  $(`#vaccines-${prefix}-page-info`).textContent = `Página ${model.page} de ${model.pageCount}`;
  $(`#vaccines-${prefix}-prev`).disabled = model.page <= 1;
  $(`#vaccines-${prefix}-next`).disabled = model.page >= model.pageCount;

  document.querySelectorAll(`#vaccines-${prefix}-table .sort-button[data-sort-key]`)
    .forEach(button => {
      const header = button.closest('th');
      if (button.dataset.sortKey === tableState.sortKey) {
        header.setAttribute(
          'aria-sort',
          tableState.sortDirection === 'asc' ? 'ascending' : 'descending'
        );
      } else {
        header.removeAttribute('aria-sort');
      }
    });
}

function setupVaccinationTable(prefix, stateKey, getRows) {
  const tableState = state.vaccineTables[stateKey];
  const render = () => renderVaccinationTable(prefix, getRows(), tableState);

  $(`#vaccines-${prefix}-search`).addEventListener('input', event => {
    tableState.search = event.target.value;
    tableState.page = 1;
    render();
  });
  $(`#vaccines-${prefix}-page-size`).addEventListener('change', event => {
    tableState.pageSize = Number(event.target.value);
    tableState.page = 1;
    render();
  });
  $(`#vaccines-${prefix}-prev`).addEventListener('click', () => {
    tableState.page = Math.max(1, tableState.page - 1);
    render();
  });
  $(`#vaccines-${prefix}-next`).addEventListener('click', () => {
    tableState.page += 1;
    render();
  });
  document.querySelectorAll(`#vaccines-${prefix}-table .sort-button[data-sort-key]`)
    .forEach(button => {
      button.addEventListener('click', () => {
        const key = button.dataset.sortKey;
        if (tableState.sortKey === key) {
          tableState.sortDirection = tableState.sortDirection === 'asc' ? 'desc' : 'asc';
        } else {
          tableState.sortKey = key;
          tableState.sortDirection = 'asc';
        }
        tableState.page = 1;
        render();
      });
    });

  return render;
}

function setupVaccines() {
  setupSubTabs({
    tabSelector: '.summary-tab[data-vaccine-view]',
    viewSelector: '#vaccines-section .summary-view',
    dataKey: 'vaccineView',
    onRender: () => renderActiveVaccinesView()
  });

  vaccinationTableRenderers.malaga = setupVaccinationTable(
    'malaga',
    'malaga',
    () => state.vaccinationsMalaga
      ? createVaccinationModel(state.vaccinationsMalaga).rows
      : []
  );
  vaccinationTableRenderers.andalucia = setupVaccinationTable(
    'andalucia',
    'andalucia',
    () => state.vaccinationsAndalucia
      ? createVaccinationModel(state.vaccinationsAndalucia).rows
      : []
  );
}

function showVaccinesError() {
  const message = 'No se han podido cargar los datos de vacunación.';
  [
    '#vaccines-malaga-first-chart',
    '#vaccines-malaga-full-chart',
    '#vaccines-andalucia-first-chart',
    '#vaccines-andalucia-full-chart',
    '#vaccines-age-chart'
  ].forEach(selector => {
    $(selector).textContent = message;
  });
  ['#vaccines-malaga-body', '#vaccines-andalucia-body'].forEach(selector => {
    $(selector).innerHTML = `<tr><td colspan="7">${message}</td></tr>`;
  });
}

function renderActiveVaccinesView({ chartsOnly = false } = {}) {
  if (!state.vaccinationsAndalucia || !state.vaccinationsMalaga) {
    showVaccinesError();
    return;
  }

  if (!$('#vaccines-malaga-view').hidden) {
    renderVaccinationDonuts(
      'malaga',
      state.vaccinationsMalaga,
      'Málaga'
    );
    if (!chartsOnly) {
      vaccinationTableRenderers.malaga?.();
    }
  } else if (!$('#vaccines-andalucia-view').hidden) {
    renderVaccinationDonuts(
      'andalucia',
      state.vaccinationsAndalucia,
      'Andalucía',
      ANDALUCIA_FULL_POPULATION
    );
    renderVaccinationAgeChart();
    if (!chartsOnly) {
      vaccinationTableRenderers.andalucia?.();
    }
  }
}

function renderIncidenceTwo() {
  const evolutionRows = state.evolutionRows;
  renderLineChart($('#trend-over-250'), evolutionRows, 'porcentaje_num_mun_250');
  renderLineChart($('#trend-zero-cases'), evolutionRows, 'porcentaje_num_mun_0');
  renderTrendData('#trend-over-250-data', evolutionRows, 'porcentaje_num_mun_250');
  renderTrendData('#trend-zero-cases-data', evolutionRows, 'porcentaje_num_mun_0');
  const ranking = municipalitiesAboveThreshold(state.rows, state.date, state.threshold);
  $('#threshold-title').textContent = `Municipios con IA ≥ ${state.threshold}`;
  $('#threshold-subtitle').textContent = `Para el día ${formatDate(state.date)} · Fuente: Informe COVID-19, Junta de Andalucía.`;
  renderThresholdRanking($('#threshold-ranking'), ranking);
}

function render() {
  const model = currentModel();
  const dateLabel = formatDate(state.date);
  $('#updated-at').textContent = `Datos actualizados a ${dateLabel}`;
  $('#map-14-subtitle').textContent = `Por cada 100.000 habitantes a fecha de ${dateLabel}`;
  $('#map-7-subtitle').textContent = `Por cada 100.000 habitantes a fecha de ${dateLabel}`;
  renderMap($('#map-14'), model.mapRows, 'tasa_PDIA_14_dias', INCIDENCE_14_SCALE);
  renderMap($('#map-7'), model.mapRows, 'tasa_PDIA_7_dias', INCIDENCE_7_SCALE);
  renderTable(model);
  renderIncidenceTwo();
}

async function start() {
  const [summaryResponse, geoResponse] = await Promise.all([
    fetch('data/resumen.json'),
    fetch('data/municipios_malaga.geojson')
  ]);

  if (!summaryResponse.ok || !geoResponse.ok) {
    throw new Error('No se han podido cargar los datos históricos.');
  }

  const summaryData = await summaryResponse.json();
  state.rows = summaryData.municipios;
  state.seniorRows = summaryData.mayores;
  state.evolutionRows = summaryData.evolucion;
  state.ageDistribution = summaryData.tramos_edad.distribucion;
  state.ageIncidence = summaryData.tramos_edad.incidencia;
  state.correctedSeries = summaryData.serie_corregida;
  state.vaccinationsAndalucia = summaryData.vacunas;
  state.vaccinationsMalaga = summaryData.vacunas_malaga;
  state.vaccinationAgeRows = summaryData.vacunas_edad;
  state.hospitalRows = summaryData.hospitales;
  state.geojson = await geoResponse.json();

  setupFilters();
  setupPrimaryTabs();
  setupHospitals();
  setupMunicipalities();
  setupDistricts();
  setupVaccines();
  setupChartTooltips();
  render();
  renderActivePrimaryView();
}

start().catch(error => {
  $('#dashboard-content').innerHTML = `<p class="error-message">${error.message}</p>`;
  console.error(error);
});
