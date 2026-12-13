import FORMATIONS from './formations.json' with { type: 'json' };
import WEAPONS from './weapons.json' with { type: 'json' };
import { pullAt } from './sim/gravity.js';

export { WEAPONS };
export const DURATION = 45;
export const MAX_SHIELD = 3;
export const DODGE_RECHARGE = 2.0;
export const LIMIT = { x: 3.4, y: 1.64 };
export const PLAYER_Z = -5;
export const APPROACH_SPEED = 13;
export const SONAR_RANGE = 54;
export const MOVE_SPEED = { x: 5.25, y: 3.25 };
export const STABILIZER = 1.5;
const BODY_SPAWN_Z = -59;
const BODY_EXIT_Z = 49;
const FLIGHT_DT = 0.05;
const THREAT_STEPS = 86;
const SHIP_RADIUS = 0.24;
const PICKUP_RADIUS = 0.92;
export const FIRST_LEVEL = { id: 'cerbero', number: 1, name: 'Cinturão de Cérbero', duration: DURATION, formations: FORMATIONS, bodies: [] };

function clamp(value, limit) {
  return Math.max(-limit, Math.min(value, limit));
}

export function isPickup(kind) {
  return Object.hasOwn(WEAPONS, kind) && WEAPONS[kind].ammo > 0;
}

function createPool(size) {
  // Stryker disable next-line BooleanLiteral: reset() desativa todo o pool antes de qualquer leitura; o valor inicial de active não é observável
  return Array.from({ length: size }, () => ({ active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0 }));
}

function moveBody(body, dt, elapsed) {
  if (body.at === undefined) return;
  if (!body.active && !body.done && elapsed >= body.at) body.active = true;
  if (!body.active) return;
  body.z += APPROACH_SPEED * dt;
  if (body.z > BODY_EXIT_Z) Object.assign(body, { active: false, done: true });
}

function makeBody(data) {
  const fixed = data.at === undefined;
  return { ...data, active: fixed, done: false, z: fixed ? PLAYER_Z : BODY_SPAWN_Z };
}

function sonarDepth(target) {
  const depth = PLAYER_Z - target.z;
  const visible = target.active && !isPickup(target.kind) && depth > 0 && depth <= SONAR_RANGE;
  return visible ? depth : null;
}

function crossingDistance(mission, target, frames) {
  const path = { x: target.x, y: target.y, z: target.z, vx: target.vx, vy: target.vy, kind: target.kind };
  for (const frame of frames) {
    mission.curveTarget.call({ bodies: frame.bodies }, path, frame.dt);
    const previousZ = path.z;
    path.z += APPROACH_SPEED * frame.dt;
    if (previousZ < PLAYER_Z && path.z >= PLAYER_Z) return Math.hypot(path.x - frame.x, path.y - frame.y);
  }
  return Infinity;
}

export class Mission {
  constructor() {
    this.shots = createPool(32);
    this.objects = createPool(16);
    this.effects = createPool(12);
    this.level = FIRST_LEVEL;
    this.reset('ready');
  }

  get duration() {
    return this.level.duration;
  }

  reset(state = 'running', level = this.level) {
    this.level = level;
    this.state = state;
    this.elapsed = 0;
    this.score = 0;
    this.shield = MAX_SHIELD;
    this.weapon = 'pulso';
    this.ammo = 0;
    this.x = 0;
    this.y = 0;
    this.moveX = 0;
    this.moveY = 0;
    this.driftX = 0;
    this.driftY = 0;
    this.bank = 0;
    this.dodgeTime = 0;
    this.dodgeCooldown = 0;
    this.impactCooldown = 0;
    this.shotCooldown = 0;
    this.waveIndex = 0;
    this.bodies = (level.bodies ?? []).map(makeBody);
    for (const pool of [this.shots, this.objects, this.effects]) {
      for (const item of pool) item.active = false;
    }
  }

