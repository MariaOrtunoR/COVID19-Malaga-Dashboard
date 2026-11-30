import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  EVOLUTION_DISTRICTS,
  VACCINATION_AGE_GROUPS,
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
  municipalityOptions,
  municipalitiesAboveThreshold,
  rankingMaximum
} from '../web/assets/js/dashboard-data.mjs';

const rows = [
  {
    territorio: 'Algarrobo',
    fecha: '2021-01-01',
    distrito: 'Axarquía',
    tasa_PDIA_14_dias: 120,
    tasa_PDIA_7_dias: 60,
    ocupacion_hospitalizados: 4,
    ocupacion_UCI: 7
  },
  {
    territorio: 'Málaga',
    fecha: '2021-01-01',
    distrito: 'Málaga',
    tasa_PDIA_14_dias: 300,
    tasa_PDIA_7_dias: 150,
    ocupacion_hospitalizados: 4,
    ocupacion_UCI: 7
  },
  {
    territorio: 'Algarrobo',
    fecha: '2021-01-02',
    distrito: 'Axarquía',
    tasa_PDIA_14_dias: 200,
    tasa_PDIA_7_dias: 100,
    ocupacion_hospitalizados: 5,
    ocupacion_UCI: 8
  },
  {
    territorio: 'Nerja',
    fecha: '2021-01-01',
    distrito: 'Axarquía',
    tasa_PDIA_14_dias: 80,
    tasa_PDIA_7_dias: 30,
    ocupacion_hospitalizados: 4,
    ocupacion_UCI: 7
  }
];

test('Resumen filters the selected date and districts while omitting aggregate territories from maps', () => {
  const model = createSummaryModel(rows, '2021-01-01', ['Axarquía']);

  assert.deepEqual(
    model.mapRows.map(row => row.territorio),
    ['Algarrobo', 'Nerja']
  );
  assert.deepEqual(
    model.tableRows.map(row => row.territorio),
    ['Algarrobo', 'Nerja']
  );
});

test('Resumen keeps aggregate territories in neither map nor table when their district is selected', () => {
  const model = createSummaryModel(rows, '2021-01-01', ['Málaga']);

  assert.equal(model.mapRows.length, 0);
  assert.equal(model.tableRows.length, 0);
});

test('Resumen attaches the selected district senior incidence rates to every municipal row', () => {
  const seniorRows = [
    {
      fecha: '2021-01-01',
      territorio: 'Axarquía',
      tasa_PDIA_14_dias: 44,
      tasa_PDIA_7_dias: 22
    }
  ];

  const model = createSummaryModel(rows, '2021-01-01', ['Axarquía'], seniorRows);

  assert.deepEqual(model.tableRows.map(row => ({
    territorio: row.territorio,
    tasa_PDIA_14_dias_mayores: row.tasa_PDIA_14_dias_mayores,
    tasa_PDIA_7_dias_mayores: row.tasa_PDIA_7_dias_mayores
  })), [
    {
      territorio: 'Algarrobo',
      tasa_PDIA_14_dias_mayores: 44,
      tasa_PDIA_7_dias_mayores: 22
    },
    {
      territorio: 'Nerja',
      tasa_PDIA_14_dias_mayores: 44,
      tasa_PDIA_7_dias_mayores: 22
    }
  ]);
});

test('Incidencia II ranks only individual municipalities at or above the selected threshold', () => {
  const ranking = municipalitiesAboveThreshold(rows, '2021-01-01', 120);

  assert.deepEqual(ranking.map(row => row.territorio), ['Algarrobo']);
  assert.equal(ranking[0].tasa_PDIA_14_dias, 120);
});

test('Incidencia II ranking reserves headroom above the highest municipal incidence', () => {
  const ranking = municipalitiesAboveThreshold(rows, '2021-01-01', 50);

  assert.equal(rankingMaximum(ranking, 50), 138);
});

