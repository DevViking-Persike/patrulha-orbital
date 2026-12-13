import assert from 'node:assert/strict';
import test from 'node:test';
import { PLAYER_Z } from '../src/mission.js';
import { gravityReadout } from '../src/sim/instruments.js';

function body(overrides = {}) {
  return { active: true, name: 'Tártaro', x: 1000, y: 0, z: PLAYER_Z, mu: 2362500, soft: 0, ...overrides };
}

function read(...bodies) {
  const result = gravityReadout({ x: 0, y: 0, bodies });
  assert.ok(result, 'esperava uma leitura do instrumento');
  return result;
}

test('sem corpos, o instrumento mostra GRAVIDADE —', () => {
  const result = read();
  assert.equal(result.active, false);
  assert.equal(result.strength, 0);
  assert.equal(result.text, 'GRAVIDADE —');
});

test('Tártaro à direita produz uma leitura de 50%', () => {
  const result = read(body());
  assert.equal(result.active, true);
  assert.ok(Math.abs(result.strength - 0.5) <= 0.01);
  assert.equal(result.arrow, '→');
  assert.equal(result.name, 'TÁRTARO');
  assert.equal(result.text, 'TÁRTARO 50% →');
});

for (const [x, y, arrow] of [
  [-1000, 0, '←'], [0, 1000, '↑'], [0, -1000, '↓'],
  [1000, 1000, '↗'], [-1000, -1000, '↙'],
  [-1000, 1000, '↖'], [1000, -1000, '↘'],
]) {
  test(`atração para (${x}, ${y}) aponta ${arrow}`, () => {
    assert.equal(read(body({ x, y })).arrow, arrow);
  });
}

test('a leitura satura em 100%', () => {
  const result = read(body({ mu: 9000000 }));
  assert.equal(result.strength, 1);
  assert.equal(result.text, 'TÁRTARO 100% →');
});

test('atração abaixo de 5% deixa o instrumento inativo', () => {
  const result = read(body({ mu: 100000 }));
  assert.equal(result.active, false);
  assert.equal(result.text, 'GRAVIDADE —');
});

test('a leitura usa a atração resultante e o nome do corpo que mais puxa', () => {
  const result = read(body({ name: 'A', x: -1000, mu: 945000 }), body({ name: 'B' }));
  assert.equal(result.name, 'B');
  assert.equal(result.arrow, '→');
  assert.equal(result.text, 'B 30% →');
});

test('um corpo inativo não contribui para a leitura', () => {
  const result = read(body({ active: false }));
  assert.equal(result.active, false);
  assert.equal(result.strength, 0);
  assert.equal(result.text, 'GRAVIDADE —');
});