  hasGravity() {
    return this.bodies.some(body => body.active) || this.driftX !== 0 || this.driftY !== 0;
  }

  forecastFlight(durations) {
    const sim = {
      x: this.x, y: this.y, driftX: this.driftX, driftY: this.driftY,
      moveX: this.moveX, moveY: this.moveY, bodies: this.bodies.map(body => ({ ...body })),
    };
    let elapsed = this.elapsed;
    return durations.map(dt => {
      elapsed = Math.min(this.duration, elapsed + dt);
      this.moveShip.call(sim, dt);
      for (const body of sim.bodies) moveBody(body, dt, elapsed);
      return { dt, x: sim.x, y: sim.y, bodies: sim.bodies.map(body => ({ ...body })) };
    });
  }

  projectedPosition(seconds) {
    if (!this.hasGravity()) {
      return {
        x: clamp(this.x + this.moveX * seconds, LIMIT.x),
        y: clamp(this.y + this.moveY * seconds, LIMIT.y),
      };
    }
    const whole = Math.floor(seconds / FLIGHT_DT + 1e-9);
    const durations = Array(whole).fill(FLIGHT_DT);
    const rest = seconds - whole * FLIGHT_DT;
    if (rest > 1e-9) durations.push(rest);
    const last = this.forecastFlight(durations).at(-1);
    return last ? { x: last.x, y: last.y } : { x: this.x, y: this.y };
  }

  reaches(target, seconds, frames) {
    const reach = target.radius + SHIP_RADIUS;
    if (frames) return crossingDistance(this, target, frames) <= reach;
    const pilot = this.projectedPosition(seconds);
    return Math.hypot(target.x - pilot.x, target.y - pilot.y) <= reach;
  }

  collisionThreat() {
    const frames = this.hasGravity() ? this.forecastFlight(Array(THREAT_STEPS).fill(FLIGHT_DT)) : null;
    let closest = null;
    for (const target of this.objects) {
      const depth = sonarDepth(target);
      if (depth === null) continue;
      const seconds = depth / APPROACH_SPEED;
      if (closest && seconds >= closest.seconds) continue;
      if (this.reaches(target, seconds, frames)) closest = { target, seconds };
    }
    return closest;
  }

  nextPickup() {
    let nearest = null;
    for (const target of this.objects) {
      if (!target.active || !isPickup(target.kind) || target.z >= PLAYER_Z) continue;
      if (!nearest || target.z > nearest.z) nearest = target;
    }
    return nearest;
  }

  fire() {
    const id = this.weapon;
    const weapon = WEAPONS[id];
    const available = this.shots.filter(item => !item.active);
    if (available.length < weapon.lateral.length) return;
    for (const [index, vx] of weapon.lateral.entries()) {
      Object.assign(available[index], {
        active: true, x: this.x, y: this.y, z: PLAYER_Z - 0.55, vx, weapon: id,
      });
    }
    this.shotCooldown = weapon.interval;
    if (weapon.ammo && --this.ammo === 0) this.weapon = 'pulso';
  }

  step(dt, input) {
    if (this.state !== 'running') return;
    this.elapsed = Math.min(this.duration, this.elapsed + dt);
    const magnitude = Math.max(1, Math.hypot(input.x, input.y));
    this.moveX = input.x * MOVE_SPEED.x / magnitude;
    this.moveY = input.y * MOVE_SPEED.y / magnitude;
    this.moveShip(dt);
    this.bank += (-input.x * 0.31 - this.bank) * (1 - Math.exp(-10 * dt));
    this.dodgeTime -= dt;
    this.dodgeCooldown -= dt;
    this.impactCooldown -= dt;
    this.shotCooldown -= dt;

    if (input.dodge && this.dodgeCooldown <= 0) {
      this.dodgeTime = 0.55;
      this.dodgeCooldown = DODGE_RECHARGE;
    }
    if (input.fire && this.shotCooldown <= 0) this.fire();

    this.spawnDueWaves();
    this.advanceBodies(dt);

    for (const effect of this.effects) {
      if (!effect.active) continue;
      effect.age += dt;
      effect.active = effect.age < 0.35;
    }

    for (const shot of this.shots) {
      if (!shot.active) continue;
      shot.previousX = shot.x;
      shot.previousZ = shot.z;
      shot.x += shot.vx * dt;
      shot.z -= WEAPONS[shot.weapon].speed * dt;
      if (shot.z < -65) shot.active = false;
    }
    for (const target of this.objects) {
      if (target.active) this.advanceTarget(target, dt);
    }

    if (this.shield <= 0) this.state = 'lost';
    else if (this.elapsed >= this.duration) this.state = 'won';
  }

