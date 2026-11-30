import {
  DISTRICTS,
  INCIDENCE_7_SCALE,
  INCIDENCE_14_SCALE,
  availableDates,
  createAgeDistributionModel,
  createAgeHospitalisationModel,
  createAgeIncidenceModel,
  createSummaryModel,
  incidenceColor,
  municipalitiesAboveThreshold,
  rankingMaximum
} from './dashboard-data.mjs';

const $ = selector => document.querySelector(selector);
const MAP_SIZE = { width: 720, height: 490, padding: 12 };
const AGE_START_DATE = '2020-12-15';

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

const state = {
  rows: [],
  seniorRows: [],
  geojson: null,
  date: '',
  districts: new Set(DISTRICTS),
  search: '',
  threshold: 500,
  ageDistribution: [],
  ageIncidence: { grupos: [], andalucia: [], malaga: [] }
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
      if (tab.dataset.summaryView === 'age-groups-view') {
        renderAgeGroups();
      }
    });
  });

  let resizeFrame = null;
  window.addEventListener('resize', () => {
    if ($('#age-groups-view').hidden) return;
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(renderAgeGroups);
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

function niceScale(maxValue) {
  if (!Number.isFinite(maxValue) || maxValue <= 0) {
    return { maximum: 1, ticks: [0, 1] };
  }

  const roughStep = maxValue / 5;
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const normalized = roughStep / magnitude;
  const multiplier = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  const step = multiplier * magnitude;
  const maximum = Math.ceil(maxValue / step) * step;
  const ticks = [];

  for (let value = 0; value <= maximum + step / 2; value += step) {
    ticks.push(value);
  }

  return { maximum, ticks };
}

function renderAgeLegend(container, groups) {
  container.replaceChildren(...groups.map((group, index) => {
    const item = document.createElement('span');
    item.className = 'legend-item';
    const swatch = document.createElement('span');
    swatch.className = 'legend-swatch';
    swatch.style.backgroundColor = AGE_LINE_COLORS[index % AGE_LINE_COLORS.length];
    swatch.setAttribute('aria-hidden', 'true');
    item.append(swatch, document.createTextNode(group));
    return item;
  }));
}

function renderAgeLineChart(container, model, title) {
  container.replaceChildren();

  if (!model.rows.length || !model.grupos.length) {
    container.textContent = 'No hay datos disponibles para este periodo.';
    return;
  }

  const width = Math.max(320, Math.round(container.clientWidth || 860));
  const height = width < 560 ? 300 : 380;
  const padding = {
    top: 16,
    right: 18,
    bottom: 38,
    left: width < 560 ? 42 : 54
  };
  const usableWidth = width - padding.left - padding.right;
  const usableHeight = height - padding.top - padding.bottom;
  const maximumValue = Math.max(...model.rows.flatMap(row => row.valores));
  const { maximum, ticks } = niceScale(maximumValue);
  const firstTime = new Date(`${model.rows[0].fecha}T00:00:00`).getTime();
  const lastTime = new Date(`${model.rows.at(-1).fecha}T00:00:00`).getTime();
  const xAt = value => {
    const timestamp = new Date(`${value}T00:00:00`).getTime();
    return padding.left + ((timestamp - firstTime) / Math.max(lastTime - firstTime, 1)) * usableWidth;
  };
  const yAt = value => padding.top + usableHeight - (value / maximum) * usableHeight;
  const svg = svgElement('svg', {
    viewBox: `0 0 ${width} ${height}`,
    'aria-hidden': 'true',
    focusable: 'false'
  });
  svg.style.width = '100%';
  svg.style.height = 'auto';

  ticks.forEach(value => {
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
    const x = padding.left + ((timestamp - firstTime) / Math.max(lastTime - firstTime, 1)) * usableWidth;
    svg.append(svgElement('line', {
      x1: x,
      y1: padding.top,
      x2: x,
      y2: padding.top + usableHeight,
      class: 'chart-grid'
    }));
    appendText(svg, monthYearFormat.format(new Date(timestamp)), {
      x,
      y: height - 8,
      'text-anchor': 'middle',
      class: 'chart-axis-label'
    });
  }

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
    svg.append(svgElement('rect', {
      x: padding.left,
      y: y + 1.5,
      width: barWidth,
      height: rowHeight - 3,
      fill: metric.color,
      class: 'age-bar'
    }));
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
  state.geojson = await geoResponse.json();

  setupFilters();
  render();
  if (!$('#age-groups-view').hidden) {
    renderAgeGroups();
  }
}

start().catch(error => {
  $('#dashboard-content').innerHTML = `<p class="error-message">${error.message}</p>`;
  console.error(error);
});
