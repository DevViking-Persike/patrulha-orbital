// Laço principal: estados, câmeras, entradas, painéis e WebXR.
import * as T from 'three';
import { prepararVisor, quest2 } from '../../visor.js';
import { Partida, ARMAS, ITENS, ORDEM, VELOCIDADE, patente } from './regras.js';
import { criarNave } from './nave.js';
import { criarCenario, ambienteReflexo, SOL } from './cenario.js';
import { criarObjetos, criarEfeitos } from './objetos.js';
import { criarCabine } from './cabine.js';
import { desenharSonar, desenharArmas, desenharEstado, desenharAviso, ORDEM_FUGA, num } from './paineis.js';
import { tela, textura } from './formas.js';

const $ = (id) => document.getElementById(id);
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ESCALA = 0.62, MAQUETE = 1 / 14;

const renderer = new T.WebGLRenderer({ canvas: $('cena'), antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local'); renderer.xr.setFramebufferScaleFactor(0.85);
let razao = Math.min(devicePixelRatio || 1, quest2 ? 1 : 1.75);
renderer.setPixelRatio(razao);

const cena = new T.Scene();
cena.environment = ambienteReflexo(renderer); cena.environmentIntensity = 0.75;
const rig = new T.Group(), camera = new T.PerspectiveCamera(58, 1, 0.05, 1200); rig.add(camera); cena.add(rig);

const cenario = criarCenario(cena);
// Tudo que se joga mora em "mundo". Em AR ele encolhe e vira uma maquete à frente da pessoa.
const mundo = new T.Group(); cena.add(mundo);
const nave = criarNave(); nave.raiz.scale.setScalar(ESCALA); mundo.add(nave.raiz);
const objetos = criarObjetos(mundo), efeitos = criarEfeitos(mundo);

// Luzes: sol baixo à frente como recorte, preenchimento quente por trás para a nave ser lida.
const sol = new T.DirectionalLight('#ffb27a', 3.4); sol.position.copy(SOL).multiplyScalar(60); cena.add(sol, sol.target);
const chave = new T.DirectionalLight('#fff0de', 2.3); cena.add(chave, chave.target);
chave.castShadow = true; chave.shadow.mapSize.set(1024, 1024); chave.shadow.bias = -0.0006; chave.shadow.normalBias = 0.02;
Object.assign(chave.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 40 });
cena.add(new T.HemisphereLight('#a78bc0', '#5a2d24', 0.9));

// Telas de bordo: um canvas por painel, reaproveitado como textura.
const cv = { sonar: $('sonar'), armas: $('armas'), estado: tela(900, 300)[0], aviso: tela(1024, 640)[0] };
const cx = {}, tex = {};
for (const k in cv) { cx[k] = cv[k].getContext('2d'); tex[k] = textura(cv[k]); tex[k].generateMipmaps = false; tex[k].minFilter = T.LinearFilter; }
const cabine = criarCabine(tex); cena.add(cabine.raiz);

// Painéis flutuantes para VR/AR, onde a interface HTML não aparece.
const hudXR = new T.Group(), avisoXR = new T.Group(); rig.add(hudXR, avisoXR); hudXR.visible = avisoXR.visible = false;
const placaXR = (g, t, w, h, p, r) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); m.position.set(...p); m.rotation.set(...r); m.renderOrder = 30; g.add(m); return m; };
const pSonar = placaXR(hudXR, tex.sonar, 0.48, 0.36, [0, 0, 0], [0, 0, 0, 'YXZ']), pArmas = placaXR(hudXR, tex.armas, 0.48, 0.36, [0, 0, 0], [0, 0, 0, 'YXZ']);
placaXR(hudXR, tex.estado, 0.6, 0.2, [0, 0.5, -1.3], [0.3, 0, 0]);
// No VR os painéis ficam baixos, fora da rota da nave. Na maquete de AR, sobem para não cobrir a mesa.
function arrumarHud(ar) {
  for (const [m, s] of [[pSonar, -1], [pArmas, 1]]) { m.position.set(s * (ar ? 0.66 : 0.72), ar ? 0.36 : -0.56, ar ? -1.3 : -1.08); m.rotation.set(ar ? 0.2 : -0.42, -s * (ar ? 0.42 : 0.5), 0); }
}
placaXR(avisoXR, tex.aviso, 1.04, 0.65, [0, 0.06, -1.5], [0, 0, 0]);

