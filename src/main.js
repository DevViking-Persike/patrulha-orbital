import './style.css';
import { Mission } from './mission.js';
import { Campaign } from './sim/campaign.js';
import { clockText, screenModel } from './sim/screen.js';
import { gravityReadout } from './sim/instruments.js';
import { enterImmersive } from './sim/immersive.js';
import { createScene, loadFlightModels } from './scene.js';

const view = document.querySelector('#view');
const stage = document.querySelector('.stage');
const overlay = document.querySelector('#overlay');
const title = document.querySelector('#title');
const eyebrow = document.querySelector('#eyebrow');
const description = document.querySelector('#description');
const status = document.querySelector('#status');
const start = document.querySelector('#start');
const pauseButton = document.querySelector('#pause');
const viewToggle = document.querySelector('#view-toggle');
const cameraChoices = [...document.querySelectorAll('input[name=camera]')];
const vr = document.querySelector('#vr');
const ar = document.querySelector('#ar');
const score = document.querySelector('#score');
const gravity = document.querySelector('#gravity');
const clock = document.querySelector('#time');
const sector = document.querySelector('#sector');
const shield = document.querySelector('#shield');
const initialTitle = title.innerHTML;
const initialDescription = description.innerHTML;
const startArrow = start.querySelector('span').cloneNode(true);
const keys = new Set();
const flightKeys = new Set([
  'KeyA', 'KeyD', 'KeyS', 'KeyW', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
  'Space', 'ShiftLeft', 'ShiftRight',
]);
const mission = new Mission();
const campaign = new Campaign();
let activeSession = null;
let requesting = false;
let previousTime;
let lastTrigger = false;
let lastViewButton = false;
let pilotView = 'exterior';
let lastScreen;
let displayKey;
let scene;

start.disabled = true;
try {
  scene = createScene(view, mission, campaign, await loadFlightModels());
  start.disabled = false;
} catch (error) {
  console.error(error);
  start.disabled = true;
  description.textContent = 'Não foi possível carregar a nave. Recarregue a página em um navegador com WebGL 2.';
}

function setPilotView(value) {
  pilotView = value;
  stage.dataset.flightView = value;
  scene.setView(value);
  for (const choice of cameraChoices) choice.checked = choice.value === value;
  viewToggle.textContent = value === 'cabin' ? 'Ver nave' : 'Entrar na cabine';
}

function toggleView() {
  setPilotView(pilotView === 'cabin' ? 'exterior' : 'cabin');
}

function startMission() {
  campaign.begin(mission);
  previousTime = undefined;
  updateScreen();
}

function togglePause() {
  if (activeSession) return;
  if (mission.state === 'running') {
    mission.state = 'paused';
    keys.clear();
  } else if (mission.state === 'paused') {
    mission.state = 'running';
    previousTime = undefined;
  }
  updateScreen();
}

function updateHud() {
  const time = clockText(mission.duration - mission.elapsed);
  const total = campaign.total(mission);
  const gravityText = gravityReadout(mission).text;
  const key = `${time}:${mission.shield}:${total}:${gravityText}`;
  if (displayKey === key) return;
  displayKey = key;
  gravity.textContent = gravityText;
  clock.textContent = time;
  score.textContent = String(total).padStart(4, '0');
  shield.setAttribute('aria-valuenow', String(mission.shield));
  [...shield.children].forEach((segment, index) => segment.classList.toggle('empty', index >= mission.shield));
}

function setEyebrow(text) {
  const [head, ...rest] = text.split('◆');
  const nodes = [head];
  for (const tail of rest) {
    const diamond = document.createElement('span');
    diamond.textContent = '◆';
    nodes.push(diamond, tail);
  }
  eyebrow.replaceChildren(...nodes);
}

function showOverlay(model) {
  setEyebrow(model.eyebrow);
  if (model.title === null) {
    title.innerHTML = initialTitle;
    description.innerHTML = initialDescription;
    start.replaceChildren(`${model.action} `, startArrow.cloneNode(true));
    return;
  }
  title.textContent = model.title;
  description.textContent = model.description;
  start.textContent = model.action;
  if (!activeSession) start.focus({ preventScroll: true });
}

function updateScreen() {
  updateHud();
  const key = `${mission.state}:${campaign.status}:${campaign.index}`;
  if (lastScreen === key) return;
  lastScreen = key;
  stage.dataset.state = mission.state;
  sector.lastChild.textContent = ` SETOR ${campaign.level.name.toUpperCase()}`;
  const running = mission.state === 'running';
  overlay.hidden = running;
  pauseButton.hidden = !running;
  viewToggle.hidden = !running;
  stage.classList.toggle('running', running);
  if (!running) return showOverlay(screenModel(campaign, mission));
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}

function down(...codes) {
  return codes.some(code => keys.has(code));
}

function keyboard() {
  return {
    x: Number(down('KeyD', 'ArrowRight')) - Number(down('KeyA', 'ArrowLeft')),
    y: Number(down('KeyW', 'ArrowUp')) - Number(down('KeyS', 'ArrowDown')),
    fire: down('Space'),
    dodge: down('ShiftLeft', 'ShiftRight'),
  };
}

