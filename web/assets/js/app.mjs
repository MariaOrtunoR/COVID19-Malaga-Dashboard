import {
  DISTRICTS,
  INCIDENCE_7_SCALE,
  INCIDENCE_14_SCALE,
  availableDates,
  createSummaryModel,
  incidenceColor,
  municipalitiesAboveThreshold,
  rankingMaximum
} from './dashboard-data.mjs';

const $ = selector => document.querySelector(selector);
const MAP_SIZE = { width: 720, height: 490, padding: 12 };

const state = {
  rows: [],
  seniorRows: [],
  geojson: null,
  date: '',
  districts: new Set(DISTRICTS),
  search: '',
  threshold: 500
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

function formatDate(value) {
  return dateFormat.format(new Date(`${value}T00:00:00`));
}

function formatNumber(value, digits = 1) {
  return value === null || value === undefined
    ? '—'
    : new Intl.NumberFormat('es-ES', {
      minimumFractionDigits: 0,
      maximumFractionDigits: digits
    }).format(value);
}

function severityClass(value, thresholds) {
  if (value === null || value === undefined) return 'metric--critical';
  const index = thresholds.findIndex(limit => value <= limit);
  return [
    'metric--low',
    'metric--medium-low',
    'metric--medium',
    'metric--high',
    'metric--critical'
  ][index === -1 ? 4 : index];
}

function metric(value, thresholds) {
  return `<span class="metric ${severityClass(value, thresholds)}">${formatNumber(value)}</span>`;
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
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = true;
    checkbox.value = district;
    checkbox.addEventListener('change', event => {
      if (event.target.checked) state.districts.add(district);
      else state.districts.delete(district);
      render();
    });
    label.append(checkbox, document.createTextNode(district));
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

  document.querySelectorAll('.summary-tab[data-summary-view]').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.summary-tab[data-summary-view]').forEach(button => {
        const active = button === tab;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
      });
      document.querySelectorAll('.summary-view').forEach(view => {
        const active = view.id === tab.dataset.summaryView;
        view.classList.toggle('is-active', active);
        view.hidden = !active;
      });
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
      <td>${metric(row.tasa_PDIA_14_dias, [25, 50, 150, 250])}</td>
      <td>${metric(row.tasa_PDIA_7_dias, [10, 25, 75, 125])}</td>
      <td>${metric(row.tasa_PDIA_14_dias_mayores, [20, 50, 100, 150])}</td>
      <td>${metric(row.tasa_PDIA_7_dias_mayores, [10, 25, 50, 75])}</td>
      <td>${metric(row.ocupacion_hospitalizados, [2, 5, 10, 15])}</td>
      <td>${metric(row.ocupacion_UCI, [5, 10, 15, 25])}</td>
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
  const width = 720;
  const height = 280;
  const padding = { top: 16, right: 16, bottom: 35, left: 38 };
  const usableWidth = width - padding.left - padding.right;
  const usableHeight = height - padding.top - padding.bottom;
  const firstDate = new Date(`${rows[0].fecha}T00:00:00`).getTime();
  const lastDate = new Date(`${rows.at(-1).fecha}T00:00:00`).getTime();
  const xAt = row => {
    const timestamp = new Date(`${row.fecha}T00:00:00`).getTime();
    return padding.left + ((timestamp - firstDate) / Math.max(lastDate - firstDate, 1)) * usableWidth;
  };
  const yAt = value => padding.top + usableHeight - (value / 100) * usableHeight;

  container.replaceChildren();
  const svg = svgElement('svg', { viewBox: `0 0 ${width} ${height}`, preserveAspectRatio: 'none' });

  [0, 25, 50, 75, 100].forEach(value => {
    const y = yAt(value);
    svg.append(svgElement('line', { x1: padding.left, y1: y, x2: width - padding.right, y2: y, class: 'chart-grid' }));
    appendText(svg, `${value}%`, { x: padding.left - 7, y: y + 4, 'text-anchor': 'end', class: 'chart-axis-label' });
  });

  const path = rows.map((row, index) => `${index ? 'L' : 'M'}${xAt(row).toFixed(2)},${yAt(row[key]).toFixed(2)}`).join(' ');
  svg.append(svgElement('path', { d: path, class: 'chart-line' }));

  rows.forEach((row, index) => {
    if (index % 4 !== 0 && index !== rows.length - 1) return;
    const x = xAt(row);
    const y = yAt(row[key]);
    const point = svgElement('circle', { cx: x, cy: y, r: 3, class: 'chart-point', tabindex: '0' });
    const title = svgElement('title');
    title.textContent = `${formatDate(row.fecha)}: ${formatNumber(row[key], 2)} %`;
    point.append(title);
    svg.append(point);
    appendText(svg, `${formatNumber(row[key], 2)}%`, {
      x,
      y: Math.max(12, y - 8),
      'text-anchor': 'middle',
      class: 'chart-axis-label'
    });
    appendText(svg, formatDate(row.fecha).replace(' de ', ' ').replace(' de ', ' '), {
      x,
      y: height - 8,
      transform: `rotate(-35 ${x} ${height - 8})`,
      'text-anchor': 'end',
      class: 'chart-axis-label'
    });
  });

  container.append(svg);
}

function renderThresholdRanking(container, rows) {
  const width = 720;
  const height = 340;
  const padding = { top: 12, right: 16, bottom: 90, left: 38 };
  const usableWidth = width - padding.left - padding.right;
  const usableHeight = height - padding.top - padding.bottom;
  const maximum = rankingMaximum(rows, state.threshold);
  const barWidth = usableWidth / Math.max(rows.length, 1);

  container.replaceChildren();
  if (!rows.length) {
    container.textContent = 'No hay municipios que superen el umbral para la fecha seleccionada.';
    return;
  }

  const svg = svgElement('svg', { viewBox: `0 0 ${width} ${height}`, preserveAspectRatio: 'none' });
  svg.append(svgElement('line', {
    x1: padding.left,
    y1: padding.top + usableHeight,
    x2: width - padding.right,
    y2: padding.top + usableHeight,
    class: 'chart-grid'
  }));

  rows.forEach((row, index) => {
    const value = row.tasa_PDIA_14_dias;
    const barHeight = (value / maximum) * usableHeight;
    const x = padding.left + index * barWidth + Math.max(1, barWidth * .12);
    const y = padding.top + usableHeight - barHeight;
    const bar = svgElement('rect', {
      x,
      y,
      width: Math.max(1, barWidth * .76),
      height: barHeight,
      class: row.poblacion >= 10000 ? 'chart-bar--large' : 'chart-bar--small',
      tabindex: '0'
    });
    const title = svgElement('title');
    title.textContent = `${row.territorio}: ${formatNumber(value)} por 100.000 habitantes`;
    bar.append(title);
    svg.append(bar);
    appendText(svg, String(Math.round(value)), {
      x: x + (barWidth * .38),
      y: Math.max(10, y - 4),
      'text-anchor': 'middle',
      class: 'chart-bar-label'
    });
    appendText(svg, row.territorio, {
      x: x + (barWidth * .38),
      y: height - 8,
      transform: `rotate(-62 ${x + (barWidth * .38)} ${height - 8})`,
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
  state.geojson = await geoResponse.json();

  setupFilters();
  render();
}

start().catch(error => {
  $('#dashboard-content').innerHTML = `<p class="error-message">${error.message}</p>`;
  console.error(error);
});