// Mira: dois quadros alinhados à nave e um colchete no alvo travado.
function quadro(tam, cor, canto) {
  const [c, x] = tela(128, 128); x.strokeStyle = cor; x.lineWidth = 7; x.lineCap = 'round';
  const a = 12, b = 116, l = canto;
  for (const [p, q, i, j] of [[a, a, 1, 1], [b, a, -1, 1], [a, b, 1, -1], [b, b, -1, -1]]) { x.beginPath(); x.moveTo(p + i * l, q); x.lineTo(p, q); x.lineTo(p, q + j * l); x.stroke(); }
  if (canto > 30) { x.fillStyle = cor; x.beginPath(); x.arc(64, 64, 5, 0, 7); x.fill(); }
  const s = new T.Sprite(new T.SpriteMaterial({ map: textura(c), transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); s.scale.setScalar(tam); s.renderOrder = 15; s.visible = false; mundo.add(s); return s;
}
const miraA = quadro(2.3, '#ffd9a0', 34), miraB = quadro(3.4, '#ffd9a0', 22), trava = quadro(4, '#ff6a3c', 26);

// ---------- Estado ----------
let estado = 'apresentacao', partida = new Partida(), interna = false, modoXR = null;
let relogio = 0, dist = 0, velMundo = VELOCIDADE, tremor = 0, corte = 1, voo = 0, recorde = 0, pisca = 0, recado = 0;
const entrada = { x: 0, y: 0, fogo: false, trocar: 0, escolher: null, giro: false };

function iniciar() {
  partida = new Partida(); objetos.limpar(); efeitos.limpar();
  estado = 'jogando'; velMundo = VELOCIDADE; voo = 0; tremor = 0; pisca = 0; nave.corpo.visible = true;
  document.activeElement?.blur?.(); // evita que o espaço acione um botão em foco
  mostrar(); dizer('Passe pela cápsula LEQUE, no centro');
}
function pausar(v = estado === 'jogando') {
  if (v && estado === 'jogando') estado = 'pausado'; else if (!v && estado === 'pausado') { estado = 'jogando'; document.activeElement?.blur?.(); } else return;
  soltar(); mostrar();
}
function trocarCamera() { interna = !interna; corte = 1; mostrar(); }
function encerrar() {
  estado = 'fim'; soltar();
  const p = partida, v = p.fase === 'vitoria', novo = p.pontos > recorde; recorde = Math.max(recorde, p.pontos);
  $('fimTitulo').textContent = v ? 'Travessia cumprida' : 'Nave perdida';
  $('fimPatente').textContent = v ? patente(p) : `Faltavam ${Math.ceil(p.restante)} segundos. ${patente(p)}.`;
  $('fimPontos').textContent = num(p.pontos);
  $('fimRecorde').textContent = novo ? 'Melhor voo desta sessão' : `Melhor desta sessão: ${num(recorde)}`;
  const precisao = p.placar.disparos ? Math.round((100 * p.placar.acertos) / p.placar.disparos) : 0;
  const linhas = [['Casco', Math.round(p.integridade) + '%'], ['Abatidos', p.placar.abatidos], ['Cápsulas', `${p.placar.itens} de 6`], ['Portais', `${p.placar.portais} de 4`], ['Rasantes', p.placar.rasantes], ['Precisão', precisao + '%']];
  $('fimLista').replaceChildren(...linhas.map(([a, b]) => { const d = document.createElement('div'), t = document.createElement('dt'), q = document.createElement('dd'); t.textContent = a; q.textContent = b; d.append(t, q); return d; }));
  mostrar();
}
function mostrar() {
  const b = document.body.dataset; b.estado = estado; b.camera = interna ? 'interna' : 'externa'; b.fase = partida.fase;
  for (const [id, e] of [['telaInicio', 'apresentacao'], ['telaPausa', 'pausado'], ['telaFim', 'fim']]) $(id).hidden = estado !== e;
  $('hud').hidden = estado === 'apresentacao'; $('botoes').hidden = estado !== 'jogando';
  $('camera').textContent = interna ? 'Sair da cabine' : 'Cabine';
  desenharAviso(cx.aviso, estado, partida); tex.aviso.needsUpdate = true;
}
function dizer(t) { $('recado').textContent = t; recado = 2.6; $('recado').classList.add('vivo'); }

// ---------- Entradas ----------
const teclas = new Set();
const codigo = (e) => e.code || ({ ' ': 'Space', Esc: 'Escape' }[e.key] ?? (e.key.length === 1 ? (/[0-9]/.test(e.key) ? 'Digit' + e.key : 'Key' + e.key.toUpperCase()) : e.key));
const USADAS = new Set(['Enter', 'NumpadEnter', 'Space', 'Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'KeyQ', 'KeyE', 'ShiftLeft', 'ShiftRight', 'Digit1', 'Digit2', 'Digit3', 'Digit4']);
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = codigo(e); if (!USADAS.has(k)) return;
  // Botão alcançado com Tab responde a Enter e Espaço como de costume.
  if (estado !== 'jogando' && document.activeElement?.tagName === 'BUTTON' && (k === 'Enter' || k === 'Space')) return;
  e.preventDefault(); teclas.add(k); if (e.repeat) return;
  if (k === 'Enter' || k === 'NumpadEnter') { if (estado !== 'jogando') iniciar(); }
  else if (k === 'Escape') pausar();
  else if (k === 'KeyC') trocarCamera();
  else if (estado === 'jogando') { if (k === 'KeyQ') entrada.trocar = 1; else if (k === 'KeyE' || k.startsWith('Shift')) entrada.giro = true; else if (k.startsWith('Digit')) entrada.escolher = ORDEM[k.at(-1) - 1]; }
});
addEventListener('keyup', (e) => { const k = codigo(e); teclas.delete(k); if (USADAS.has(k) && document.activeElement?.tagName !== 'BUTTON') e.preventDefault(); });
function soltar() { teclas.clear(); toque.ativo = false; Object.assign(entrada, { x: 0, y: 0, fogo: false, trocar: 0, escolher: null, giro: false }); }
addEventListener('blur', () => { teclas.clear(); toque.ativo = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden && !modoXR) pausar(true); });

// Arrastar na tela pilota e dispara: atende toque e o navegador plano do Quest.
const toque = { ativo: false, id: 0, x0: 0, y0: 0, x: 0, y: 0 };
$('cena').addEventListener('pointerdown', (e) => { if (estado !== 'jogando') return; Object.assign(toque, { ativo: true, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 }); $('cena').setPointerCapture(e.pointerId); });
$('cena').addEventListener('pointermove', (e) => { if (!toque.ativo || e.pointerId !== toque.id) return; const r = Math.min(innerWidth, innerHeight) * 0.13; toque.x = T.MathUtils.clamp((e.clientX - toque.x0) / r, -1, 1); toque.y = T.MathUtils.clamp((toque.y0 - e.clientY) / r, -1, 1); });
for (const n of ['pointerup', 'pointercancel']) $('cena').addEventListener(n, (e) => { if (e.pointerId === toque.id) toque.ativo = false; });
for (const [id, f] of [['partir', iniciar], ['denovo', iniciar], ['recomecar', iniciar], ['retomar', () => pausar(false)], ['camera', trocarCamera], ['camera0', trocarCamera], ['pausa', () => pausar(true)], ['troca', () => { entrada.trocar = 1; }], ['girar', () => { entrada.giro = true; }]]) $(id).addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); f(); });

