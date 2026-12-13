import assert from 'node:assert/strict';
import test from 'node:test';
import { LIMIT, Mission, PLAYER_Z } from '../src/mission.js';

const planet = { name: 'P', x: 11, y: 0, mu: 200, soft: 2, radius: 6 };
const idle = { x: 0, y: 0 };
const left = { x: -1, y: 0 };

function missionWith(bodies) {
  const mission = new Mission();
  mission.reset('running', { duration: 60, formations: [], bodies });
  return mission;
}

function targetAt(mission, x, depth = 26, kind = 'rock') {
  const target = mission.objects.find(item => !item.active);
  return Object.assign(target, {
    active: true, x, y: 0, z: PLAYER_Z - depth, kind, radius: kind === 'rock' ? 0.68 : 0.62,
  });
}

function fly(mission, steps, input = idle) {
  for (let i = 0; i < steps; i++) mission.step(0.05, input);
}

function checkProjection(mission, steps, input = idle) {
  const projected = mission.projectedPosition(steps * 0.05);
  fly(mission, steps, input);
  for (const axis of ['x', 'y']) {
    assert.ok(Math.abs(projected[axis] - mission[axis]) < 0.05,
      `${axis} previsto ${projected[axis]}, voo ${mission[axis]}`);
  }
}

test('o sonar conserva o tempo de dois segundos com e sem gravidade para alvos na rota', () => {
  for (const [bodies, x] of [[[], 0], [[planet], 1.4]]) {
    const mission = missionWith(bodies);
    const rock = targetAt(mission, x);
    const threat = mission.collisionThreat();
    assert.equal(threat?.target, rock);
    assert.ok(Math.abs(threat.seconds - 2) < 1e-9);
  }
});

for (const [steps, expectedX] of [[8, 2.1], [40, LIMIT.x]]) {
  test(`a projeção em ${steps} passos respeita o comando e o limite ao mudar de setor`, () => {
    const empty = missionWith([]);
    empty.step(0, { x: 1, y: 0 });
    assert.ok(Math.abs(empty.projectedPosition(steps * 0.05).x - expectedX) < 1e-9);
    const sector = missionWith([planet]);
    // O comando vertical deixa o eixo x livre para medir a deriva.
    const up = { x: 0, y: 1 };
    sector.step(0, up);
    checkProjection(sector, steps, up);
  });
}

test('sem comando a projeção junto a P coincide com quarenta passos de voo', () => {
  checkProjection(missionWith([planet]), 40);
});

test('com o comando à esquerda a projeção acompanha vinte passos de voo', () => {
  const mission = missionWith([planet]);
  mission.x = 2;
  mission.step(0, left);
  checkProjection(mission, 20, left);
});

test('a projeção acompanha uma lua em passagem e a deriva já acumulada', () => {
  const mission = missionWith([{ ...planet, x: 0, y: -9, at: 0 }]);
  fly(mission, 60);
  checkProjection(mission, 40);
});

const offsets = [-3, -2, -1, -0.7, 0.4, 0.7, 1.4, 2, 3];

function encounter(x) {
  const mission = missionWith([planet]);
  const rock = targetAt(mission, x);
  const predicted = mission.collisionThreat()?.target === rock;
  const shield = mission.shield;
  fly(mission, 45);
  return { predicted, hit: mission.shield < shield };
}

test('o aviso coincide com a perda de escudo nas nove trajetórias', () => {
  const outcomes = offsets.map(encounter);
  assert.deepEqual(outcomes.map(o => o.predicted), outcomes.map(o => o.hit));
});

test('o voo e o sonar identificam colisões em 0.4, 0.7 e 1.4', () => {
  const outcomes = offsets.map(encounter);
  for (const key of ['hit', 'predicted']) {
    assert.deepEqual(offsets.filter((_, i) => outcomes[i][key]), [0.4, 0.7, 1.4]);
  }
});

test('o destroço em 1.4 entra na rota prevista', () => {
  const mission = missionWith([planet]);
  const rock = targetAt(mission, 1.4);
  assert.equal(mission.collisionThreat()?.target, rock);
});

test('o destroço em -0.7 sai da rota prevista', () => {
  const mission = missionWith([planet]);
  targetAt(mission, -0.7);
  assert.equal(mission.collisionThreat(), null);
});

test('o sonar ignora a cápsula na rota e detecta o drone na mesma posição', () => {
  const mission = missionWith([planet]);
  targetAt(mission, 1.4, 26, 'leque');
  assert.equal(mission.collisionThreat(), null);
  const drone = targetAt(mission, 1.4, 26, 'drone');
  assert.equal(mission.collisionThreat()?.target, drone);
});

