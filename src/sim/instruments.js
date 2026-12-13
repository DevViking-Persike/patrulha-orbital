import { MOVE_SPEED, PLAYER_Z, STABILIZER } from '../mission.js';
import { pullAt } from './gravity.js';

const ARROWS = ['→', '↗', '↑', '↖', '←', '↙', '↓', '↘'];
const FULL_DRIFT = 0.6 * MOVE_SPEED.x;
const ACTIVE_FROM = 0.05;

function arrowOf(pull) {
  const sector = Math.round(Math.atan2(pull.y, pull.x) / (Math.PI / 4));
  return ARROWS[(sector + 8) % 8];
}

function strongest(bodies, point) {
  let best = null;
  let bestPull = 0;
  for (const body of bodies) {
    const single = pullAt([body], point);
    const pull = Math.hypot(single.x, single.y);
    if (pull > bestPull) {
      best = body;
      bestPull = pull;
    }
  }
  return best;
}

export function gravityReadout(mission) {
  const point = { x: mission.x, y: mission.y, z: PLAYER_Z };
  const bodies = (mission.bodies ?? []).filter(body => body.active !== false);
  const pull = pullAt(bodies, point);
  const strength = Math.min(1, Math.hypot(pull.x, pull.y) / STABILIZER / FULL_DRIFT);
  const active = strength >= ACTIVE_FROM;
  const arrow = active ? arrowOf(pull) : '';
  const name = active ? String(strongest(bodies, point)?.name ?? '').toUpperCase() : '';
  const text = active ? `${name} ${Math.round(strength * 100)}% ${arrow}` : 'GRAVIDADE —';
  return { active, strength, arrow, name, text };
}