// Controles do Quest e gamepads comuns. Índices do perfil xr-standard: 0 gatilho, 1 aperto, 3 alavanca, 4 A/X, 5 B/Y.
const antes = new Map();
function lerControles() {
  const s = { x: 0, y: 0, fogo: false }, sessao = renderer.xr.getSession();
  if (sessao && sessao.visibilityState !== 'visible') return s;
  const lista = sessao ? [...sessao.inputSources].filter((i) => i.gamepad).map((i) => [i.handedness, i.gamepad, true]) : [...(navigator.getGamepads?.() ?? [])].filter((g) => g?.connected && g.mapping === 'standard').map((g) => ['pad', g, false]);
  for (const [nome, g, xr] of lista) {
    const ap = g.buttons.map((b) => b.pressed || b.value > 0.5), a0 = antes.get(nome) || [], novo = (i) => ap[i] && !a0[i];
    antes.set(nome, ap);
    const ax = xr && g.axes.length > 3 ? [g.axes[2], g.axes[3]] : [g.axes[0] || 0, g.axes[1] || 0], zona = (v) => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84);
    s.x += zona(ax[0]); s.y -= zona(ax[1]);
    const M = xr ? { fogo: [0], giro: [1], pausa: [3], cam: [4], arma: [5], ir: [0, 4] } : { fogo: [0, 7], giro: [1, 5], pausa: [9], cam: [3], arma: [2, 4], ir: [0, 9] };
    if (M.fogo.some((i) => ap[i])) s.fogo = true;
    if (estado === 'jogando') { if (M.giro.some(novo)) entrada.giro = true; if (M.arma.some(novo)) entrada.trocar = 1; if (M.cam.some(novo)) trocarCamera(); else if (M.pausa.some(novo)) pausar(true); }
    else if (M.ir.some(novo)) { if (estado === 'pausado') pausar(false); else if (fimEm <= 0) iniciar(); }
    else if (M.cam.some(novo)) trocarCamera();
  }
  return s;
}
function vibrar(f, ms) { for (const i of renderer.xr.getSession()?.inputSources ?? []) i.gamepad?.hapticActuators?.[0]?.pulse?.(f, ms); }
let fimEm = 0;
function lerEntrada() {
  const g = lerControles(), q = (...k) => k.some((c) => teclas.has(c));
  let x = (q('KeyD', 'ArrowRight') ? 1 : 0) - (q('KeyA', 'ArrowLeft') ? 1 : 0) + g.x, y = (q('KeyW', 'ArrowUp') ? 1 : 0) - (q('KeyS', 'ArrowDown') ? 1 : 0) + g.y;
  if (toque.ativo) { x += toque.x; y += toque.y; }
  entrada.x = T.MathUtils.clamp(x, -1, 1); entrada.y = T.MathUtils.clamp(y, -1, 1); entrada.fogo = q('Space') || g.fogo || toque.ativo;
}