const ageDistribution = [
  {
    edad: 'De 100 y más años',
    casos: 106,
    hospitalizados: 14,
    uci: 0,
    fallecidos: 24,
    porcentaje_casos: 0.03960751197566754,
    porcentaje_hospitalizados: 0.0597448043357658,
    porcentaje_uci: 0,
    porcentaje_fallecidos: 0.4655674102812803
  },
  {
    edad: 'De 0 a 4 años',
    casos: 6494,
    hospitalizados: 110,
    uci: 7,
    fallecidos: 0,
    porcentaje_casos: 2.4265205921696698,
    porcentaje_hospitalizados: 0.46942346263815987,
    porcentaje_uci: 0.29850746268656714,
    porcentaje_fallecidos: 0
  }
];

test('Tramos de edad keeps the historical shares rounded to three decimals', () => {
  const model = createAgeDistributionModel(ageDistribution);

  assert.deepEqual(model.map(row => row.edad), ['De 100 y más años', 'De 0 a 4 años']);
  assert.deepEqual(model[0], {
    edad: 'De 100 y más años',
    casos: 0.04,
    hospitalizados: 0.06,
    uci: 0,
    fallecidos: 0.466
  });
});

test('Tramos de edad derives the percentage of admissions and deaths within each age group', () => {
  const model = createAgeHospitalisationModel(ageDistribution);

  assert.deepEqual(model[0], {
    edad: 'De 100 y más años',
    hospitalizados: 13.208,
    uci: 0,
    fallecidos: 22.642
  });
  assert.deepEqual(model[1], {
    edad: 'De 0 a 4 años',
    hospitalizados: 1.694,
    uci: 0.108,
    fallecidos: 0
  });
});

test('Tramos de edad incidence starts on 15 December 2020 and reports its latest date', () => {
  const grupos = ['De 0 a 9 años', 'De 10 a 19 años'];
  const incidenceRows = [
    { fecha: '2020-12-16', valores: [7, 8] },
    { fecha: '2020-12-14', valores: [1, 2] },
    { fecha: '2020-12-15', valores: [4, 5] }
  ];

  const model = createAgeIncidenceModel(incidenceRows, grupos, '2020-12-15');

  assert.deepEqual(model.grupos, grupos);
  assert.deepEqual(model.rows.map(row => row.fecha), ['2020-12-15', '2020-12-16']);
  assert.deepEqual(model.rows[0].valores, [4, 5]);
  assert.equal(model.latestDate, '2020-12-16');
});

const exportedSummary = JSON.parse(readFileSync(
  new URL('../web/data/resumen.json', import.meta.url),
  'utf8'
));

function parseCsvLine(line) {
  const values = [];
  let current = '';
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"') {
      if (quoted && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (character === ',' && !quoted) {
      values.push(current);
      current = '';
    } else {
      current += character;
    }
  }

  values.push(current);
  return values;
}

function readCsv(relativePath) {
  const [headerLine, ...lines] = readFileSync(
    new URL(relativePath, import.meta.url),
    'utf8'
  ).trim().split(/\r?\n/);
  const headers = parseCsvLine(headerLine.replace(/^\uFEFF/, ''));

  return lines.map(line => {
    const values = parseCsvLine(line);
    return Object.fromEntries(
      headers.map((header, index) => [header, values[index]])
    );
  });
}

test('Tramos de edad export keeps the historical age groups and incidence dates', () => {
  const tramos = exportedSummary.tramos_edad;

  assert.equal(tramos.distribucion.length, 21);
  assert.equal(tramos.distribucion[0].edad, 'De 0 a 4 años');
  assert.equal(tramos.distribucion.at(-1).edad, 'De 100 y más años');
  assert.equal(tramos.incidencia.grupos.length, 9);

  for (const territory of ['andalucia', 'malaga']) {
    const model = createAgeIncidenceModel(
      tramos.incidencia[territory],
      tramos.incidencia.grupos,
      '2020-12-15'
    );

    assert.equal(model.rows.length, 241);
    assert.equal(model.latestDate, '2021-08-12');
    assert.ok(model.rows.every(row => row.valores.length === 9));
  }
});

