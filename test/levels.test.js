import assert from 'node:assert/strict';
import { test } from 'node:test';
import formations from '../src/formations.json' with { type: 'json' };
import { LEVELS, validateLevel } from '../src/sim/levels.js';

test('os setores seguem a sequência da campanha', () => {
  assert.deepEqual(LEVELS.map(level => level.id), ['cerbero', 'tartaro', 'hecate']);
});

test('as três fases têm os números e durações previstos', () => {
  assert.deepEqual(LEVELS.map(level => level.number), [1, 2, 3]);
  assert.deepEqual(LEVELS.map(level => level.duration), [45, 60, 75]);
});

test('os nomes identificam os três setores', () => {
  assert.deepEqual(LEVELS.map(level => level.name), [
    'Cinturão de Cérbero', 'Maré de Tártaro', 'Luas de Hécate',
  ]);
});

test('Cérbero usa as formações originais da missão', () => {
  assert.equal(LEVELS[0]?.formations, formations);
});

test('cada fase da campanha passa na validação', () => {
  assert.deepEqual(LEVELS.map(level => validateLevel(level)), [[], [], []]);
});

for (const [number, waves, drones, leque, ion] of [[2, 18, 24, 1, 1], [3, 24, 34, 2, 2]]) {
  test(`a fase ${number} tem as ondas, drones e cápsulas exigidos`, () => {
    const wavesInLevel = LEVELS[number - 1]?.formations;
    assert.ok(wavesInLevel?.length >= waves, `esperadas pelo menos ${waves} ondas`);
    const kinds = wavesInLevel.flatMap(wave => wave.objects.map(([kind]) => kind));
    for (const [kind, minimum] of [['drone', drones], ['leque', leque], ['ion', ion]]) {
      assert.ok(kinds.filter(item => item === kind).length >= minimum,
        `esperados pelo menos ${minimum} objetos do tipo ${kind}`);
    }
  });
}

function wave(at, object = ['drone', 0, 0], count = 1) {
  return { at, objects: Array.from({ length: count }, () => [...object]) };
}

for (const [scenario, waves] of [
  ['uma fase mínima', [wave(1)]],
  ['a última onda cinco segundos antes do fim', [wave(25)]],
  ['uma rocha na borda do corredor', [wave(1, ['rock', 3.4, 1.64])]],
  ['17 objetos em ondas separadas por cinco segundos', [wave(1, undefined, 9), wave(6, undefined, 8)]],
]) {
  test(`o validador aceita ${scenario}`, () => {
    assert.deepEqual(validateLevel({ duration: 30, formations: waves }), []);
  });
}

for (const [scenario, waves, defect] of [
  ['ondas fora de sequência', [wave(10), wave(8)], /ordem/i],
  ['onda com tempo negativo', [wave(-1)], /ordem/i],
  ['última onda perto demais do fim', [wave(27)], /fim/i],
  ['objeto desconhecido', [wave(1, ['asteroide', 0, 0])], /tipo/i],
  ['rocha além do limite horizontal', [wave(1, ['rock', 3.5, 0])], /limite/i],
  ['rocha além do limite vertical', [wave(1, ['rock', 0, -1.7])], /limite/i],
  ['17 objetos em ondas separadas por um segundo', [wave(1, undefined, 9), wave(2, undefined, 8)], /reservatório/i],
]) {
  test(`o validador aponta um problema para ${scenario}`, () => {
    const problems = validateLevel({ duration: 30, formations: waves });
    assert.ok(Array.isArray(problems), 'esperada uma lista de problemas');
    assert.equal(problems.length, 1);
    assert.match(problems[0], defect);
  });
}