// ---------- Acontecimentos da partida ----------
const FOGO = ['#ffd27a', '#ff8a3c', '#ff4a22', '#fff2d0'];
function reagir() {
  for (const e of partida.eventos) {
    if (e.tipo === 'tiro') { const n = partida.nave, l = e.arma === 'pulso' ? [-1.09, 1.09] : [0]; if (!interna) for (const s of l) efeitos.flash(n.x + s, n.y - 0.1, -1.6, 0.7, 0.07, ARMAS[e.arma].cor); if (e.arma === 'lanca') tremor = Math.max(tremor, 0.16); vibrar(0.15, 25); }
    else if (e.tipo === 'faisca') efeitos.estouro(e.x, e.y, e.z, 5, 11, 0.5, ['#fff2d0', ARMAS[e.arma].cor], 0.35);
    else if (e.tipo === 'explosao') {
      const chefe = e.de === 'carranca', r = e.raio;
      efeitos.flash(e.x, e.y, e.z, r * (chefe ? 6 : 5), chefe ? 0.8 : 0.32); efeitos.anel(e.x, e.y, e.z, r * (chefe ? 6 : 3.6), chefe ? 1.1 : 0.5);
      efeitos.estouro(e.x, e.y, e.z, chefe ? 150 : 26, chefe ? 34 : 14, chefe ? 2.2 : 1.1, FOGO, chefe ? 1.6 : 0.8);
      efeitos.quebrar(e.x, e.y, e.z, chefe ? 40 : 10, chefe ? 22 : 10, r * (chefe ? 0.2 : 0.34), e.de === 'rocha' ? ['#8a5a48', '#5a3a36'] : chefe ? ['#a32218', '#e0a528', '#1d1718'] : ['#4d4356', '#d8c13a', '#ff2f5e']);
      if (e.ganho) efeitos.texto(e.x, e.y + r, e.z, '+' + num(e.ganho), chefe ? '#ffd24d' : '#ffe1a8', chefe ? 1.8 : 1);
      if (chefe) { tremor = 1; dizer('Carranca derrubada!'); }
    } else if (e.tipo === 'item') {
      const i = ITENS[e.item]; efeitos.anel(e.x, e.y, 0, 4, 0.55, i.cor); efeitos.estouro(e.x, e.y, -1, 22, 9, 0.6, [i.cor, '#ffffff'], 0.6);
      dizer(e.item === 'reparo' ? 'REPARO: casco recuperado' : e.item === 'escudo' ? 'ESCUDO: absorve duas batidas' : `${i.nome} acoplada: ${ARMAS[e.item].nota}`); vibrar(0.4, 80);
    } else if (e.tipo === 'portal') { efeitos.anel(e.x, e.y, -2, 6.5, 0.6, '#7dffe0'); efeitos.texto(e.x, e.y + 3, -6, '+' + num(e.ganho), '#8dffe2', 1.1); }
    else if (e.tipo === 'rasante') efeitos.texto(e.x, e.y + 1.6, -4, 'RASANTE +25', '#f3e7d2', 0.9);
    else if (e.tipo === 'dano') { tremor = Math.max(tremor, 0.75); pisca = 1; $('dano').style.setProperty('--lado', e.lado < 0 ? '0%' : '100%'); efeitos.estouro(partida.nave.x + e.lado, partida.nave.y, -0.8, 26, 10, 0.7, FOGO, 0.6); vibrar(0.9, 180); }
    else if (e.tipo === 'escudo') { tremor = Math.max(tremor, 0.4); nave.pisca = 1.4; efeitos.anel(partida.nave.x, partida.nave.y, 0, 5, 0.5, '#6fb7ff'); dizer('Escudo absorveu a batida'); vibrar(0.6, 100); }
    else if (e.tipo === 'desvio') efeitos.texto(e.x, e.y + 1.5, -3, 'DESVIOU', '#8dffe2', 0.9);
    else if (e.tipo === 'vazia') dizer(`${ARMAS[e.arma].nome} sem carga`);
    else if (e.tipo === 'chefe') dizer('A CARRANCA bloqueia o cânion');
    else if (e.tipo === 'derrota') { efeitos.flash(e.x, e.y, 0, 14, 0.7); efeitos.estouro(e.x, e.y, 0, 140, 18, 1.5, FOGO, 1.6); efeitos.quebrar(e.x, e.y, 0, 30, 12, 0.5, [CREME, '#e2621b', '#231c1f']); nave.corpo.visible = false; tremor = 1; fimEm = 1.5; }
    else if (e.tipo === 'vitoria') { fimEm = 1.7; dizer('Saída do cânion à vista!'); }
  }
  partida.eventos.length = 0;
}
const CREME = '#e9dcc3';

