import { LIMIT, isPickup } from '../mission.js';
import cerbero from '../formations.json' with { type: 'json' };
import tartaro from '../levels/fase-2.json' with { type: 'json' };
import hecate from '../levels/fase-3.json' with { type: 'json' };

const POOL = 16;
const WINDOW = 4.16;
const END_MARGIN = 5;

export const LEVELS = [
  { id: 'cerbero', number: 1, name: 'Cinturão de Cérbero', duration: 45, formations: cerbero },
  { id: 'tartaro', number: 2, name: 'Maré de Tártaro', duration: 60, formations: tartaro },
  { id: 'hecate', number: 3, name: 'Luas de Hécate', duration: 75, formations: hecate },
];

function objectProblems(objects, at) {
  const problems = [];
  for (const [kind, x, y] of objects) {
    if (kind !== 'drone' && kind !== 'rock' && !isPickup(kind)) {
      problems.push(`tipo desconhecido "${kind}" na onda em ${at}s`);
    }
    if (Math.abs(x) > LIMIT.x || Math.abs(y) > LIMIT.y) {
      problems.push(`objeto fora do limite do corredor (${x}, ${y}) na onda em ${at}s`);
    }
  }
  return problems;
}

export function validateLevel(level) {
  const problems = [];
  const waves = level?.formations;
  if (!Array.isArray(waves)) return ['formações ausentes'];
  waves.forEach((wave, index) => {
    if (!(wave.at >= 0) || (index > 0 && wave.at < waves[index - 1].at)) {
      problems.push(`fora de ordem: onda ${index} em ${wave.at}s`);
    }
    problems.push(...objectProblems(wave.objects, wave.at));
  });
  const last = waves.at(-1);
  if (last && last.at > level.duration - END_MARGIN) {
    problems.push(`última onda em ${last.at}s passa do fim permitido (${level.duration - END_MARGIN}s)`);
  }
  for (let from = 0; from < waves.length; from++) {
    let count = 0;
    for (let to = from; to < waves.length && waves[to].at - waves[from].at < WINDOW; to++) {
      count += waves[to].objects.length;
    }
    if (count > POOL) {
      problems.push(`estoura o reservatório de ${POOL} objetos: ${count} em ${WINDOW}s a partir de ${waves[from].at}s`);
      break;
    }
  }
  return problems;
}