test('Tramos de edad exported percentages match the R reference formulas', () => {
  const rows = exportedSummary.tramos_edad.distribucion;
  const shares = createAgeDistributionModel(rows);
  const admissions = createAgeHospitalisationModel(rows);

  assert.deepEqual(shares[0], {
    edad: 'De 0 a 4 años',
    casos: 2.427,
    hospitalizados: 0.469,
    uci: 0.299,
    fallecidos: 0
  });
  assert.deepEqual(shares.at(-1), {
    edad: 'De 100 y más años',
    casos: 0.04,
    hospitalizados: 0.06,
    uci: 0,
    fallecidos: 0.466
  });
  assert.deepEqual(admissions[0], {
    edad: 'De 0 a 4 años',
    hospitalizados: 1.694,
    uci: 0.108,
    fallecidos: 0
  });
  assert.deepEqual(admissions.at(-1), {
    edad: 'De 100 y más años',
    hospitalizados: 13.208,
    uci: 0,
    fallecidos: 22.642
  });
});

test('Serie corregida orders daily series by date and monthly deaths by period', () => {
  const model = createCorrectedSeriesModel({
    positivos: [
      { fecha: '2021-01-02', valor: 10 },
      { fecha: '2021-01-01', valor: 5 }
    ],
    fallecidos: [
      { fecha: '2021-01-02', valor: 2 },
      { fecha: '2021-01-01', valor: 1 }
    ],
    fallecidos_mes: [
      { orden: 2, etiqueta: '2021-2', total: 5 },
      { orden: 1, etiqueta: '2021-1', total: 3 }
    ]
  });

  assert.deepEqual(model.positivos.map(row => row.fecha), ['2021-01-01', '2021-01-02']);
  assert.deepEqual(model.fallecidos.map(row => row.fecha), ['2021-01-01', '2021-01-02']);
  assert.deepEqual(model.fallecidos_mes.map(row => row.orden), [1, 2]);
  assert.equal(model.latestDate, '2021-01-02');
});

test('Serie corregida export keeps the historical daily series and monthly deaths', () => {
  const series = exportedSummary.serie_corregida;
  const model = createCorrectedSeriesModel(series);

  assert.equal(model.positivos.length, 526);
  assert.equal(model.fallecidos.length, 526);
  assert.equal(model.latestDate, '2021-08-12');
  assert.deepEqual(model.positivos[0], { fecha: '2020-02-28', valor: 4 });
  assert.deepEqual(model.positivos.at(-1), { fecha: '2021-08-12', valor: 207 });
  assert.deepEqual(model.fallecidos[0], { fecha: '2020-02-28', valor: 0 });
  assert.deepEqual(model.fallecidos.at(-1), { fecha: '2021-08-12', valor: 0 });
  assert.equal(model.positivos.some(row => row.valor === 1911), true);
  assert.deepEqual(model.fallecidos_mes[0], { orden: 1, etiqueta: '2020-2', total: 0 });
  assert.deepEqual(model.fallecidos_mes.at(-1), { orden: 19, etiqueta: '2021-8', total: 13 });
  assert.equal(model.fallecidos_mes.some(row => row.total === 540), true);
});

test('Serie corregida export reproduces every daily and monthly source value', () => {
  const dailyRows = readCsv('../data/serie_actualizada.csv')
    .map(row => ({
      fecha: row.fecha,
      positivos: Number(row.Confirmados_PDIA),
      fallecidos: Number(row.Fallecidos)
    }))
    .sort((left, right) => left.fecha.localeCompare(right.fecha));
  const monthlyRows = readCsv('../data/tablet_pivot.csv')
    .map(row => ({
      orden: Number(row.order),
      etiqueta: row.Year_Month,
      total: Number(row.sum_fallecidos)
    }))
    .sort((left, right) => left.orden - right.orden);
  const model = createCorrectedSeriesModel(exportedSummary.serie_corregida);

  assert.deepEqual(
    model.positivos,
    dailyRows.map(row => ({ fecha: row.fecha, valor: row.positivos }))
  );
  assert.deepEqual(
    model.fallecidos,
    dailyRows.map(row => ({ fecha: row.fecha, valor: row.fallecidos }))
  );
  assert.deepEqual(model.fallecidos_mes, monthlyRows);
});

