import assert from 'node:assert/strict';
import test from 'node:test';
import { Mission } from '../src/mission.js';

const planet = { name: 'P', x: 11, y: 0, mu: 200, soft: 2, radius: 6 };
const idle = { x: 0, y: 0 };

function sector(objects, bodies = [planet], later = []) {
  const mission = new Mission();
  mission.reset('running', { duration: 60, formations: [{ at: 0, objects }, ...later], bodies });
  return mission;
}

function advance(mission, steps) {
  for (let i = 0; i < steps; i++) mission.step(0.05, idle);
}

function activeObject(mission, kind) {
  const object = mission.objects.find(item => item.active && item.kind === kind);
  assert.ok(object, `esperado objeto ativo: ${kind}`);
  return object;
}

test('o destroço acelera e se desloca para o planeta à direita', () => {
  const mission = sector([['rock', 0, 0]]);
  advance(mission, 40);
  const rock = activeObject(mission, 'rock');
  assert.ok(rock.x > 0, `esperado x > 0, obtido ${rock.x}`);
  assert.ok(rock.vx > 0);
  assert.equal(rock.y, 0);
});

test('o drone que parte à esquerda ganha velocidade para a direita', () => {
  const mission = sector([['drone', -2, 0]]);
  advance(mission, 40);
  const drone = activeObject(mission, 'drone');
  assert.ok(drone.x > -2);
  assert.ok(drone.vx > 0);
});

test('o planeta abaixo atrai o destroço para baixo', () => {
  const mission = sector([['rock', 0, 0]], [{ ...planet, x: 0, y: -11 }]);
  advance(mission, 40);
  const rock = activeObject(mission, 'rock');
  assert.ok(rock.y < 0);
  assert.ok(rock.vy < 0);
});

test('a cápsula conserva posição e velocidade laterais junto ao planeta', () => {
  const mission = sector([['leque', 0, 0]]);
  advance(mission, 40);
  const capsule = activeObject(mission, 'leque');
  assert.deepEqual([capsule.x, capsule.y, capsule.vx, capsule.vy], [0, 0, 0, 0]);
});

test('o pulso mantém o x do disparo enquanto o campo desvia o drone', () => {
  const mission = sector([['drone', -2, 0]]);
  mission.step(0.05, { ...idle, fire: true });
  const shot = mission.shots.find(item => item.active);
  assert.ok(shot);
  const originX = mission.x;
  advance(mission, 10);
  assert.equal(shot.active, true);
  assert.equal(shot.x, originX);
  assert.ok(activeObject(mission, 'drone').x > -2);
});

test('sem corpos o destroço conserva as coordenadas e a velocidade lateral zero', () => {
  const mission = sector([['rock', 1, 0.5]], []);
  advance(mission, 40);
  const rock = activeObject(mission, 'rock');
  assert.deepEqual([rock.x, rock.y, rock.vx, rock.vy], [1, 0.5, 0, 0]);
});

test('a onda seguinte reaproveita o item e zera a velocidade nos dois eixos', () => {
  const mission = sector([['rock', 0, 1]], [planet], [{ at: 5, objects: [['leque', 1, 0]] }]);
  advance(mission, 40);
  const rock = activeObject(mission, 'rock');
  assert.ok(rock.vx > 0 && rock.vy < 0);
  advance(mission, 50);
  assert.equal(rock.active, false);
  advance(mission, 11);
  const capsule = activeObject(mission, 'leque');
  assert.equal(capsule, rock);
  assert.deepEqual([capsule.vx, capsule.vy], [0, 0]);
});

test('o destroço acumula velocidade entre o vigésimo e o quadragésimo passo', () => {
  const mission = sector([['rock', 0, 0]]);
  advance(mission, 20);
  const firstSpeed = activeObject(mission, 'rock').vx;
  advance(mission, 20);
  assert.ok(activeObject(mission, 'rock').vx > firstSpeed);
});
