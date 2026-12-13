import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MAX_SHIELD, PLAYER_Z, isPickup } from './mission.js';
import { gravityReadout } from './sim/instruments.js';
import { WEAPON_COLOR, makeCabinInstruments } from './cabin-instruments.js';

const GREEN = 0xb9ff78;
const TEAL = 0x46cddd;
const RED = 0xff7958;
const droneMaterial = new THREE.MeshStandardMaterial({ color: 0xcd594b, roughness: 0.69, flatShading: true });
const rockMaterial = new THREE.MeshStandardMaterial({ color: 0x7f7d91, roughness: 1, flatShading: true });
const droneGeometry = new THREE.OctahedronGeometry(0.58);
const rockGeometry = new THREE.IcosahedronGeometry(0.72, 1);
const shotGeometry = new THREE.BoxGeometry(0.065, 0.065, 0.9);
const weaponMaterials = Object.fromEntries(
  Object.entries(WEAPON_COLOR).map(([id, color]) => [id, new THREE.MeshBasicMaterial({ color })]),
);
const pickupGeometry = new THREE.TorusGeometry(0.48, 0.095, 6, 12);
const burstGeometry = new THREE.IcosahedronGeometry(0.43, 0);
const bodyGeometry = new THREE.SphereGeometry(1, 36, 24);
const bodyMaterials = [
  new THREE.MeshStandardMaterial({ color: 0x3a6fb5, roughness: 0.85, emissive: 0x0b1d3a }),
  new THREE.MeshStandardMaterial({ color: 0xa5a3b4, roughness: 1, emissive: 0x1a1a22 }),
];

export async function loadFlightModels() {
  const loader = new GLTFLoader();
  const base = import.meta.env.BASE_URL;
  const [ship, cabin] = await Promise.all(
    ['interceptora', 'cabine'].map(name => loader.loadAsync(`${base}models/${name}.glb`)),
  );
  return { exterior: ship.scene, cabin: cabin.scene };
}

