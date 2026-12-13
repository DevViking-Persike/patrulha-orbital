import { FIRST_LEVEL, LIMIT, MOVE_SPEED, PLAYER_Z, STABILIZER, isPickup } from '../mission.js';
import { pullAt } from './gravity.js';
import tartaro from '../levels/fase-2.json' with { type: 'json' };
import hecate from '../levels/fase-3.json' with { type: 'json' };

const POOL = 16;
const WINDOW = 4.16;
const END_MARGIN = 5;
const CORRIDOR_MARGIN = 0.5;
const MIN_PASS_GAP = 6;
const MAX_DRIFT_SHARE = 0.6;
const EPSILON = 1e-9;
const GRID_X = [-LIMIT.x, 0, LIMIT.x];
const GRID_Y = [-LIMIT.y, 0, LIMIT.y];

const TARTARO = { name: 'Tártaro', x: 11, y: -3, mu: 200, soft: 2, radius: 6 };
const MOON_TIMES = [8, 20, 32, 44, 56];
const HECATE_MOONS = MOON_TIMES.map((at, i) => {
  const side = i % 2 === 0 ? 1 : -1;
  // Stryker disable next-line ArithmeticOperator: side vale só +1 ou -1, então 8.5 * side e 8.5 / side dão o mesmo valor
  return { name: `Lua ${i + 1}`, x: 8.5 * side, y: side, mu: 110, soft: 1.5, radius: 2.5, at };
});

export const LEVELS = [
  FIRST_LEVEL,
  { id: 'tartaro', number: 2, name: 'Maré de Tártaro', duration: 60, formations: tartaro, bodies: [TARTARO] },
  { id: 'hecate', number: 3, name: 'Luas de Hécate', duration: 75, formations: hecate, bodies: HECATE_MOONS },
];

function hasCoordinates(object) {
  return Array.isArray(object) && object.length === 3 && Number.isFinite(object[1]) && Number.isFinite(object[2]);
}

function singleObjectProblems(object, at) {
  if (!hasCoordinates(object)) return [`coordenada inválida em objeto da onda em ${at}s`];
  const [kind, x, y] = object;
  const problems = [];
  if (kind !== 'drone' && kind !== 'rock' && !isPickup(kind)) {
    problems.push(`tipo desconhecido "${kind}" na onda em ${at}s`);
  }
  if (Math.abs(x) > LIMIT.x || Math.abs(y) > LIMIT.y) {
    problems.push(`objeto fora do limite do corredor (${x}, ${y}) na onda em ${at}s`);
  }
  return problems;
}

function objectProblems(objects, at) {
  if (!Array.isArray(objects)) return [`objetos ausentes na onda em ${at}s`];
  return objects.flatMap(object => singleObjectProblems(object, at));
}

function objectsOf(wave) {
  return Array.isArray(wave.objects) ? wave.objects : [];
}

function isWave(wave) {
  return typeof wave === 'object' && wave !== null;
}

function outOfOrder(wave, index, waves) {
  return typeof wave.at !== 'number' || !(wave.at >= 0) || wave.at < waves[index - 1]?.at;
}

function waveProblems(waves) {
  const problems = [];
  waves.forEach((wave, index) => {
    if (!isWave(wave)) {
      problems.push(`onda ${index} inválida: não é um objeto`);
      return;
    }
    if (outOfOrder(wave, index, waves)) problems.push(`fora de ordem: onda ${index} em ${wave.at}s`);
    problems.push(...objectProblems(wave.objects, wave.at));
  });
  return problems;
}

function bodyShapeProblems(body) {
  const problems = [];
  if (!(body.mu > 0)) problems.push(`corpo ${body.name}: massa deve ser positiva`);
  if (!(body.radius > 0)) problems.push(`corpo ${body.name}: raio deve ser positivo`);
  if (!(body.soft >= 0)) problems.push(`corpo ${body.name}: suavizador deve ser não negativo`);
  return problems;
}

function outsideCorridor(body) {
  return Math.abs(body.x) - body.radius >= LIMIT.x + CORRIDOR_MARGIN - EPSILON
    || Math.abs(body.y) - body.radius >= LIMIT.y + CORRIDOR_MARGIN - EPSILON;
}

function passTimeProblems(body, previous, duration) {
  const found = [];
  if (!(body.at >= 0)) found.push(`corpo ${body.name}: passagem em ${body.at}s inválida`);
  else if (previous && body.at < previous.at) found.push(`corpo ${body.name}: passagem fora de ordem em ${body.at}s`);
  else if (previous && body.at - previous.at < MIN_PASS_GAP) {
    found.push(`corpo ${body.name}: intervalo menor que ${MIN_PASS_GAP}s entre passagens (${previous.at}s e ${body.at}s)`);
  }
  if (body.at > duration - END_MARGIN) found.push(`corpo ${body.name}: passagem em ${body.at}s passa do fim permitido`);
  return found;
}

function driftTooStrong(bodies) {
  const placed = bodies.map(body => ({ ...body, z: PLAYER_Z }));
  for (const x of GRID_X) {
    for (const y of GRID_Y) {
      const pull = pullAt(placed, { x, y, z: PLAYER_Z });
      if (Math.abs(pull.x) / STABILIZER > MAX_DRIFT_SHARE * MOVE_SPEED.x) return true;
      if (Math.abs(pull.y) / STABILIZER > MAX_DRIFT_SHARE * MOVE_SPEED.y) return true;
    }
  }
  return false;
}

function pullProblems(bodies) {
  const fixed = bodies.filter(body => body.at === undefined);
  const passing = bodies.filter(body => body.at !== undefined);
  const scenarios = passing.length ? passing.map(body => [...fixed, body]) : [fixed];
  return scenarios.some(driftTooStrong) ? ['atração dos corpos forte demais: a nave não vence a deriva'] : [];
}

function bodiesProblems(level) {
  const bodies = level.bodies ?? [];
  const problems = [];
  let previous = null;
  for (const body of bodies) {
    const shape = bodyShapeProblems(body);
    problems.push(...shape);
    if (shape.length === 0 && !outsideCorridor(body)) problems.push(`corpo ${body.name}: invade o corredor`);
    if (body.at === undefined) continue;
    problems.push(...passTimeProblems(body, previous, level.duration));
    previous = body;
  }
  return problems.length ? problems : pullProblems(bodies);
}

export function validateLevel(level) {
  const waves = level?.formations;
  if (!Array.isArray(waves)) return ['ondas ausentes: formações não é uma lista'];
  const problems = waveProblems(waves);
  const shaped = waves.filter(isWave);
  const last = shaped.at(-1);
  if (last && last.at > level.duration - END_MARGIN) {
    problems.push(`última onda em ${last.at}s passa do fim permitido (${level.duration - END_MARGIN}s)`);
  }
  // Stryker disable next-line EqualityOperator: a iteração extra (from == shaped.length) tem janela vazia, count 0, e não gera problema
  for (let from = 0; from < shaped.length; from++) {
    let count = 0;
    for (let to = from; to < shaped.length && shaped[to].at - shaped[from].at < WINDOW; to++) {
      count += objectsOf(shaped[to]).length;
    }
    if (count > POOL) {
      problems.push(`estoura o reservatório de ${POOL} objetos: ${count} em ${WINDOW}s a partir de ${shaped[from].at}s`);
      break;
    }
  }
  return [...problems, ...bodiesProblems(level)];
}
