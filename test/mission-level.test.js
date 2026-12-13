import assert from 'node:assert/strict';
import { test } from 'node:test';
import formations from '../src/formations.json' with { type: 'json' };
import { DURATION, Mission } from '../src/mission.js';

const fase = { duration: 60, formations: [{ at: 1, objects: [['rock', 1, 0.5]] }] };
const parado = { x: 0, y: 0 };

function iniciarFase() {
  const mission = new Mission();
  mission.reset('running', fase);
  return mission;
}

function avancar(mission, passos) {
  for (let i = 0; i < passos; i++) mission.step(0.05, parado);
}

function ativos(mission) {
  return mission.objects.filter(objeto => objeto.active);
}

test('uma missão nova dura 45 segundos', () => {
  assert.equal(new Mission().duration, 45);
});

test('a fase inicial usa as formações originais e lança a primeira onda', () => {
  const mission = new Mission();
  assert.deepEqual(mission.level?.formations, formations);
  mission.reset();
  mission.elapsed = formations[0].at;
  mission.step(0, parado);
  assert.deepEqual(ativos(mission).map(({ kind, x, y }) => [kind, x, y]), formations[0].objects);
});

test('após 21 passos a rocha da fase está ativa nas coordenadas da onda', () => {
  const mission = iniciarFase();
  avancar(mission, 21);
  assert.deepEqual(ativos(mission).map(({ kind, x, y }) => [kind, x, y]), [['rock', 1, 0.5]]);
});

test('após 19 passos ainda não há objetos ativos', () => {
  const mission = iniciarFase();
  avancar(mission, 19);
  assert.equal(ativos(mission).length, 0);
});

test('no instante da onda a rocha entra em z = −59', () => {
  const mission = iniciarFase();
  mission.elapsed = 1;
  mission.step(0, parado);
  assert.deepEqual(ativos(mission).map(({ kind, z }) => [kind, z]), [['rock', -59]]);
});

test('ao vencer com escudo o relógio para em 60 segundos', () => {
  const mission = iniciarFase();
  mission.elapsed = 59.99;
  mission.step(0.05, parado);
  assert.equal(mission.state, 'won');
  assert.equal(mission.elapsed, 60);
});

test('a fase de 60 segundos continua em voo aos 45,5 segundos', () => {
  const mission = iniciarFase();
  mission.elapsed = 45.5;
  mission.step(0.05, parado);
  assert.equal(mission.state, 'running');
});

test('reset seleciona a fase recebida e sua duração', () => {
  const mission = iniciarFase();
  assert.equal(mission.level, fase);
  assert.equal(mission.duration, 60);
});

test('reset sem argumentos recomeça a mesma fase do zero', () => {
  const mission = iniciarFase();
  avancar(mission, 21);
  mission.reset();
  assert.equal(mission.level, fase);
  assert.equal(mission.duration, 60);
  assert.equal(mission.elapsed, 0);
  assert.equal(mission.waveIndex, 0);
  assert.equal(mission.state, 'running');
});

test('reset em ready preserva a duração da fase jogada', () => {
  const mission = iniciarFase();
  avancar(mission, 21);
  mission.reset('ready');
  assert.equal(mission.state, 'ready');
  assert.equal(mission.duration, 60);
});

test('DURATION conserva a duração padrão mesmo ao jogar uma fase de 60 segundos', () => {
  const mission = iniciarFase();
  assert.equal(DURATION, 45);
  assert.equal(mission.duration, 60);
});
