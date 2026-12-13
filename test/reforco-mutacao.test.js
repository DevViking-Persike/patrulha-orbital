import assert from 'node:assert/strict';
import test from 'node:test';
import { LIMIT, Mission, PLAYER_Z } from '../src/mission.js';
import { LEVELS, validateLevel } from '../src/sim/levels.js';
import { gravityReadout } from '../src/sim/instruments.js';

const idle = { x: 0, y: 0 };
const body = { name: 'Lua', x: 10, y: 0, mu: 1, radius: 1, soft: 0 };
const level = { duration: 30, formations: [] };
const problems = (...bodies) => validateLevel({ ...level, bodies });

test('a deriva vertical diminui após sair do campo gravitacional', () => {
  const m = new Mission();
  m.reset('running', level);
  m.driftY = -1;
  m.step(0.05, idle);
  assert.equal(m.driftY, -0.925);
});

test('a onda cria destroços e drones com seus respectivos raios de colisão', () => {
  const m = new Mission();
  m.reset('running', { ...level, formations: [{ at: 0, objects: [['rock', 1, 0], ['drone', 2, 0]] }] });
  m.step(0.05, idle);
  assert.deepEqual(m.objects.filter(t => t.active).map(t => [t.kind, t.radius]),
    [['rock', 0.68], ['drone', 0.62]]);
});

test('um alvo que já chegou ao plano da nave não cruza esse plano no próximo quadro', () => {
  const m = new Mission();
  const target = { kind: 'rock', x: 0, y: 0, z: PLAYER_Z, vx: 0, vy: 0, radius: 0.68 };
  const frames = m.forecastFlight([0.05]);
  assert.equal(m.reaches(target, 0, frames), false);
});

const reading = bodies => gravityReadout({ ...idle, bodies });
const source = { ...body, z: PLAYER_Z, x: 1 };

test('o instrumento conserva o primeiro nome quando duas fontes têm a mesma intensidade', () => {
  assert.equal(reading([source, { ...source, name: 'Outra' }]).name, 'LUA');
});

test('sem lista de corpos a leitura tem intensidade zero, sem seta e sem nome', () => {
  assert.deepEqual(reading(undefined), {
    active: false, strength: 0, arrow: '', name: '', text: 'GRAVIDADE —',
  });
});

test('o instrumento ativa em 5% mesmo quando a fonte não tem nome', () => {
  const result = reading([{ ...source, name: undefined, x: 100, mu: 2362.5 }]);
  assert.equal(result.strength, 0.05);
  assert.equal(result.active, true);
  assert.equal(result.name, '');
});

test('as cinco luas de Hécate são numeradas e começam pelo lado positivo', () => {
  assert.deepEqual(LEVELS[2].bodies.map(b => [b.name, b.x, b.y]), [
    ['Lua 1', 8.5, 1], ['Lua 2', -8.5, -1], ['Lua 3', 8.5, 1],
    ['Lua 4', -8.5, -1], ['Lua 5', 8.5, 1],
  ]);
});

for (const [axis, mass] of [['x', 75.6], ['y', 46.8]]) {
  test('a deriva no limite é permitida e logo acima é detectada na borda negativa de ' + axis, () => {
    // A fonte fica a quatro unidades do ponto mais próximo da grade.
    const edge = { ...body, ...idle, [axis]: -LIMIT[axis] - 4, mu: mass };
    assert.deepEqual(problems(edge), []);
    const excess = problems({ ...edge, mu: mass + 0.01 });
    assert.equal(excess.length, 1);
    assert.match(excess[0], /atração/);
  });

  test('o limite de folga inclui a tolerância no eixo ' + axis, () => {
    const clearance = LIMIT[axis] + 0.5 - 1e-9;
    // Dobrar e subtrair o mesmo raio mantém a borda exatamente representável.
    assert.deepEqual(problems({ ...body, ...idle, [axis]: 2 * clearance, radius: clearance }), []);
  });
}

test('uma forma inválida dentro do corredor informa o defeito de suavização', () => {
  const found = problems({ ...body, ...idle, soft: -1 });
  assert.equal(found.length, 1);
  assert.match(found[0], /suavizador/);
});

for (const [at, defect] of [[-1, /inválida/], [0, null], [25, null]]) {
  test('passagem da lua no instante ' + at, () => {
    const found = problems({ ...body, at });
    if (defect) {
      assert.equal(found.length, 1);
      assert.match(found[0], defect);
    } else {
      assert.deepEqual(found, []);
    }
  });
}

for (const [at, defect] of [[9, /fora de ordem/], [10, /intervalo/]]) {
  test('passagens em 10 s e ' + at + ' s informam o defeito correspondente', () => {
    const found = problems({ ...body, at: 10 }, { ...body, at });
    assert.equal(found.length, 1);
    assert.match(found[0], defect);
  });
}

test('basta uma passagem forte entre duas para invalidar a fase', () => {
  const found = problems({ ...body, at: 0 }, { ...body, at: 10, mu: 10000 });
  assert.equal(found.length, 1);
  assert.match(found[0], /atração/);
});

test('uma fase ausente retorna o diagnóstico de ondas ausentes', () => {
  let found;
  assert.doesNotThrow(() => { found = validateLevel(null); });
  assert.match(found[0], /ondas ausentes/);
});

test('o diagnóstico de onda tardia informa o último instante permitido', () => {
  const found = validateLevel({ ...level, formations: [{ at: 27, objects: [] }] });
  assert.equal(found.length, 1);
  assert.match(found[0], /25s/);
});

for (const [first, last, overflow] of [[10, 12, true], [0, 4.16, false]]) {
  test('ocupação do reservatório com ondas em ' + first + ' e ' + last + ' segundos', () => {
    const wave = (at, size) => ({ at, objects: Array(size).fill(['rock', 0, 0]) });
    const found = validateLevel({ ...level, formations: [wave(first, 9), wave(last, 8)] });
    if (overflow) {
      assert.equal(found.length, 1);
      assert.match(found[0], /reservatório/);
    } else {
      assert.deepEqual(found, []);
    }
  });
}