function deadzone(value = 0) {
  const magnitude = Math.abs(value);
  return magnitude <= 0.16 ? 0 : Math.sign(value) * Math.min(1, (magnitude - 0.16) / 0.84);
}

function controllers(session) {
  let left;
  let right;
  for (const source of session.inputSources) {
    if (source.handedness === 'left') left = source.gamepad;
    if (source.handedness === 'right') right = source.gamepad;
  }
  const movement = left || right;
  const action = right || left;
  return {
    x: deadzone(movement?.axes[2]),
    y: -deadzone(movement?.axes[3]),
    fire: !!action?.buttons[0]?.pressed,
    dodge: !!action?.buttons[1]?.pressed,
    view: !!right?.buttons[4]?.pressed,
  };
}

function render(time, frame) {
  const dt = previousTime === undefined ? 0 : Math.max(0, Math.min(0.05, (time - previousTime) / 1000));
  previousTime = time;
  const session = activeSession;
  if (session && (!scene.align(frame) || session.visibilityState !== 'visible')) return;
  const input = session ? controllers(session) : keyboard();
  const viewPressed = !!input.view;
  if (session && stage.dataset.xrMode === 'vr' && viewPressed && !lastViewButton) toggleView();
  lastViewButton = viewPressed;
  const finished = mission.state === 'won' || mission.state === 'lost';
  if (session && finished && input.fire && !lastTrigger) startMission();
  lastTrigger = input.fire;
  mission.step(dt, input);
  campaign.settle(mission);
  updateScreen();
  scene.paint(time);
}

function clearImmersive() {
  activeSession = null;
  previousTime = undefined;
  lastTrigger = false;
  lastViewButton = false;
  delete stage.dataset.xrMode;
  scene.setMode('screen');
}

function restoreScreen() {
  clearImmersive();
  campaign.restart(mission);
  updateScreen();
}

async function prepareSession(session, mode) {
  activeSession = session;
  stage.dataset.xrMode = mode;
  scene.setMode(mode);
  await scene.renderer.xr.setSession(session);
  if (scene.renderer.xr.getSession() !== session || !scene.renderer.xr.isPresenting) {
    throw new Error('A sessão foi encerrada antes da inicialização.');
  }
}

function startSession(session) {
  session.addEventListener('visibilitychange', () => { previousTime = undefined; });
  keys.clear();
  startMission();
}

async function enterXR(mode) {
  if (requesting || activeSession || !scene) return;
  requesting = true;
  start.disabled = vr.disabled = ar.disabled = true;
  const saved = campaign.snapshot();
  const result = await enterImmersive({
    request: () => navigator.xr.requestSession(mode === 'ar' ? 'immersive-ar' : 'immersive-vr'),
    prepare: session => prepareSession(session, mode),
    start: startSession,
    onEnd: restoreScreen,
    undo: () => { campaign.rewind(mission, saved); },
  });
  if (!result.entered) {
    clearImmersive();
    updateScreen();
    status.textContent = 'O navegador não conseguiu abrir o modo imersivo. Confira a permissão no headset e tente novamente.';
    console.warn(result.error);
  }
  requesting = false;
  start.disabled = vr.disabled = ar.disabled = false;
}

async function detectXR() {
  if (!window.isSecureContext) {
    status.textContent = 'Para VR e realidade mista, abra no headset por HTTPS ou localhost.';
    return;
  }
  if (!navigator.xr) {
    status.textContent = 'No Meta Quest Browser, os modos imersivos aparecem quando disponíveis.';
    return;
  }
  const [hasVR, hasAR] = await Promise.all(
    ['immersive-vr', 'immersive-ar'].map(mode => navigator.xr.isSessionSupported(mode).catch(() => false)),
  );
  vr.hidden = !hasVR;
  ar.hidden = !hasAR;
  status.textContent = hasVR || hasAR
    ? 'Jogue sentado. No Touch, use o analógico, o gatilho e o grip.'
    : 'Abra no Meta Quest Browser para jogar em VR ou realidade mista.';
}

if (scene) {
  document.addEventListener('keydown', event => {
    if (activeSession || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.code === 'KeyC' && !event.repeat && mission.state === 'running') {
      toggleView();
      return;
    }
    if (event.code === 'Escape' && !event.repeat) {
      togglePause();
      return;
    }
    if (mission.state !== 'running' || !flightKeys.has(event.code)) return;
    event.preventDefault();
    keys.add(event.code);
  });
  document.addEventListener('keyup', event => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      keys.clear();
      if (!activeSession && mission.state === 'running') togglePause();
    }
  });
  start.addEventListener('click', () => mission.state === 'paused' ? togglePause() : startMission());
  pauseButton.addEventListener('click', togglePause);
  viewToggle.addEventListener('click', toggleView);
  for (const choice of cameraChoices) {
    choice.addEventListener('change', () => setPilotView(choice.value));
  }
  vr.addEventListener('click', () => enterXR('vr'));
  ar.addEventListener('click', () => enterXR('ar'));
  navigator.xr?.addEventListener('devicechange', detectXR);
  updateScreen();
  detectXR();
  scene.renderer.setAnimationLoop(render);
}