test('entre dois destroços na rota curva o sonar seleciona o mais próximo', () => {
  const mission = missionWith([planet]);
  const far = targetAt(mission, 1.4);
  const near = targetAt(mission, 1, 13);
  const threat = mission.collisionThreat();
  assert.equal(threat?.target, near);
  assert.equal(threat.seconds, 1);
  near.active = false;
  assert.equal(mission.collisionThreat()?.target, far);
});

test('o sonar inclui a borda distante e exclui o plano da nave e os alvos fora da faixa', () => {
  const mission = missionWith([]);
  for (const [depth, visible] of [[0, false], [-0.1, false], [54, true], [54.1, false]]) {
    const rock = targetAt(mission, 0, depth);
    assert.equal(mission.collisionThreat()?.target, visible ? rock : undefined);
    rock.active = false;
  }
});

test('sem campo, o sonar projeta o comando vertical diretamente até o encontro', () => {
  const mission = missionWith([]);
  mission.y = -0.4;
  mission.step(0, { x: 0, y: 1 });
  const seconds = 0.3;
  assert.equal(mission.projectedPosition(seconds).y, -0.4 + 3.25 * seconds);
});

for (const axis of ['x', 'y']) {
  test(`a deriva residual em ${axis} continua após a saída da lua`, () => {
    const mission = missionWith([]);
    mission[axis === 'x' ? 'driftX' : 'driftY'] = 1;
    const forecast = mission.projectedPosition(0.075);
    mission.step(0.05, idle);
    mission.step(0.025, idle);
    assert.ok(Math.abs(forecast[axis] - mission[axis]) < 1e-12);
  });
}

test('projeção de duração zero devolve a posição atual sob gravidade', () => {
  const mission = missionWith([planet]);
  mission.x = -1;
  mission.y = 0.5;
  let projected;
  assert.doesNotThrow(() => { projected = mission.projectedPosition(0); });
  assert.deepEqual(projected, { x: -1, y: 0.5 });
});

test('o sonar considera a lua que entra durante a previsão junto a um planeta', () => {
  const mission = missionWith([planet, { ...planet, x: -8, y: 2, at: 0.25 }]);
  const forecast = mission.projectedPosition(1);
  fly(mission, 20);
  for (const axis of ['x', 'y']) assert.ok(Math.abs(forecast[axis] - mission[axis]) < 1e-12);
});

test('a lua permanece ativa em z 49 e deixa de avançar depois da saída', () => {
  const mission = missionWith([{ ...planet, at: 0 }]);
  mission.step(0, idle);
  const moon = mission.bodies[0];
  moon.z = 48.35;
  mission.step(0.05, idle);
  assert.equal(moon.z, 49);
  assert.equal(moon.active, true);
  mission.step(0.05, idle);
  const exitZ = moon.z;
  assert.equal(moon.active, false);
  mission.step(0.05, idle);
  assert.equal(moon.z, exitZ);
});

test('sem corpos ativos o aviso usa a rota direta mesmo com uma lua por entrar', () => {
  const mission = missionWith([{ ...planet, at: 0.05 }]);
  mission.x = 1;
  mission.y = 1;
  const rock = targetAt(mission, 1, 26);
  rock.y = 1;
  assert.equal(mission.collisionThreat()?.target, rock);
  assert.deepEqual(mission.projectedPosition(2), { x: 1, y: 1 });
});

for (const withDrift of [false, true]) {
  test(`o contato tangencial conta como ameaça com deriva ${withDrift ? 'presente' : 'nula'}`, () => {
    const mission = missionWith([]);
    mission.y = 1;
    // A nave já está no limite e a deriva para fora mantém seu x fixo.
    mission.x = LIMIT.x;
    mission.driftX = withDrift ? 1 : 0;
    const rock = targetAt(mission, mission.x, 0.65);
    rock.y = 0;
    rock.radius = 0.76;
    assert.equal(mission.collisionThreat()?.target, rock);
  });
}

test('o sonar mede a separação vertical no passo exato em que o drone chega', () => {
  const mission = missionWith([]);
  mission.y = 1;
  mission.x = LIMIT.x;
  mission.driftX = 1;
  const drone = targetAt(mission, mission.x, 0.65, 'drone');
  drone.y = 1;
  drone.vy = 12;
  assert.equal(mission.collisionThreat()?.target, drone);
  const shield = mission.shield;
  fly(mission, 1);
  assert.equal(mission.shield, shield - 1);
});

test('no limite de precisão temporal, a projeção mantém a posição atual', () => {
  const mission = missionWith([planet]);
  mission.step(0, left);
  assert.deepEqual(mission.projectedPosition(1e-9), { x: mission.x, y: mission.y });
});
