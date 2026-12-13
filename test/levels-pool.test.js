import assert from 'node:assert/strict';
import test from 'node:test';
import { validateLevel } from '../src/sim/levels.js';

function rockWave(at, count) {
  return { at, objects: Array.from({ length: count }, () => ['rock', 0, 0]) };
}

for (const malformed of [null, 7]) {
  test(`onda ${malformed} é diagnosticada e preserva o início da janela do reservatório`, () => {
    const waves = [rockWave(1, 9), rockWave(1.9, 8)];
    const control = validateLevel({ duration: 30, formations: waves });
    assert.equal(control.length, 1);
    assert.match(control[0], /reservatório/i);
    assert.match(control[0], /a partir de 1s/);

    let problems;
    assert.doesNotThrow(() => {
      problems = validateLevel({ duration: 30, formations: [malformed, ...waves] });
    });
    assert.equal(problems.length, 2);
    const pool = problems.find(problem => /reservatório/i.test(problem));
    assert.match(pool, /a partir de 1s/);
    assert.doesNotMatch(pool, /undefined/);
    assert.match(problems.find(problem => problem !== pool), /onda/i);
  });
}
