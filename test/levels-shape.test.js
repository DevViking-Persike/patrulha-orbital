import assert from 'node:assert/strict';
import test from 'node:test';
import { validateLevel } from '../src/sim/levels.js';

function problemsFor(formations) {
  let problems;
  assert.doesNotThrow(() => {
    problems = validateLevel({ duration: 30, formations });
  });
  return problems;
}

for (const [label, object] of [
  ['lista de quatro itens', ['rock', 0, 0, 9]],
  ['objeto com índices numéricos', { 0: 'rock', 1: 0, 2: 0 }],
]) {
  test(`${label} gera um único problema de coordenada`, () => {
    const problems = problemsFor([{ at: 1, objects: [object] }]);
    assert.equal(problems.length, 1);
    assert.match(problems[0], /coordenada/i);
  });
}

for (const wave of [null, 7, 'texto']) {
  test(`onda ${wave} gera um único problema de onda`, () => {
    const problems = problemsFor([wave]);
    assert.equal(problems.length, 1);
    assert.match(problems[0], /onda/i);
  });
}

test('a validação detecta um tipo desconhecido mesmo depois de uma onda nula', () => {
  const problems = problemsFor([null, { at: 1, objects: [['asteroide', 0, 0]] }]);
  assert.equal(problems.length, 2);
  const typeProblems = problems.filter(problem => /tipo/i.test(problem));
  assert.equal(typeProblems.length, 1);
  assert.match(problems.find(problem => problem !== typeProblems[0]), /onda/i);
});