const hospitalRows = [
  {
    fecha: '2021-08-12',
    total: 450,
    uci: 86,
    hospitalizados: 364,
    ocupacion_hospitalizados: 15.27,
    ocupacion_uci: 19.5,
    semanal: -10.8910891089109,
    ocupacion_hospitalizados_anterior: 18.5,
    ocupacion_uci_anterior: 32.33
  },
  {
    fecha: '2020-07-01',
    total: 14,
    uci: 0,
    hospitalizados: 14,
    ocupacion_hospitalizados: 0.48,
    ocupacion_uci: 0,
    semanal: null,
    ocupacion_hospitalizados_anterior: 0.58,
    ocupacion_uci_anterior: 0
  },
  {
    fecha: '2021-08-14',
    total: 433,
    uci: 77,
    hospitalizados: 356,
    ocupacion_hospitalizados: 14.69,
    ocupacion_uci: 17.46,
    semanal: -11.9918699186992,
    ocupacion_hospitalizados_anterior: 17.8,
    ocupacion_uci_anterior: 28.95
  }
];

test('Hospitales orders rows by date and excludes missing weekly variations', () => {
  const model = createHospitalModel(hospitalRows);

  assert.deepEqual(
    model.rows.map(row => row.fecha),
    ['2020-07-01', '2021-08-12', '2021-08-14']
  );
  assert.deepEqual(
    model.weekly.map(row => row.fecha),
    ['2021-08-12', '2021-08-14']
  );
});

test('Hospitales table filters, sorts and paginates its historical rows', () => {
  const filtered = createHospitalTableModel(hospitalRows, {
    search: '2020-07',
    sortKey: 'fecha',
    sortDirection: 'asc',
    page: 1,
    pageSize: 10
  });
  assert.deepEqual(filtered.rows.map(row => row.fecha), ['2020-07-01']);

  const byTotal = createHospitalTableModel(hospitalRows, {
    sortKey: 'total',
    sortDirection: 'desc',
    page: 1,
    pageSize: 2
  });
  assert.deepEqual(byTotal.rows.map(row => row.total), [450, 433]);
  assert.equal(byTotal.totalRows, 3);
  assert.equal(byTotal.pageCount, 2);
  assert.equal(byTotal.start, 1);
  assert.equal(byTotal.end, 2);

  const secondPage = createHospitalTableModel(hospitalRows, {
    sortKey: 'total',
    sortDirection: 'desc',
    page: 2,
    pageSize: 2
  });
  assert.deepEqual(secondPage.rows.map(row => row.total), [14]);
  assert.equal(secondPage.page, 2);
  assert.equal(secondPage.start, 3);
  assert.equal(secondPage.end, 3);

  const empty = createHospitalTableModel(hospitalRows, {
    search: 'sin coincidencias',
    page: 4,
    pageSize: 10
  });
  assert.deepEqual(empty.rows, []);
  assert.equal(empty.totalRows, 0);
  assert.equal(empty.page, 1);
  assert.equal(empty.pageCount, 1);
  assert.equal(empty.start, 0);
  assert.equal(empty.end, 0);
});

test('Hospitales table search can match the displayed date text', () => {
  const model = createHospitalTableModel(hospitalRows, {
    search: '12 de agosto de 2021',
    searchText: row => row.fecha === '2021-08-12'
      ? '12 de agosto de 2021'
      : row.fecha,
    pageSize: 10
  });

  assert.deepEqual(model.rows.map(row => row.fecha), ['2021-08-12']);
});

