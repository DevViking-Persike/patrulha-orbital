// Testes de caracterização: fixam o comportamento da missão como estava antes
// da campanha de três fases, para as próximas tasks não o quebrarem sem aviso.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DURATION, LIMIT, MAX_SHIELD, Mission, PLAYER_Z, WEAPONS, isPickup,
} from '../src/mission.js';

const PARADO = { x: 0, y: 0 };

function emVoo() {
  const mission = new Mission();
  mission.reset();
  return mission;
}

function colocar(mission, kind, x, y, z) {
  const target = mission.objects.find(item => !item.active);
  Object.assign(target, { active: true, kind, x, y, z, radius: kind === 'rock' ? 0.68 : 0.62 });
  return target;
}

function proximo(atual, esperado) {
  assert.ok(Math.abs(atual - esperado) < 1e-9, `${atual} deveria ser ${esperado}`);
}

test('a missão nasce pronta e só anda depois de iniciada', () => {
  const mission = new Mission();
  assert.equal(mission.state, 'ready');
  mission.step(1, { x: 1, y: 1 });
  assert.equal(mission.elapsed, 0);
  assert.equal(mission.x, 0);
});

test('reset inicia o voo com escudo cheio e a arma Pulso', () => {
  const mission = emVoo();
  assert.equal(mission.state, 'running');
  assert.equal(mission.shield, MAX_SHIELD);
  assert.equal(mission.weapon, 'pulso');
  assert.equal(mission.score, 0);
});

test('o comando lateral move a nave a 5,25 unidades por segundo', () => {
  const mission = emVoo();
  mission.step(0.1, { x: 1, y: 0 });
  proximo(mission.x, 0.525);
  assert.equal(mission.y, 0);
});

test('o comando vertical move a nave a 3,25 unidades por segundo', () => {
  const mission = emVoo();
  mission.step(0.1, { x: 0, y: -1 });
  proximo(mission.y, -0.325);
});

test('a diagonal não fica mais rápida que um eixo sozinho', () => {
  const mission = emVoo();
  mission.step(0.1, { x: 1, y: 1 });
  proximo(mission.moveX, 5.25 / Math.SQRT2);
  proximo(mission.moveY, 3.25 / Math.SQRT2);
});

test('a nave não sai dos limites do corredor', () => {
  const mission = emVoo();
  for (let i = 0; i < 40; i++) mission.step(0.05, { x: 1, y: 1 });
  assert.equal(mission.x, LIMIT.x);
  assert.equal(mission.y, LIMIT.y);
});

test('a primeira formação entra aos 0,6 s com um drone no centro', () => {
  const mission = emVoo();
  mission.step(0.05, PARADO);
  assert.equal(mission.objects.filter(item => item.active).length, 0);
  for (let i = 0; i < 11; i++) mission.step(0.05, PARADO);
  const ativos = mission.objects.filter(item => item.active);
  assert.equal(ativos.length, 1);
  assert.equal(ativos[0].kind, 'drone');
  assert.equal(ativos[0].x, 0);
  assert.equal(ativos[0].y, 0);
});

test('o Pulso dispara um tiro à frente da nave e respeita o intervalo', () => {
  const mission = emVoo();
  mission.step(0, { ...PARADO, fire: true });
  const tiros = mission.shots.filter(item => item.active);
  assert.equal(tiros.length, 1);
  proximo(tiros[0].z, PLAYER_Z - 0.55);
  mission.step(0.05, { ...PARADO, fire: true });
  assert.equal(mission.shots.filter(item => item.active).length, 1);
});

test('derrubar um drone vale 100 pontos', () => {
  const mission = emVoo();
  const drone = colocar(mission, 'drone', 0, 0, -10);
  for (let i = 0; i < 6; i++) mission.step(0.05, { ...PARADO, fire: true });
  assert.equal(drone.active, false);
  assert.equal(mission.score, 100);
  assert.equal(mission.effects.filter(item => item.active).length, 1);
});

test('o Pulso não quebra destroços', () => {
  const mission = emVoo();
  const rock = colocar(mission, 'rock', 0, 0, -10);
  for (let i = 0; i < 4; i++) mission.step(0.05, { ...PARADO, fire: i === 0 });
  assert.equal(rock.active, true);
  assert.equal(mission.score, 0);
  assert.equal(mission.shots.filter(item => item.active).length, 0);
});

