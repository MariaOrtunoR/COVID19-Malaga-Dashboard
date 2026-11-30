import test from 'node:test';
import assert from 'node:assert/strict';

import {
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