// ---------- Câmeras ----------
const alvoP = new T.Vector3(), alvoO = new T.Vector3(), olhar = new T.Vector3(), eu = new T.Vector3(), q1 = new T.Quaternion(), m1 = new T.Matrix4(), CIMA = new T.Vector3(0, 1, 0);
const olhos = () => eu.set(partida.nave.x, partida.nave.y + 0.42, 0.1);
function enquadrar(dt) {
  const n = partida.nave, aspecto = innerWidth / innerHeight, ar = modoXR === 'immersive-ar';
  const maquete = ar && !interna; mundo.scale.setScalar(maquete ? MAQUETE : 1); mundo.position.set(0, maquete ? -0.42 : 0, maquete ? -1.35 : 0);
  if (modoXR) {
    cabine.traseira.visible = true;
    if (interna) rig.position.copy(olhos());
    else if (ar) rig.position.set(0, 0, 0);
    else { alvoP.set(n.x * 0.78, n.y * 0.7 + 1.7, 9); rig.position.lerp(alvoP, corte ? 1 : 1 - Math.exp(-dt * 4)); }
    corte = 0; return;
  }
  rig.position.set(0, 0, 0);
  tremor = Math.max(0, tremor - dt * 1.5);
  const s = tremor * tremor * (calmo ? 0.15 : 1), sx = Math.sin(relogio * 61) * s, sy = Math.sin(relogio * 47 + 2) * s;
  let fov, rolo = 0; const baixa = innerHeight < 560 && aspecto > 1;
  if (interna) {
    camera.position.copy(olhos()); camera.position.x += sx * 0.02; camera.position.y += sy * 0.02;
    // Em janelas estreitas o campo abre até caberem as duas telas laterais.
    fov = T.MathUtils.clamp(2 * Math.atan(0.83 / aspecto) * T.MathUtils.RAD2DEG, baixa ? 54 : 70, 92);
    const recuo = Math.max(0, 0.63 / (Math.tan((fov * Math.PI) / 360) * aspecto) - 0.76);
    camera.position.z += recuo; cabine.traseira.visible = recuo < 0.05;
    const giro = n.giro > 0 && !calmo ? n.giroLado * -Math.sin((1 - n.giro / 0.55) * Math.PI) * 0.35 : 0;
    camera.rotation.set((baixa ? -0.2 : recuo > 0.05 ? 0.02 : -0.13) + sy * 0.02, -n.vx * 0.0035, -n.vx * 0.0045 + giro + sx * 0.02, 'YXZ');
    cabine.raiz.rotation.z = 0; corte = 0;
  } else {
    fov = aspecto < 1 ? 78 : 58;
    if (estado === 'apresentacao') {
      const a = 2.45 + Math.sin(relogio * 0.16) * 0.55, r = aspecto < 1 ? 13 : 7;
      alvoP.set(Math.sin(a) * r, 1.75 + Math.sin(relogio * 0.21) * 0.5, Math.cos(a) * r);
      // Desloca o enquadramento para a nave respirar ao lado do título.
      alvoO.set(0, 0.1, 0); olhar.subVectors(alvoO, alvoP).cross(CIMA).normalize().multiplyScalar(aspecto < 1 ? 0 : -1.65); alvoO.add(olhar); if (aspecto < 1) alvoO.y -= 3.4;
    } else {
      const longe = aspecto < 1 ? 12.5 : 9.4, v = partida.fase === 'vitoria' ? voo : 0;
      alvoP.set(n.x * 0.74, n.y * 0.62 + 2.35 + v * 1.2, longe); alvoO.set(n.x * 0.86, n.y * 0.74 + 0.9, -24 - v * 40); rolo = -n.vx * 0.0035;
    }
    const k = corte ? 1 : 1 - Math.exp(-dt * (estado === 'apresentacao' ? 1.6 : 5.5));
    camera.position.lerp(alvoP, k); m1.lookAt(alvoP, alvoO, CIMA); q1.setFromRotationMatrix(m1).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), rolo));
    camera.quaternion.slerp(q1, k); camera.position.x += sx * 0.35; camera.position.y += sy * 0.35; corte = 0;
  }
  if (Math.abs(camera.fov - fov) > 0.01 || camera.aspect !== aspecto) { camera.fov = fov; camera.aspect = aspecto; camera.updateProjectionMatrix(); }
}