test('o Íon quebra destroços sem pontuar', () => {
  const mission = emVoo();
  mission.weapon = 'ion';
  mission.ammo = WEAPONS.ion.ammo;
  const rock = colocar(mission, 'rock', 0, 0, -10);
  for (let i = 0; i < 4; i++) mission.step(0.05, { ...PARADO, fire: i === 0 });
  assert.equal(rock.active, false);
  assert.equal(mission.score, 0);
  assert.equal(mission.ammo, WEAPONS.ion.ammo - 1);
});

test('bater num destroço tira um ponto de escudo', () => {
  const mission = emVoo();
  colocar(mission, 'rock', 0, 0, PLAYER_Z - 0.5);
  mission.step(0.05, PARADO);
  assert.equal(mission.shield, MAX_SHIELD - 1);
  assert.ok(mission.impactCooldown > 0);
});

test('objeto que passa longe da nave não causa dano', () => {
  const mission = emVoo();
  colocar(mission, 'rock', 2, 0, PLAYER_Z - 0.5);
  mission.step(0.05, PARADO);
  assert.equal(mission.shield, MAX_SHIELD);
});

test('a esquiva atravessa o destroço sem perder escudo e entra em recarga', () => {
  const mission = emVoo();
  colocar(mission, 'rock', 0, 0, PLAYER_Z - 0.5);
  mission.step(0.05, { ...PARADO, dodge: true });
  assert.equal(mission.shield, MAX_SHIELD);
  assert.ok(mission.dodgeTime > 0);
  assert.ok(mission.dodgeCooldown > 0);
});

test('passar pela cápsula equipa a arma com a munição cheia', () => {
  const mission = emVoo();
  colocar(mission, 'leque', 0.5, 0, PLAYER_Z - 0.2);
  mission.step(0.05, PARADO);
  assert.equal(mission.weapon, 'leque');
  assert.equal(mission.ammo, WEAPONS.leque.ammo);
});

test('cápsula fora de alcance não equipa', () => {
  const mission = emVoo();
  colocar(mission, 'leque', 1.5, 0, PLAYER_Z - 0.2);
  mission.step(0.05, PARADO);
  assert.equal(mission.weapon, 'pulso');
});

test('o Leque abre três tiros e volta ao Pulso quando a munição acaba', () => {
  const mission = emVoo();
  mission.weapon = 'leque';
  mission.ammo = 2;
  mission.fire();
  assert.deepEqual(mission.shots.filter(item => item.active).map(item => item.vx), [-4.8, 0, 4.8]);
  assert.equal(mission.weapon, 'leque');
  mission.fire();
  assert.equal(mission.weapon, 'pulso');
});

test('chegar ao fim do tempo com escudo vence a missão', () => {
  const mission = emVoo();
  mission.elapsed = DURATION - 0.01;
  mission.step(0.05, PARADO);
  assert.equal(mission.elapsed, DURATION);
  assert.equal(mission.state, 'won');
});

test('ficar sem escudo perde a missão', () => {
  const mission = emVoo();
  mission.shield = 1;
  colocar(mission, 'drone', 0, 0, PLAYER_Z - 0.5);
  mission.step(0.05, PARADO);
  assert.equal(mission.state, 'lost');
});

test('o sonar aponta o objeto na rota e o tempo até a colisão', () => {
  const mission = emVoo();
  const rock = colocar(mission, 'rock', 0, 0, PLAYER_Z - 26);
  const ameaca = mission.collisionThreat();
  assert.equal(ameaca.target, rock);
  proximo(ameaca.seconds, 2);
  mission.moveX = 5.25;
  assert.equal(mission.collisionThreat(), null);
});

test('o sonar ignora cápsulas e mostra a próxima a alcançar', () => {
  const mission = emVoo();
  colocar(mission, 'ion', 0, 0, PLAYER_Z - 30);
  const perto = colocar(mission, 'leque', 0, 0, PLAYER_Z - 10);
  assert.equal(mission.collisionThreat(), null);
  assert.equal(mission.nextPickup(), perto);
});

test('só armas com munição são cápsulas', () => {
  assert.equal(isPickup('leque'), true);
  assert.equal(isPickup('ion'), true);
  assert.equal(isPickup('pulso'), false);
  assert.equal(isPickup('drone'), false);
});