test('Municipios offers every historical entity sorted with Spanish collation', () => {
  const options = municipalityOptions([
    { territorio: 'Nerja' },
    { territorio: 'Algarrobo' },
    { territorio: 'Málaga (capital)' }
  ]);

  assert.deepEqual(options, ['Algarrobo', 'Málaga (capital)', 'Nerja']);
});

test('Municipios selects the latest situation and its district senior rates', () => {
  const rows = [
    {
      territorio: 'Nerja',
      fecha: '2021-01-02',
      distrito: 'Axarquía',
      tasa_PDIA_14_dias: 120,
      tasa_PDIA_7_dias: 60,
      ocupacion_hospitalizados: 4,
      ocupacion_UCI: 7,
      casos_nuevos: null,
      fallecidos_nuevos: 0,
      activos: 30
    },
    {
      territorio: 'Nerja',
      fecha: '2021-01-01',
      distrito: 'Axarquía',
      tasa_PDIA_14_dias: 100,
      tasa_PDIA_7_dias: 50,
      ocupacion_hospitalizados: 4,
      ocupacion_UCI: 7,
      casos_nuevos: 10,
      fallecidos_nuevos: null,
      activos: 25
    },
    {
      territorio: 'Algarrobo',
      fecha: '2021-01-02',
      distrito: 'Axarquía',
      tasa_PDIA_14_dias: 80,
      tasa_PDIA_7_dias: 40,
      ocupacion_hospitalizados: 3,
      ocupacion_UCI: 5,
      casos_nuevos: 5,
      fallecidos_nuevos: 0,
      activos: 10
    }
  ];
  const seniorRows = [
    {
      fecha: '2021-01-02',
      territorio: 'Axarquía',
      tasa_PDIA_14_dias: 44,
      tasa_PDIA_7_dias: 22
    },
    {
      fecha: '2021-01-01',
      territorio: 'Axarquía',
      tasa_PDIA_14_dias: 30,
      tasa_PDIA_7_dias: 15
    }
  ];

  const model = createMunicipalityModel(rows, seniorRows, 'Nerja');

  assert.deepEqual(model.rows.map(row => row.fecha), ['2021-01-01', '2021-01-02']);
  assert.deepEqual(model.latest, rows[0]);
  assert.deepEqual(model.seniorRate, seniorRows[0]);
  assert.equal(model.latestDate, '2021-01-02');

  const historical = createMunicipalityModel(
    rows,
    seniorRows,
    'Nerja',
    '2021-01-01'
  );
  assert.deepEqual(historical.seniorRate, seniorRows[1]);
});

test('Municipios export keeps the historical entities and initial selection', () => {
  const options = municipalityOptions(exportedSummary.municipios);

  assert.equal(options.length, 110);
  assert.equal(options[69], 'Málaga');

  const model = createMunicipalityModel(
    exportedSummary.municipios,
    exportedSummary.mayores,
    options[69]
  );
  assert.equal(model.latestDate, '2021-08-13');
  assert.equal(model.latest.territorio, 'Málaga');
  assert.equal(model.seniorRate.territorio, 'Málaga');
});