function posarNave(dt) {
  const n = partida.nave, t = relogio, g = nave.raiz, c = nave.corpo;
  if (partida.fase === 'vitoria') voo += dt;
  g.position.set(n.x, n.y + voo * voo * 1.4, -voo * voo * 26);
  const rolo = n.giro > 0 ? -n.giroLado * Math.pow(1 - n.giro / 0.55, 0.8) * Math.PI * 2 : 0;
  c.rotation.set(n.vy * 0.022 + Math.sin(t * 1.4) * 0.012, -n.vx * 0.016, -n.vx * 0.042 + rolo + Math.sin(t * 1.1) * 0.02);
  if (estado === 'apresentacao') c.position.y = Math.sin(t * 1.2) * 0.12; else c.position.y = 0;
  // Na cabine ficam só asas e naceles, em escala real, vistas pelas janelas.
  for (const m of nave.externas) m.visible = !interna;
  g.scale.setScalar(interna ? 1 : ESCALA);
  if (interna) { c.rotation.set(0, 0, 0); g.position.y -= 0.35; g.position.z += 0.5; }
  nave.pisca = Math.max(0, (nave.pisca || 0) - dt * 3);
  nave.atualizar(dt, t, { arma: partida.arma, escudo: partida.escudo, forca: estado === 'pausado' ? 0.8 : 1 + (n.giro > 0 ? 0.7 : 0) + Math.min(1.4, voo * 2), pisca: nave.pisca });
  cabine.raiz.visible = interna; cabine.luz.intensity = interna ? 0.55 : 0;
  if (interna) { cabine.raiz.position.copy(olhos()); if (estado !== 'pausado') cabine.atualizar(dt, t, partida, entrada); }
  chave.target.position.copy(g.position); chave.position.set(g.position.x + 7, g.position.y + 13, g.position.z + 12);
}

