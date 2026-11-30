import {
  DISTRICTS,
  INCIDENCE_7_SCALE,
  INCIDENCE_14_SCALE,
  availableDates,
  createSummaryModel,
  incidenceColor
} from './dashboard-data.mjs';

const $ = selector => document.querySelector(selector);
const MAP_SIZE = { width: 720, height: 490, padding: 12 };

const state = {
  rows: [],
  seniorRows: [],
  geojson: null,
  date: '',
  districts: new Set(DISTRICTS),
  search: ''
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

function render() {
  const model = currentModel();
  const dateLabel = formatDate(state.date);
  $('#updated-at').textContent = `Datos actualizados a ${dateLabel}`;
  $('#map-14-subtitle').textContent = `Por cada 100.000 habitantes a fecha de ${dateLabel}`;
  $('#map-7-subtitle').textContent = `Por cada 100.000 habitantes a fecha de ${dateLabel}`;
  renderMap($('#map-14'), model.mapRows, 'tasa_PDIA_14_dias', INCIDENCE_14_SCALE);
  renderMap($('#map-7'), model.mapRows, 'tasa_PDIA_7_dias', INCIDENCE_7_SCALE);
  renderTable(model);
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
  state.geojson = await geoResponse.json();

  setupFilters();
  render();
}

start().catch(error => {
  $('#dashboard-content').innerHTML = `<p class="error-message">${error.message}</p>`;
  console.error(error);
});
