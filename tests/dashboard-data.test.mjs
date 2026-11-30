import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  createAgeDistributionModel,
  createAgeHospitalisationModel,
  createAgeIncidenceModel,
  createSummaryModel,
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