// ---------- Interface ----------
const txt = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
let tSonar = 0, tArmas = 0;
function interface_(dt) {
  const p = partida, i = Math.round(p.integridade);
  txt('pontos', num(p.pontos)); txt('tempo', Math.ceil(p.restante) + ' s'); txt('casco', i + '%'); txt('cadeia', p.cadeia > 1 ? '×' + p.cadeia : '');
  $('barraTempo').style.transform = `scaleX(${p.progresso})`; $('barraCasco').style.transform = `scaleX(${i / 100})`;
  $('trilho').setAttribute('aria-valuenow', String(Math.round(p.progresso * 100))); $('medidor').setAttribute('aria-valuenow', String(i));
  document.body.dataset.casco = i > 55 ? 'bom' : i > 28 ? 'medio' : 'ruim';
  const s = p.sonar, al = $('alerta'), on = estado === 'jogando' && s.nivel === 2 && s.fuga; al.classList.toggle('vivo', !!on); if (on) txt('alerta', ORDEM_FUGA[s.fuga.nome]);
  if (recado > 0 && estado === 'jogando' && (recado -= dt) <= 0) $('recado').classList.remove('vivo');
  pisca = Math.max(0, pisca - dt * 1.8); $('dano').style.opacity = pisca * 0.85;
  if ((tSonar -= dt) <= 0) { tSonar = 0.045; desenharSonar(cx.sonar, p, relogio); tex.sonar.needsUpdate = true; }
  if ((tArmas -= dt) <= 0) { tArmas = 0.1; desenharArmas(cx.armas, p, !!modoXR); desenharEstado(cx.estado, p); tex.armas.needsUpdate = tex.estado.needsUpdate = true; }
  hudXR.visible = !!modoXR && !interna && estado === 'jogando'; avisoXR.visible = !!modoXR && estado !== 'jogando';
}
function mirar() {
  const n = partida.nave, on = estado === 'jogando'; miraA.visible = miraB.visible = on; trava.visible = false; if (!on) return;
  miraA.position.set(n.x + n.vx * 0.06, n.y + n.vy * 0.05, -24); miraB.position.set(n.x + n.vx * 0.14, n.y + n.vy * 0.11, -50);
  const a = partida.objetos.find((o) => o.id === partida.alvo); if (a) { trava.visible = true; trava.position.set(a.x, a.y, a.z); trava.scale.setScalar((a.raio * 2.7 + 0.8) * (1 + Math.sin(relogio * 12) * 0.05)); }
}

// ---------- Laço ----------
let ultimo = 0, lento = 0, amostra = 0;
function quadroGeral(agora) {
  const dt = Math.min(0.1, Math.max(0, (agora - ultimo) / 1000)); ultimo = agora;
  perfil?.quadro(agora, estado === 'jogando' && partida.fase === 'jogando');
  avancar(dt); renderer.render(cena, camera);
  // Se o aparelho não acompanha, baixa a resolução em vez de engasgar.
  if (!modoXR && estado === 'jogando' && dt > 0) { amostra += dt; lento += dt > 1 / 42 ? dt : 0; if (amostra > 2) { if (lento / amostra > 0.6 && razao > 0.7) { razao = Math.max(0.7, razao * 0.78); renderer.setPixelRatio(razao); ajustar(); } amostra = lento = 0; } }
}
function avancar(dt) {
  lerEntrada();
  if (estado !== 'pausado') {
    relogio += dt;
    if (estado === 'jogando') {
      partida.passo(dt, entrada); reagir();
      if (partida.fase !== 'jogando') { velMundo += ((partida.fase === 'derrota' ? 6 : VELOCIDADE * 1.8) - velMundo) * Math.min(1, dt * 2.2); for (const o of partida.objetos) o.z += velMundo * dt; if ((fimEm -= dt) <= 0) encerrar(); }
    } else if (estado === 'fim') { fimEm -= dt; for (const o of partida.objetos) o.z += velMundo * dt; partida.objetos = partida.objetos.filter((o) => o.z < 30); }
    dist += (estado === 'apresentacao' ? VELOCIDADE * 0.55 : velMundo) * dt;
    for (const s of partida.tiros) if (s.guiado) efeitos.emitir(s.x, s.y, s.z + 0.7, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 22, 0.45, 0.75, '#ff8a4a');
    efeitos.atualizar(dt, velMundo);
  }
  posarNave(dt); enquadrar(dt);
  objetos.atualizar(partida, relogio, modoXR === 'immersive-ar' ? (interna ? 110 : 75) : Infinity);
  cenario.atualizar(dist, relogio, modoXR ? rig.position : camera.position);
  mirar(); interface_(dt);
}
function ajustar() {
  if (renderer.xr.isPresenting) return;
  renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); efeitos.u.uAlt.value = (innerHeight * razao) / 2;
}
addEventListener('resize', ajustar);