test('Municipios export reproduces the source series for the initial selection', () => {
  const sourceRows = readCsv('../data/datos.csv')
    .filter(row => row.territorio === 'Málaga (capital)')
    .map(row => ({
      fecha: row.fecha,
      casos_nuevos: row.casos_nuevos === 'NA' ? null : Number(row.casos_nuevos),
      fallecidos_nuevos: row.fallecidos_nuevos === 'NA' ? null : Number(row.fallecidos_nuevos),
      activos: Number(row.activos),
      tasa_PDIA_14_dias: Number(row.tasa_PDIA_14_dias),
      tasa_PDIA_7_dias: Number(row.tasa_PDIA_7_dias),
      ocupacion_hospitalizados: Number(row.ocupacion_hospitalizados),
      ocupacion_UCI: Number(row.ocupacion_UCI)
    }))
    .sort((left, right) => left.fecha.localeCompare(right.fecha));
  const model = createMunicipalityModel(
    exportedSummary.municipios,
    exportedSummary.mayores,
    'Málaga (capital)'
  );

  assert.equal(model.rows.length, 210);
  assert.deepEqual(
    model.rows.map(row => ({
      fecha: row.fecha,
      casos_nuevos: row.casos_nuevos,
      fallecidos_nuevos: row.fallecidos_nuevos,
      activos: row.activos,
      tasa_PDIA_14_dias: row.tasa_PDIA_14_dias,
      tasa_PDIA_7_dias: row.tasa_PDIA_7_dias,
      ocupacion_hospitalizados: row.ocupacion_hospitalizados,
      ocupacion_UCI: row.ocupacion_UCI
    })),
    sourceRows
  );
});

const districtRows = [
  {
    territorio: 'Málaga (distrito)',
    fecha: '2021-01-02',
    distrito: 'Málaga (distrito)',
    tasa_PDIA_14_dias: 120,
    tasa_PDIA_7_dias: 60,
    ocupacion_hospitalizados: 4,
    ocupacion_UCI: 7
  },
  {
    territorio: 'Málaga (distrito)',
    fecha: '2021-01-01',
    distrito: 'Málaga (distrito)',
    tasa_PDIA_14_dias: 100,
    tasa_PDIA_7_dias: 50,
    ocupacion_hospitalizados: 4,
    ocupacion_UCI: 7
  },
  {
    territorio: 'Málaga (capital)',
    fecha: '2021-01-01',
    distrito: 'Málaga (distrito)',
    tasa_PDIA_14_dias: 90,
    tasa_PDIA_7_dias: 40,
    ocupacion_hospitalizados: 4,
    ocupacion_UCI: 7
  },
  {
    territorio: 'Málaga (capital)',
    fecha: '2021-01-02',
    distrito: 'Málaga (distrito)',
    tasa_PDIA_14_dias: 110,
    tasa_PDIA_7_dias: 55,
    ocupacion_hospitalizados: 4,
    ocupacion_UCI: 7
  },
  {
    territorio: 'Moclinejo',
    fecha: '2021-01-02',
    distrito: 'Málaga (distrito)',
    tasa_PDIA_14_dias: 80,
    tasa_PDIA_7_dias: 35,
    ocupacion_hospitalizados: 4,
    ocupacion_UCI: 7
  },
  {
    territorio: 'Nerja',
    fecha: '2021-01-02',
    distrito: 'Axarquía',
    tasa_PDIA_14_dias: 70,
    tasa_PDIA_7_dias: 30,
    ocupacion_hospitalizados: 4,
    ocupacion_UCI: 7
  }
];

const districtSeniorRows = [
  {
    fecha: '2021-01-02',
    territorio: 'Málaga (distrito)',
    tasa_PDIA_14_dias: 44,
    tasa_PDIA_7_dias: 22
  },
  {
    fecha: '2021-01-01',
    territorio: 'Málaga (distrito)',
    tasa_PDIA_14_dias: 30,
    tasa_PDIA_7_dias: 15
  }
];

test('Distritos returns the selected district situation and heatmap municipalities', () => {
  const model = createDistrictModel(
    districtRows,
    districtSeniorRows,
    'Málaga (distrito)',
    '2021-01-01'
  );

  assert.deepEqual(model.latest, districtRows[0]);
  assert.deepEqual(model.seniorRate, districtSeniorRows[1]);
  assert.deepEqual(model.municipalities, ['Málaga (capital)', 'Moclinejo']);
  assert.deepEqual(model.dates, ['2021-01-01', '2021-01-02']);
  assert.equal(
    model.heatmapRows.some(row => row.territorio === 'Málaga (distrito)'),
    false
  );

  const withoutSeniorData = createDistrictModel(
    districtRows,
    districtSeniorRows,
    'Málaga (distrito)',
    '2020-10-06'
  );
  assert.equal(withoutSeniorData.seniorRate, null);
});