  moveShip(dt) {
    const pull = pullAt(this.bodies, { x: this.x, y: this.y, z: PLAYER_Z });
    this.driftX += (pull.x - STABILIZER * this.driftX) * dt;
    this.driftY += (pull.y - STABILIZER * this.driftY) * dt;
    this.x = clamp(this.x + (this.moveX + this.driftX) * dt, LIMIT.x);
    this.y = clamp(this.y + (this.moveY + this.driftY) * dt, LIMIT.y);
  }

  advanceBodies(dt) {
    for (const body of this.bodies) moveBody(body, dt, this.elapsed);
  }

  spawnDueWaves() {
    const { formations } = this.level;
    while (this.waveIndex < formations.length && this.elapsed >= formations[this.waveIndex].at) {
      for (const [kind, x, y] of formations[this.waveIndex].objects) {
        const target = this.objects.find(item => !item.active);
        if (!target) break;
        Object.assign(target, { active: true, kind, x, y, z: -59, vx: 0, vy: 0, radius: kind === 'rock' ? 0.68 : 0.62 });
      }
      this.waveIndex++;
    }
  }

  curveTarget(target, dt) {
    if (isPickup(target.kind)) return;
    const pull = pullAt(this.bodies, target);
    target.vx += pull.x * dt;
    target.vy += pull.y * dt;
    target.x += target.vx * dt;
    target.y += target.vy * dt;
  }

  advanceTarget(target, dt) {
    const previousZ = target.z;
    this.curveTarget(target, dt);
    target.z += APPROACH_SPEED * dt;
    const pickup = isPickup(target.kind);
    if (!pickup) {
      for (const shot of this.shots) {
        if (!shot.active) continue;
        const weapon = WEAPONS[shot.weapon];
        const hitRadius = target.radius + weapon.radius;
        const oldDepth = shot.previousZ - previousZ;
        const newDepth = shot.z - target.z;
        if (oldDepth < -hitRadius || newDepth > hitRadius) continue;
        const t = Math.max(0, Math.min(1, oldDepth / Math.max(0.0001, oldDepth - newDepth)));
        const x = shot.previousX + (shot.x - shot.previousX) * t;
        if (Math.hypot(x - target.x, shot.y - target.y) > hitRadius) continue;
        shot.active = false;
        if (target.kind === 'drone' || weapon.breaksRocks) {
          target.active = false;
          if (target.kind === 'drone') this.score += 100;
          this.burst(target);
          return;
        }
      }
    }

    if (previousZ >= PLAYER_Z || target.z < PLAYER_Z) return;
    target.active = false;
    const distance = Math.hypot(target.x - this.x, target.y - this.y);
    if (pickup) {
      if (distance <= PICKUP_RADIUS) {
        this.weapon = target.kind;
        this.ammo = WEAPONS[target.kind].ammo;
      }
    } else if (distance <= target.radius + SHIP_RADIUS && this.dodgeTime <= 0 && this.impactCooldown <= 0) {
      this.shield--;
      this.impactCooldown = 0.85;
      this.burst(target);
    }
  }

  burst({ x, y, z }) {
    const effect = this.effects.find(item => !item.active);
    if (effect) Object.assign(effect, { active: true, x, y, z, age: 0 });
  }
}
