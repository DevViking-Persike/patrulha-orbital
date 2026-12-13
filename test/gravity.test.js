import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pullAt } from '../src/sim/gravity.js';

const point = { x: 0, y: 0, z: -5 };
const right = { x: 10, y: 0, z: -5, mu: 100 };
const left = { ...right, x: -10 };
const above = { ...right, x: 0, y: 10 };
const coincident = { ...point, mu: 100 };

function checkPull(bodies, at, expectedX, expectedY) {
  const pull = pullAt(bodies, at);
  for (const [axis, expected] of [['x', expectedX], ['y', expectedY]]) {
    const actual = pull?.[axis];
    assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= 1e-9,
      `${axis}: esperado ${expected}, obtido ${actual}`);
  }
}

test('sem corpos a atração é zero', () => {
  checkPull([], point, 0, 0);
});

test('um corpo à direita atrai pela lei do inverso do quadrado', () => {
  checkPull([right], point, 1, 0);
});

test('reduzir a distância à metade quadruplica a atração', () => {
  checkPull([right], { ...point, x: 5 }, 4, 0);
});

test('um corpo abaixo atrai para baixo', () => {
  checkPull([{ ...above, y: -10 }], point, 0, -1);
});

test('um corpo à esquerda atrai para a esquerda', () => {
  checkPull([left], point, -1, 0);
});

test('separação em z reduz a atração lateral', () => {
  checkPull([{ ...right, z: 5 }], point, 1000 / 200 ** 1.5, 0);
});

test('a atração diagonal tem componentes proporcionais ao deslocamento', () => {
  checkPull([{ ...right, x: 3, y: 4, mu: 250 }], point, 6, 8);
});

test('atrações opostas de igual intensidade se cancelam', () => {
  checkPull([right, left], point, 0, 0);
});

test('atrações perpendiculares se somam', () => {
  checkPull([right, above], point, 1, 1);
});

test('soft reduz a intensidade da atração', () => {
  checkPull([{ ...right, soft: 10 }], point, 1000 / 200 ** 1.5, 0);
});

test('um corpo coincidente com soft positivo contribui com zero', () => {
  checkPull([{ ...coincident, soft: 2 }], point, 0, 0);
});

test('um corpo coincidente sem soft produz atração zero e finita', () => {
  checkPull([coincident], point, 0, 0);
});

test('um corpo inativo não interfere na atração dos ativos', () => {
  checkPull([{ ...right, active: false }, { ...above, active: true }], point, 0, 1);
});