test('Distritos evolution keeps the six historical districts sorted', () => {
  const model = createDistrictEvolutionModel(districtRows, districtSeniorRows);

  assert.deepEqual(model.districts.map(district => district.name), EVOLUTION_DISTRICTS);
  assert.deepEqual(
    model.districts.find(district => district.name === 'Málaga (distrito)')
      .rows.map(row => row.fecha),
    ['2021-01-01', '2021-01-02']
  );
  assert.deepEqual(
    model.seniorDistricts.find(district => district.name === 'Málaga (distrito)')
      .rows.map(row => row.fecha),
    ['2021-01-01', '2021-01-02']
  );
});

test('Distritos heatmap colours preserve the historical gradient ramp', () => {
  assert.equal(heatmapColor(0), '#e8f5b3');
  assert.equal(heatmapColor(62.5), '#fffcab');
  assert.equal(heatmapColor(125), '#ffc563');
  assert.equal(heatmapColor(187.5), '#ed754f');
  assert.equal(heatmapColor(250), '#aa4d50');
  assert.equal(heatmapColor(null), '#aa4d50');
  assert.notEqual(heatmapColor(25), '#e8f5b3');
  assert.notEqual(heatmapColor(25), '#fffcab');
});

test('Distritos export keeps the historical heatmap and district evolutions', () => {
  const model = createDistrictModel(
    exportedSummary.municipios,
    exportedSummary.mayores,
    'Málaga (distrito)',
    '2021-08-13'
  );
  const evolution = createDistrictEvolutionModel(
    exportedSummary.municipios,
    exportedSummary.mayores
  );

  assert.equal(model.latest.fecha, '2021-08-13');
  assert.equal(model.latest.territorio, 'Málaga (distrito)');
  assert.equal(model.seniorRate.territorio, 'Málaga (distrito)');
  assert.equal(model.dates.length, 210);
  assert.ok(model.municipalities.includes('Málaga (capital)'));
  assert.ok(!model.municipalities.includes('Málaga (distrito)'));
  assert.deepEqual(
    evolution.districts.map(district => district.name),
    EVOLUTION_DISTRICTS
  );
  assert.equal(
    evolution.districts.find(district => district.name === 'Málaga (distrito)')
      .rows.length,
    210
  );
  assert.equal(
    evolution.seniorDistricts.find(district => district.name === 'Málaga (distrito)')
      .rows.length,
    204
  );
});

const vaccinationRows = [
  {
    fecha: '2021-01-19',
    total: 163048,
    una_dosis: 163048,
    dos_dosis: 1773,
    poblacion: 8464411
  },
  {
    fecha: '2021-08-14',
    total: 11128985,
    una_dosis: 6289482,
    dos_dosis: 5393685,
    poblacion: 8464411
  }
];

test('Vacunas orders the historical series and calculates R percentages', () => {
  const model = createVaccinationModel(vaccinationRows);

  assert.deepEqual(
    model.rows.map(row => row.fecha),
    ['2021-01-19', '2021-08-14']
  );
  assert.equal(model.latest.porcentaje_una_dosis, 74.31);
  assert.equal(model.latest.porcentaje_dos_dosis, 63.72);
});

test('Vacunas age model keeps the historical groups at the latest date', () => {
  const model = createVaccinationAgeModel([
    {
      fecha: '2021-08-13',
      edades: '≥ 80 años',
      porcentaje_una_dosis: 104.68446202807147,
      porcentaje_dos_dosis: 103.00085123671151
    },
    {
      fecha: '2021-08-12',
      edades: '12 - 19 años',
      porcentaje_una_dosis: 40,
      porcentaje_dos_dosis: 1
    },
    {
      fecha: '2021-08-13',
      edades: '12 - 19 años',
      porcentaje_una_dosis: 47.33944564202484,
      porcentaje_dos_dosis: 1.1803582646993587
    }
  ]);

  assert.equal(model.latestDate, '2021-08-13');
  assert.deepEqual(model.rows.map(row => row.edades), ['12 - 19 años', '≥ 80 años']);
});

