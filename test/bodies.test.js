import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as flight from '../src/mission.js';
import { LEVELS, validateLevel } from '../src/sim/levels.js';

const planet = { name: 'P', x: 11, y: -3, mu: 200, soft: 2, radius: 6 };
const level = { duration: 60, formations: [] };
const passing = { ...planet, at: 2 };

function problems(...bodies) {
  return validateLevel({ ...level, bodies });
}

function start(data) {
  const mission = new flight.Mission();
  mission.reset('running', data);
  return mission;
}

function advance(mission, seconds) {
  for (let step = 0; step < seconds * 20; step++) {
    mission.step(0.05, { x: 0, y: 0 });
  }
}

test('Cérbero tem uma lista vazia de corpos', () => {
  assert.deepEqual(LEVELS[0].bodies, []);
});

test('Tártaro é o único corpo da segunda fase e fica fixo à direita e abaixo', () => {
  const bodies = LEVELS[1].bodies;
  assert.equal(bodies?.length, 1);
  const [body] = bodies;
  assert.equal(body.name, 'Tártaro');
  assert.equal(body.at, undefined);
  assert.ok(body.x > 0 && body.y < 0);
});

test('ao menos quatro luas passam alternadamente pelos dois lados de Hécate', () => {
  const bodies = LEVELS[2].bodies;
  assert.ok(bodies?.length >= 4);
  for (const [i, body] of bodies.entries()) {
    assert.ok(Number.isFinite(body.at));
    assert.ok(Math.abs(body.x) > 0);
    if (i > 0) assert.ok(body.x * bodies[i - 1].x < 0);
  }
});

test('as listas de corpos publicadas nas três fases passam na validação', () => {
  for (const data of LEVELS) {
    assert.ok(Array.isArray(data.bodies), data.name);
    assert.deepEqual(validateLevel(data), []);
  }
});

test('o planeta de referência tem massa válida e perde a validade com massa negativa', () => {
  assert.deepEqual(problems(planet), []);
  assert.match(problems({ ...planet, mu: -1 }).join(' '), /massa/i);
});

test('a altura permite um corpo acima do corredor até o limite de folga', () => {
  const above = { ...planet, x: 0, y: 6, mu: 20, soft: 1, radius: 2 };
  assert.deepEqual(problems(above), []);
  const boundary = flight.LIMIT.y + 0.5 + above.radius;
  assert.deepEqual(problems({ ...above, y: boundary }), []);
  assert.match(problems({ ...above, y: boundary - 0.01 }).join(' '), /corredor/i);
});

for (const [scenario, body, defect] of [
  ['corpo dentro do corredor', { x: 5, y: 0, mu: 5, soft: 1, radius: 2 }, /corredor/i],
  ['massa zero', { mu: 0 }, /massa/i],
  ['raio zero', { radius: 0 }, /raio/i],
  ['passagem perto do fim', { at: 58 }, /fim/i],
]) {
  test('o validador identifica ' + scenario, () => {
    const found = problems({ ...planet, ...body });
    assert.equal(found.length, 1);
    assert.match(found[0], defect);
  });
}

test('o suavizador precisa ser não negativo', () => {
  assert.deepEqual(problems({ ...planet, soft: 0 }), []);
  assert.equal(problems({ ...planet, soft: -1 }).length, 1);
});

test('atração forte demais perto da borda do corredor é sinalizada', () => {
  assert.match(problems({ ...planet, y: 0, mu: 2000 }).join(' '), /atração/i);
});

test('cada passagem é avaliada isoladamente junto com os corpos fixos', () => {
  const fixed = { ...planet, y: 0, mu: 180 };
  const moon = { ...fixed, at: 10 };
  assert.deepEqual(problems(moon, { ...moon, at: 20 }), []);
  assert.deepEqual(problems(fixed), []);
  assert.match(problems(fixed, moon).join(' '), /atração/i);
});

test('a atração vertical também precisa ser vencível', () => {
  assert.match(problems({ ...planet, x: 0, y: -10, mu: 600 }).join(' '), /atração/i);
});

test('duas passagens precisam de pelo menos seis segundos de intervalo', () => {
  const first = { ...passing, at: 10 };
  const found = problems(first, { ...passing, at: 13 });
  assert.equal(found.length, 1);
  assert.match(found[0], /intervalo/i);
  assert.deepEqual(problems(first, { ...passing, at: 16 }), []);
});

test('a missão aceita fase antiga sem corpos', () => {
  assert.deepEqual(start(level).bodies, []);
});

test('o planeta começa ativo e mantém posição e propriedades após dois segundos', () => {
  const mission = start({ ...level, bodies: [planet] });
  function checkPlanet() {
    const body = mission.bodies?.[0];
    assert.equal(body?.active, true);
    for (const [key, value] of Object.entries(planet)) assert.equal(body[key], value, key);
    assert.equal(body.z, flight.PLAYER_Z);
  }
  checkPlanet();
  advance(mission, 2);
  checkPlanet();
});

for (const [seconds, active] of [[1, false], [3, true], [12, false]]) {
  test('estado da lua aos ' + seconds + ' segundos', () => {
    const mission = start({ ...level, bodies: [passing] });
    advance(mission, seconds);
    const body = mission.bodies?.[0];
    assert.equal(body?.active, active);
    if (active) assert.ok(Math.abs(body.z - (-59 + 13)) <= 0.7, 'z = ' + body.z);
  });
}

test('a lua avança também no passo de entrada', () => {
  const mission = start({ ...level, bodies: [passing] });
  for (let i = 0; i < 64; i++) mission.step(1 / 32, { x: 0, y: 0 });
  assert.equal(mission.bodies?.[0]?.z, -59 + 13 / 32);
});

test('reset rearma a passagem da lua', () => {
  const mission = start({ ...level, bodies: [passing] });
  advance(mission, 12);
  mission.reset();
  assert.equal(mission.bodies?.[0]?.active, false);
  advance(mission, 3);
  assert.equal(mission.bodies[0].active, true);
});

test('a missão publica o estabilizador e as velocidades de comando', () => {
  assert.equal(flight.STABILIZER, 1.5);
  assert.deepEqual(flight.MOVE_SPEED, { x: 5.25, y: 3.25 });
});
