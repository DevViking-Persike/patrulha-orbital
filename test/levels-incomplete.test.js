import assert from 'node:assert/strict';
import test from 'node:test';
import { validateLevel } from '../src/sim/levels.js';

function level(...formations) {
  return { duration: 30, formations };
}

function expectProblems(input, ...patterns) {
  let problems;
  assert.doesNotThrow(() => { problems = validateLevel(input); });
  assert.ok(Array.isArray(problems));
  assert.equal(problems.length, patterns.length);
  for (const pattern of patterns) {
    assert.ok(problems.some(problem => typeof problem === 'string' && pattern.test(problem)),
      `Esperava ${pattern} na lista ${JSON.stringify(problems)}`);
  }
}

test('onda sem objects informa problema nos objetos', () => {
  expectProblems(level({ at: 1 }), /objetos/i);
});

test('onda com texto em objects informa problema nos objetos', () => {
  expectProblems(level({ at: 1, objects: 'drone' }), /objetos/i);
});

for (const [description, object] of [
  ['nulo', null],
  ['sem as duas coordenadas', ['rock']],
  ['sem a coordenada y', ['rock', 0]],
  ['com texto em x', ['rock', 'a', 0]],
  ['com NaN em y', ['rock', 0, NaN]],
  ['representado por texto', 'rock'],
]) {
  test(`objeto ${description} informa problema de coordenada`, () => {
    expectProblems(level({ at: 1, objects: [object] }), /coordenada/i);
  });
}

test('onda sem at numérico informa problema de ordem', () => {
  const objects = [['drone', 0, 0]];
  expectProblems(level({ objects }), /ordem/i);
  expectProblems(level({ at: '1', objects }), /ordem/i);
});

test('fase sem formations informa problema nas ondas', () => {
  expectProblems({ duration: 30 }, /ondas/i);
});

test('fase com formations nulo informa problema nas ondas', () => {
  expectProblems({ duration: 30, formations: null }, /ondas/i);
});

test('onda sem objetos permite detectar o tipo inválido na onda seguinte', () => {
  expectProblems(level({ at: 1 }, { at: 2, objects: [['asteroide', 0, 0]] }), /objetos/i, /tipo/i);
});

test('onda sem objects não ocupa vaga no reservatório já cheio', () => {
  const objects = Array.from({ length: 16 }, () => ['rock', 0, 0]);
  expectProblems(level({ at: 1, objects }, { at: 2 }), /objetos/i);
});

test('a primeira onda pode começar no instante zero', () => {
  expectProblems(level({ at: 0, objects: [['rock', 0, 0]] }));
});

test('duas ondas podem começar no mesmo instante', () => {
  expectProblems(level(
    { at: 1, objects: [['rock', 0, 0]] },
    { at: 1, objects: [['drone', 0, 0]] },
  ));
});