// ---------- WebXR ----------
async function prepararXR() {
  const nota = $('notaXR');
  if (window.top !== window.self) { nota.textContent = 'Use Abrir voo B para entrar em VR ou AR no visor.'; return; }
  if (!navigator.xr) { nota.textContent = isSecureContext ? 'Este navegador não oferece WebXR. O jogo segue normal na tela.' : 'VR e AR pedem HTTPS ou localhost. Neste endereço o jogo segue normal na tela.'; return; }
  let algum = false;
  for (const [modo, id] of [['immersive-vr', 'vr'], ['immersive-ar', 'ar']]) {
    const ok = await navigator.xr.isSessionSupported(modo).catch(() => false); if (!ok) continue;
    algum = true; $(id).hidden = false; $(id).addEventListener('click', () => entrarXR(modo));
  }
  nota.textContent = algum ? 'Coloque o visor e escolha VR ou AR.' : 'Nenhum visor compatível foi encontrado. O jogo segue normal na tela.';
}
async function entrarXR(modo) {
  let sessao;
  try {
    sessao = await navigator.xr.requestSession(modo, { requiredFeatures: ['local'] });
    modoXR = modo; corte = 1; const ar = modo === 'immersive-ar', nevoa = cena.fog; arrumarHud(ar);
    cenario.fundo.visible = cenario.riscos.visible = !ar; if (ar) cena.fog = null;
    chave.castShadow = false; cenario.leve(true); antes.clear(); camera.position.set(0, 0, 0); camera.quaternion.identity();
    sessao.addEventListener('end', () => { modoXR = null; corte = 1; cena.fog = nevoa; cenario.fundo.visible = cenario.riscos.visible = true; chave.castShadow = true; cenario.leve(false); antes.clear(); pausar(true); ajustar(); mostrar(); });
    sessao.addEventListener('visibilitychange', () => { if (sessao.visibilityState !== 'visible') pausar(true); });
    await renderer.xr.setSession(sessao); renderer.xr.setFoveation?.(1);
    perfil?.iniciar(sessao, ar ? 'ar' : 'vr');
    const c = sessao.renderState.baseLayer ?? renderer.xr.getBaseLayer?.(); efeitos.u.uAlt.value = (c?.framebufferHeight ?? c?.textureHeight ?? 1800) / 2; mostrar();
    return true;
  } catch (e) {
    if (sessao) await sessao.end().catch(() => {});
    $('notaXR').textContent = 'O visor não abriu a sessão: ' + (e.message || e.name);
    return false;
  }
}

// ---------- Partida do programa ----------
ajustar(); desenharSonar(cx.sonar, partida, 0); desenharArmas(cx.armas, partida); desenharEstado(cx.estado, partida); mostrar();
// Compila tudo antes da primeira partida, para nada engasgar quando um inimigo novo surgir.
const amostras = objetos.amostras(); cena.add(...amostras); cabine.raiz.visible = true; for (const k in nave.modulos) nave.modulos[k].visible = true;
renderer.compile(cena, camera); renderer.render(cena, camera); cena.remove(...amostras); cabine.raiz.visible = false;
$('carregando').remove();
const perfil = prepararVisor('b', renderer, tipo => entrarXR('immersive-' + tipo));
if (!perfil) prepararXR();
renderer.setAnimationLoop(quadroGeral);

// Leitura de estado para conferência pelo console. Não altera a partida.
window.carcara = { get estado() { return estado; }, get partida() { return partida; }, get interna() { return interna; }, get razao() { return razao; }, info: renderer.info, cabine, camera, nave };
