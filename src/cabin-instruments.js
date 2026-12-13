import * as THREE from 'three';
import { gravityReadout } from './sim/instruments.js';
import { APPROACH_SPEED, PLAYER_Z, SONAR_RANGE, WEAPONS, isPickup } from './mission.js';

const WIDTH = 384;
const HEIGHT = 216;
const CYAN = '#7ee7f2';
const GREEN = '#9ff3b3';
const RED = '#ff8c7e';
export const WEAPON_COLOR = { pulso: '#b9ff78', leque: '#5ff0df', ion: '#c7a7ff' };

function monitor(socket) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const display = new THREE.Mesh(
    new THREE.PlaneGeometry(.246, .138),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
  );
  socket.add(display);
  return { context, texture };
}

function clear(context, border) {
  context.fillStyle = '#071520';
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.strokeStyle = border;
  context.lineWidth = 2;
  context.strokeRect(1.5, 1.5, WIDTH - 3, HEIGHT - 3);
  context.textAlign = 'left';
}

function text(context, content, x, y, color, size, bold = false) {
  context.fillStyle = color;
  context.font = `${bold ? 'bold ' : ''}${size}px monospace`;
  context.fillText(content, x, y);
}

function drawGravity(context, mission) {
  const reading = gravityReadout(mission);
  context.textAlign = 'right';
  text(context, reading.text, WIDTH - 18, 204, reading.active ? CYAN : '#6f8796', 16, reading.active);
  context.textAlign = 'left';
}

function drawSonar(context, mission) {
  const threat = mission.collisionThreat();
  const color = threat ? RED : GREEN;
  clear(context, threat ? '#943e41' : '#285766');
  const warning = threat
    ? `COLISÃO EM ${threat.seconds.toFixed(1).replace('.', ',')} s`
    : 'ROTA LIVRE';
  text(context, warning, 18, 33, color, 24, true);
  const left = 27;
  const right = WIDTH - left;
  const top = 53;
  const bottom = 180;
  const center = WIDTH / 2;
  const projectX = offset => center + THREE.MathUtils.clamp(offset / 6, -1, 1) * (center - left - 8);
  const projectY = depth => THREE.MathUtils.lerp(bottom - 4, top + 5, depth / SONAR_RANGE);
  context.strokeStyle = '#234555';
  context.lineWidth = 1;
  context.beginPath();
  for (let i = 0; i <= 4; i++) {
    const x = left + i * (right - left) / 4;
    const y = top + i * (bottom - top) / 4;
    context.moveTo(x, top);
    context.lineTo(x, bottom);
    context.moveTo(left, y);
    context.lineTo(right, y);
  }
  context.stroke();

  // O traço usa a mesma velocidade e os mesmos limites da previsão de colisão.
  context.strokeStyle = color;
  context.setLineDash([6, 5]);
  context.beginPath();
  context.moveTo(center, projectY(0));
  for (let depth = 3; depth <= SONAR_RANGE; depth += 3) {
    const pilot = mission.projectedPosition(depth / APPROACH_SPEED);
    context.lineTo(projectX(pilot.x - mission.x), projectY(depth));
  }
  context.stroke();
  context.setLineDash([]);

  let contacts = 0;
  for (const target of mission.objects) {
    const depth = PLAYER_Z - target.z;
    if (!target.active || depth <= 0 || depth > SONAR_RANGE) continue;
    const pickup = isPickup(target.kind);
    if (!pickup) contacts++;
    const x = projectX(target.x - mission.x);
    const y = projectY(depth);
    context.fillStyle = pickup ? WEAPON_COLOR[target.kind] : target.kind === 'drone' ? '#ffa358' : '#69c2ed';
    context.beginPath();
    if (pickup) {
      context.moveTo(x, y - 7);
      context.lineTo(x + 7, y);
      context.lineTo(x, y + 7);
      context.lineTo(x - 7, y);
    } else {
      context.arc(x, y, 5, 0, Math.PI * 2);
    }
    context.fill();
    if (threat?.target === target) {
      context.strokeStyle = RED;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(x, y, 11, 0, Math.PI * 2);
      context.stroke();
    }
  }
  text(context, threat ? 'MUDE O CURSO' : `${String(contacts).padStart(2, '0')} OBJETOS À FRENTE`, 18, 204, color, 18);
  drawGravity(context, mission);
}

function drawWeapons(context, mission) {
  clear(context, '#34546b');
  const active = WEAPONS[mission.weapon];
  const color = WEAPON_COLOR[mission.weapon];
  text(context, active.name, 18, 39, color, 31, true);
  const ammo = active.ammo ? `${mission.ammo} / ${active.ammo}` : '∞';
  context.textAlign = 'right';
  text(context, ammo, WIDTH - 18, 39, color, 25, true);
  context.textAlign = 'left';
  text(context, active.description, 18, 66, '#bed1e1', 19);
  context.fillStyle = '#263e4d';
  context.fillRect(18, 82, 348, 6);
  context.fillStyle = color;
  context.fillRect(18, 82, active.ammo ? 348 * mission.ammo / active.ammo : 348, 6);

  text(context, 'CÁPSULAS', 18, 120, CYAN, 17, true);
  text(context, 'LEQUE • 12    ÍON • 6', 18, 151, '#c9d6e4', 22, true);
  const nearby = mission.nextPickup();
  if (nearby) {
    const seconds = (PLAYER_Z - nearby.z) / APPROACH_SPEED;
    const offset = nearby.x - mission.x;
    const side = Math.abs(offset) < .45 ? 'CENTRO' : offset < 0 ? 'ESQ.' : 'DIR.';
    text(context, `${WEAPONS[nearby.kind].name}  ${side}  ${seconds.toFixed(1).replace('.', ',')} s`, 18, 194,
      WEAPON_COLOR[nearby.kind], 21, true);
  } else {
    text(context, 'SEM CÁPSULA À VISTA', 18, 194, '#9bb3c3', 18);
  }
}

export function makeCabinInstruments(cabin) {
  const sonar = monitor(cabin.getObjectByName('RadarDisplay'));
  const weapons = monitor(cabin.getObjectByName('WeaponsDisplay'));
  let lastRefresh = -Infinity;
  return (time, mission) => {
    if (time >= lastRefresh && time - lastRefresh < 75) return;
    lastRefresh = time;
    drawSonar(sonar.context, mission);
    drawWeapons(weapons.context, mission);
    sonar.texture.needsUpdate = true;
    weapons.texture.needsUpdate = true;
  };
}