function randomSeed(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function stars() {
  const random = randomSeed(49821);
  const vertices = [];
  const colors = [];
  for (let i = 0; i < 1950; i++) {
    vertices.push((random() - 0.5) * 210, (random() - 0.5) * 114, -40 - random() * 100);
    const brightness = 0.17 + random() ** 3 * 0.83;
    colors.push(brightness * 0.78, brightness * 0.85, brightness);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return new THREE.Points(geometry, new THREE.PointsMaterial({ size: 0.27, vertexColors: true, sizeAttenuation: true }));
}

function planet() {
  const group = new THREE.Group();
  const material = new THREE.ShaderMaterial({
    vertexShader: `
      varying vec3 sphere;
      void main() {
        sphere = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 sphere;
      void main() {
        vec3 p = normalize(sphere);
        float band = p.y + .048 * sin(p.x * 10.0 + p.z * 7.0) + .014 * sin(p.x * 44.0 + p.y * 19.0);
        float layers = sin(band * 35.0) * .12 + sin(band * 62.0) * .085 + sin(band * 96.0) * .025;
        float light = max(0.0, dot(p, normalize(vec3(-.63, .72, .35))));
        vec3 navy = vec3(.019, .043, .14);
        vec3 ocean = vec3(.17, .38, .67);
        vec3 color = mix(navy, ocean, light * (.78 + layers));
        color += vec3(.16, .22, .44) * pow(1.0 - abs(p.z), 5.0) * (.3 + light);
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(7.8, 40, 28), material);
  group.add(sphere);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(9.2, 13.4, 72),
    new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, depthWrite: false,
      vertexShader: `
        varying vec2 local;
        void main() {
          local = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        varying vec2 local;
        void main() {
          float r = length(local);
          float stripes = sin(r * 43.0) * .16 + sin(r * 13.0) * .13 + sin(r * 6.0) * .13;
          float rim = smoothstep(9.2, 9.7, r) * (1.0 - smoothstep(12.2, 13.4, r));
          gl_FragColor = vec4(.36, .64, .91, rim * (.29 + stripes));
          #include <colorspace_fragment>
        }`,
    }),
  );
  ring.rotation.set(Math.PI * 0.41, 0, -0.28);
  group.add(ring);
  group.position.set(17, 3.1, -45);
  group.rotation.z = -0.30;
  return group;
}

function makeArena() {
  const group = new THREE.Group();
  const grid = new THREE.GridHelper(1.9, 10, TEAL, 0x2b6e80);
  grid.material.transparent = true;
  grid.material.opacity = 0.52;
  grid.material.depthWrite = false;
  grid.position.set(0, -0.52, -0.8);
  group.add(grid);
  const beaconMaterial = new THREE.MeshBasicMaterial({ color: TEAL });
  const beaconGeometry = new THREE.BoxGeometry(0.028, 0.08, 0.028);
  for (const x of [-0.91, 0.91]) {
    for (const z of [-0.04, -1.72]) {
      const beacon = new THREE.Mesh(beaconGeometry, beaconMaterial);
      beacon.position.set(x, -0.48, z);
      group.add(beacon);
    }
  }
  return group;
}

function meshPool(count, parent, create) {
  return Array.from({ length: count }, (_, index) => {
    const mesh = create(index);
    mesh.visible = false;
    parent.add(mesh);
    return mesh;
  });
}

function makeHud() {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.55, 0.3875),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
  );
  mesh.renderOrder = 3;
  let previous = '';
  return {
    mesh,
    paint(title, line, hint, shield, countdown, score, recharging, gravity) {
      const key = JSON.stringify([title, line, hint, shield, countdown, score, recharging, gravity]);
      if (previous === key) return;
      previous = key;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#0b1223eF';
      ctx.fillRect(1, 1, 766, 190);
      ctx.strokeStyle = '#368393';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 766, 190);
      ctx.fillStyle = '#b9ff78';
      ctx.font = 'bold 28px monospace';
      ctx.fillText(title, 24, 41);
      ctx.fillStyle = '#f1f2e7';
      ctx.font = 'bold 27px monospace';
      ctx.fillText(line, 24, 84);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#81cbbd';
      ctx.font = 'bold 22px monospace';
      ctx.fillText(gravity, 744, 84);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#b9ff78';
      for (let i = 0; i < MAX_SHIELD; i++) {
        ctx.globalAlpha = i < shield ? 1 : 0.27;
        ctx.fillRect(25 + i * 22, 110, 16, 8);
      }
      ctx.globalAlpha = 1;
      ctx.font = 'bold 22px monospace';
      ctx.fillText(`TEMPO ${countdown}s   PONTOS ${score}`, 112, 121);
      ctx.fillStyle = recharging ? '#f1bd7f' : '#81cbbd';
      ctx.fillText(recharging ? 'ESQUIVA • RECARGA' : 'ESQUIVA PRONTA', 490, 121);
      ctx.fillStyle = '#c5d4e4';
      ctx.font = '21px monospace';
      ctx.fillText(hint, 24, 162);
      texture.needsUpdate = true;
    },
  };
}

export function createScene(container, mission, models) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType('local');
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
  container.append(renderer.domElement);
  const scene = new THREE.Scene();
  const dark = new THREE.Color(0x090d23);
  scene.background = dark;
  const camera = new THREE.PerspectiveCamera(55, 1, 0.04, 180);
  camera.position.set(0, 0.58, 2.25);
  const root = new THREE.Group();
  scene.add(root);

  scene.add(new THREE.HemisphereLight(0xd9ebff, 0x364365, 2.4));
  const sun = new THREE.DirectionalLight(0xffecd5, 2.8);
  sun.position.set(-3, 6, 4);
  scene.add(sun);

  const space = new THREE.Group();
  space.add(stars(), planet());
  root.add(space);

  const { cabin, exterior } = models;
  const consoleLight = new THREE.PointLight(0x78d7ff, 0.55, 1.45);
  consoleLight.position.set(-0.42, -0.25, -0.67);
  const ceilingLight = new THREE.PointLight(0xffb667, 0.42, 1.35);
  ceilingLight.position.set(0.28, 0.19, -0.93);
  cabin.add(consoleLight, ceilingLight);
  const flightDisplay = cabin.getObjectByName('FlightDisplay');
  const paintInstruments = makeCabinInstruments(cabin);
  const arena = makeArena();
  const ship = new THREE.Group();
  ship.add(exterior);
  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.12, 20, 12),
    new THREE.MeshBasicMaterial({ color: TEAL, wireframe: true, transparent: true, opacity: 0.49 }),
  );
  ship.add(shieldMesh);
  root.add(cabin, arena, ship);

  const sights = new THREE.Group();
  const sightMaterial = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.75 });
  const sightGeometry = new THREE.PlaneGeometry(0.12, 0.025);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Mesh(sightGeometry, sightMaterial);
    const angle = i * Math.PI / 2;
    arm.position.set(Math.cos(angle) * 0.21, Math.sin(angle) * 0.21, 0);
    arm.rotation.z = angle;
    sights.add(arm);
  }
  root.add(sights);

  const shots = meshPool(mission.shots.length, root, () => new THREE.Mesh(shotGeometry, weaponMaterials.pulso));
  const objects = meshPool(mission.objects.length, root, () => new THREE.Mesh(droneGeometry, droneMaterial));
  const effects = meshPool(mission.effects.length, root, () => new THREE.Mesh(
    burstGeometry,
    new THREE.MeshBasicMaterial({ color: RED, wireframe: true, transparent: true, depthWrite: false }),
  ));
  const hud = makeHud();
  root.add(hud.mesh);

  const bodyMeshes = meshPool(8, root, () => new THREE.Mesh(bodyGeometry, bodyMaterials[0]));

  const menuRocks = new THREE.Group();
  const random = randomSeed(68019);
  for (let i = 0; i < 35; i++) {
    const rock = new THREE.Mesh(rockGeometry, rockMaterial);
    rock.position.set(5 + (random() - 0.5) * 28, (random() - 0.48) * 10, -9 - random() * 68);
    rock.rotation.set(random() * 6, random() * 6, random() * 6);
    rock.scale.setScalar(0.11 + random() ** 2 * 0.64);
    menuRocks.add(rock);
  }
  space.add(menuRocks);

  let mode = 'screen';
  let pilotView = 'exterior';
  let aligned = true;
  const forward = new THREE.Vector3();
  const orientation = new THREE.Quaternion();

  function resize() {
    if (renderer.xr.isPresenting) return;
    const { clientWidth, clientHeight } = container;
    if (!clientWidth || !clientHeight) return;
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(clientWidth, clientHeight, false);
  }
  new ResizeObserver(resize).observe(container);

  function setMode(value) {
    mode = value;
    aligned = value === 'screen';
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    camera.position.set(0, value === 'screen' ? 0.58 : 0, value === 'screen' ? 2.25 : 0);
    camera.quaternion.identity();
    camera.fov = 55;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    scene.background = value === 'ar' ? null : dark;
    renderer.setClearColor(dark, value === 'ar' ? 0 : 1);
    space.visible = value !== 'ar';
    arena.visible = value === 'ar';
    cabin.visible = false;
    hud.mesh.visible = value !== 'screen';
    if (value === 'screen') resize();
  }
  setMode('screen');

  function align(frame) {
    if (aligned) return true;
    const reference = renderer.xr.getReferenceSpace();
    const pose = frame && reference && frame.getViewerPose(reference);
    if (!pose) return false;
    const { orientation: rotation, position } = pose.transform;
    orientation.set(rotation.x, rotation.y, rotation.z, rotation.w);
    forward.set(0, 0, -1).applyQuaternion(orientation);
    root.position.set(position.x, position.y, position.z);
    root.rotation.y = Math.atan2(-forward.x, -forward.z);
    aligned = true;
    return true;
  }

  function setView(value) {
    pilotView = value;
  }

  function inCabin() {
    return pilotView === 'cabin' && mode !== 'ar' && mission.state !== 'ready';
  }

  function place(mesh, x, y, z) {
    if (inCabin()) {
      mesh.position.set((x - mission.x) * 0.66, (y - mission.y) * 0.68, z - PLAYER_Z - 1.5);
      return;
    }
    if (mode === 'ar') {
      mesh.position.set(x * 0.23, y * 0.19 - 0.24, -0.75 + (z - PLAYER_Z) * 0.024);
    } else if (mode === 'vr') {
      mesh.position.set(x * 0.66, y * 0.68 - 0.26, z);
    } else {
      mesh.position.set(x, y, z);
    }
  }

  function viewScale() {
    if (mode === 'ar') return 0.22;
    return mode === 'vr' ? 0.78 : 1;
  }

  function paintBodies() {
    const scale = viewScale();
    for (const [index, mesh] of bodyMeshes.entries()) {
      const body = mission.bodies[index];
      mesh.visible = !!body?.active && mission.state !== 'ready';
      if (!mesh.visible) continue;
      place(mesh, body.x, body.y, body.z);
      if (inCabin()) mesh.position.z -= 10;
      mesh.material = bodyMaterials[body.at === undefined ? 0 : 1];
      mesh.scale.setScalar(body.radius * scale);
    }
  }

  function paint(time) {
    const menu = mode === 'screen' && mission.state === 'ready';
    const seated = inCabin();
    cabin.visible = seated;
    if (seated) paintInstruments(time, mission);
    if (mode === 'screen') {
      camera.position.set(0, seated ? 0 : 0.58, seated ? 0 : 2.25);
      camera.rotation.x = seated ? -0.17 : 0;
      const fov = seated ? 64 : 55;
      if (camera.fov !== fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    }
    menuRocks.visible = menu;
    space.rotation.y = menu ? Math.sin(time * 0.00022) * 0.027 : 0;
    place(ship, menu ? (camera.aspect < 0.95 ? 0.79 : 2.40) : mission.x, menu ? -0.62 + Math.sin(time * 0.0014) * 0.075 : mission.y, PLAYER_Z);
    ship.scale.setScalar(menu ? (camera.aspect < 0.95 ? 0.92 : 1.32) : mode === 'ar' ? 0.19 : mode === 'vr' ? 0.56 : 0.72);
    ship.rotation.set(menu ? 0.50 : 0, menu ? 0.96 + Math.sin(time * 0.00045) * 0.10 : 0,
      menu ? -0.20 : mission.bank + (mission.dodgeTime > 0 ? -2 * Math.PI * (1 - mission.dodgeTime / 0.55) : 0));
    shieldMesh.visible = mission.dodgeTime > 0;
    ship.visible = mission.impactCooldown <= 0 || Math.floor(mission.impactCooldown * 18) % 2 === 0;
    ship.visible = !seated && (ship.visible || menu);
    sights.visible = mission.state === 'running';
    place(sights, mission.x, mission.y, mode === 'ar' ? -19 : -13);
    sights.scale.setScalar(mode === 'ar' ? 0.22 : 1);

    for (const [index, shot] of mission.shots.entries()) {
      const mesh = shots[index];
      mesh.visible = shot.active;
      if (!shot.active) continue;
      place(mesh, shot.x, shot.y, shot.z);
      mesh.material = weaponMaterials[shot.weapon];
      mesh.rotation.y = shot.vx * -0.018;
      mesh.scale.setScalar((mode === 'ar' ? 0.30 : 1) * (shot.weapon === 'ion' ? 1.65 : 1));
    }

    for (const [index, item] of mission.objects.entries()) {
      const mesh = objects[index];
      mesh.visible = item.active;
      if (!item.active) continue;
      place(mesh, item.x, item.y, item.z);
      const drone = item.kind === 'drone';
      const pickup = isPickup(item.kind);
      mesh.geometry = pickup ? pickupGeometry : drone ? droneGeometry : rockGeometry;
      mesh.material = pickup ? weaponMaterials[item.kind] : drone ? droneMaterial : rockMaterial;
      if (pickup) mesh.rotation.set(0.2, Math.sin(time * 0.004) * 0.43, 0);
      else mesh.rotation.set(drone ? -0.25 : time * 0.0005, time * 0.00065 + index, time * 0.00023);
      const scale = viewScale();
      mesh.scale.set(scale * (drone ? 1.25 : 1), scale * (drone ? 0.65 : 1), scale);
    }

    paintBodies();

    for (const [index, effect] of mission.effects.entries()) {
      const mesh = effects[index];
      mesh.visible = effect.active;
      if (!effect.active) continue;
      place(mesh, effect.x, effect.y, effect.z);
      mesh.scale.setScalar((1 + effect.age * 4) * (mode === 'ar' ? 0.22 : 1));
      mesh.material.opacity = 1 - effect.age / 0.35;
    }

    hud.mesh.visible = seated || mode !== 'screen';
    if (hud.mesh.visible) {
      const anchor = seated ? flightDisplay : root;
      if (hud.mesh.parent !== anchor) anchor.add(hud.mesh);
      if (seated) {
        hud.mesh.position.set(0, 0, 0);
        hud.mesh.scale.setScalar(0.505);
      } else {
        hud.mesh.position.set(0, mode === 'ar' ? 0.29 : -0.58, mode === 'ar' ? -1.75 : -2.4);
        hud.mesh.scale.setScalar(mode === 'ar' ? 0.71 : 1);
      }
      const completed = mission.state === 'won' || mission.state === 'lost';
      const line = { running: 'Atravesse o setor', won: 'Missão concluída', lost: 'Escudo esgotado', paused: 'Pausado' }[mission.state] || 'Treino de voo';
      hud.paint(`PATRULHA ORBITAL ◆ ${mission.level.name.toUpperCase()}`, line,
        completed ? (mode === 'screen' ? 'Volte ao menu para jogar de novo' : 'Gatilho para jogar de novo')
          : mode === 'screen' ? 'C · alternar cabine / externa'
            : mode === 'ar' ? 'Analógico · mover   Gatilho · atirar'
              : 'Analógico · mover   Gatilho · atirar   A · câmera',
        mission.shield, Math.max(0, Math.ceil(mission.duration - mission.elapsed)), mission.score, mission.dodgeCooldown > 0, gravityReadout(mission).text);
    }
    renderer.render(scene, camera);
  }

  return { renderer, setMode, setView, align, paint };
}
