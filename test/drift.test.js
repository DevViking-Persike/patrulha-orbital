import assert from 'node:assert/strict';
import test from 'node:test';
import { LIMIT, Mission } from '../src/mission.js';

const planet = { name: 'P', x: 11, y: 0, mu: 200, soft: 2, radius: 6 };

function fly(bodies, steps, x = 0) {
  const mission = new Mission();
  mission.reset('running', { duration: 60, formations: [], bodies });
  for (let i = 0; i < steps; i++) mission.step(0.05, { x, y: 0 });
  return mission;
}

test('planeta à direita desloca a nave sem comando', () => {
  const m = fly([planet], 40);
  assert.ok(m.x > 0.5, `esperado x > 0.5, obtido ${m.x}`);
  assert.ok(m.driftX > 0);
  assert.equal(m.y, 0);
});

test('planeta abaixo desloca a nave para baixo', () => {
  const m = fly([{ ...planet, x: 0, y: -11 }], 40);
  assert.ok(m.y < -0.3);
  assert.ok(m.driftY < 0);
  assert.equal(m.x, 0);
});

test('o comando à esquerda vence a deriva para a direita', () => {
  const m = fly([planet], 20, -1);
  assert.ok(m.x < -2.5);
  assert.ok(m.driftX > 0);
});

test('o limite do corredor contém a nave mesmo com deriva para fora', () => {
  const m = fly([planet], 20, 1);
  assert.equal(m.x, LIMIT.x);
  assert.ok(m.driftX > 0);
  m.step(0.05, { x: 0, y: 0 });
  assert.equal(m.x, LIMIT.x);
});

test('em campo quase constante a deriva tende a 2 u/s', () => {
  const m = fly([{ ...planet, x: 1000, mu: 3000000, soft: 0, radius: 1 }], 200);
  assert.ok(m.driftX >= 1.96 && m.driftX <= 2.04);
});

test('sem corpos e sem comando a posição e a deriva permanecem zeradas', () => {
  const m = fly([], 40);
  assert.deepEqual([m.x, m.y, m.driftX, m.driftY], [0, 0, 0, 0]);
});

test('sem corpos o comando desloca a nave 0,525 sem introduzir deriva', () => {
  const m = fly([], 2, 1);
  assert.ok(Math.abs(m.x - 0.525) <= 1e-9);
  assert.deepEqual([m.driftX, m.driftY], [0, 0]);
});

test('reset zera a deriva acumulada e a posição', () => {
  const m = fly([planet], 40);
  assert.ok(m.driftX > 0);
  m.reset();
  assert.deepEqual([m.driftX, m.driftY, m.x], [0, 0, 0]);
});

test('no primeiro passo a deriva move a nave e moveX continua zero', () => {
  const m = fly([planet], 1);
  const expectedDrift = 200 * 11 / (11 ** 2 + 2 ** 2) ** 1.5 * 0.05;
  assert.equal(m.moveX, 0);
  assert.ok(Math.abs(m.driftX - expectedDrift) <= 1e-9);
  assert.ok(Math.abs(m.x - expectedDrift * 0.05) <= 1e-9);
});