test('Vacunas export keeps both historical series and age groups', () => {
  const andalucia = createVaccinationModel(exportedSummary.vacunas);
  const malaga = createVaccinationModel(exportedSummary.vacunas_malaga);
  const ages = createVaccinationAgeModel(exportedSummary.vacunas_edad);

  assert.equal(andalucia.rows.length, 205);
  assert.equal(andalucia.latest.fecha, '2021-08-14');
  assert.equal(andalucia.latest.porcentaje_una_dosis, 74.31);
  assert.equal(andalucia.latest.porcentaje_dos_dosis, 63.72);

  assert.equal(malaga.rows.length, 153);
  assert.equal(malaga.latest.fecha, '2021-08-14');
  assert.equal(malaga.latest.porcentaje_una_dosis, 70.48);
  assert.equal(malaga.latest.porcentaje_dos_dosis, 60.7);

  assert.equal(ages.latestDate, '2021-08-13');
  assert.equal(ages.rows.length, 8);
  assert.deepEqual(ages.rows.map(row => row.edades), VACCINATION_AGE_GROUPS);
  assert.equal(ages.rows[0].porcentaje_una_dosis, 47.33944564202484);
  assert.equal(ages.rows.at(-1).porcentaje_dos_dosis, 103.00085123671151);
});

test('Vacunas table model paginates and searches the historical rows', () => {
  const model = createPagedTableModel(vaccinationRows, {
    search: '2021-08',
    sortKey: 'fecha',
    sortDirection: 'desc',
    page: 1,
    pageSize: 10
  });

  assert.deepEqual(model.rows.map(row => row.fecha), ['2021-08-14']);
  assert.equal(model.totalRows, 1);
});

test('Vacunas export reproduces both historical source series', () => {
  const cases = [
    ['../data/vacunas.csv', 'vacunas'],
    ['../data/vacunas_malaga.csv', 'vacunas_malaga']
  ];

  cases.forEach(([path, key]) => {
    const sourceRows = readCsv(path)
      .map(row => ({
        fecha: row.fecha,
        total: Number(row.total),
        una_dosis: Number(row.una_dosis),
        dos_dosis: Number(row.dos_dosis),
        poblacion: Number(row.poblacion)
      }))
      .sort((left, right) => left.fecha.localeCompare(right.fecha));
    const model = createVaccinationModel(exportedSummary[key]);

    assert.deepEqual(
      model.rows.map(row => ({
        fecha: row.fecha,
        total: row.total,
        una_dosis: row.una_dosis,
        dos_dosis: row.dos_dosis,
        poblacion: row.poblacion
      })),
      sourceRows
    );
  });
});

test('Hospitales export reproduces every source row', () => {
  const sourceRows = readCsv('../data/hospitales.csv')
    .map(row => ({
      fecha: row.fecha,
      total: Number(row.total),
      uci: Number(row.UCI),
      hospitalizados: Number(row.hospitalizados),
      ocupacion_hospitalizados: Number(row.ocupacion_hospitalizados),
      ocupacion_uci: Number(row.ocupacion_UCI),
      semanal: row.semanal === 'NA' ? null : Number(row.semanal),
      ocupacion_hospitalizados_anterior: Number(row.ocupacion_hospitalizados_anterior),
      ocupacion_uci_anterior: Number(row.ocupacion_UCI_anterior)
    }))
    .sort((left, right) => left.fecha.localeCompare(right.fecha));
  const model = createHospitalModel(exportedSummary.hospitales);

  assert.equal(model.rows.length, 396);
  assert.equal(model.rows.at(-1).fecha, '2021-08-14');
  assert.deepEqual(model.rows, sourceRows);
});
