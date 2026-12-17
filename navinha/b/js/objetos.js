// Tudo que vem pelo corredor: rochas, colunas, cercas, portais, cápsulas, mutucas e a Carranca.
import * as T from 'three';
import { casco, asa, espelhar, juntar, Montador, tela, textura, ruido3 } from './formas.js';
import { ARMAS, ITENS } from './regras.js';

// Cor de vértice acima de 1 vira brilho próprio, então pintura e luzes cabem na mesma malha.
export function vivo(opcoes) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, ...opcoes });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += max(vColor.rgb - 1.0, vec3(0.0)) * 1.4;');
  };
  m.customProgramCacheKey = () => 'vivo';
  return m;
}

function brilho(cor, meio = 'rgba(255,255,255,.9)') {
  const [c, x] = tela(128, 128);
  const g = x.createRadialGradient(64, 64, 1, 64, 64, 64);
  g.addColorStop(0, '#fff'); g.addColorStop(0.14, meio); g.addColorStop(0.34, cor); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return textura(c);
}

function rocha(v) {
  const g = new T.IcosahedronGeometry(1, 7), p = g.attributes.position, cor = new Float32Array(p.count * 3);
  const q = new T.Vector3(), c = new T.Color(), alonga = [[1.1, 0.86, 1], [0.92, 1.12, 0.95], [1.05, 0.95, 1.1], [1, 1, 0.86]][v];
  const s = 11.3 * (v + 1);
  for (let i = 0; i < p.count; i++) {
    q.fromBufferAttribute(p, i).normalize();
    const g1 = ruido3(q.x * 1.6 + s, q.y * 1.6, q.z * 1.6), g2 = ruido3(q.x * 4 + s, q.y * 4, q.z * 4), g3 = ruido3(q.x * 9, q.y * 9 + s, q.z * 9);
    const veio = Math.abs(ruido3(q.x * 2.3, q.y * 2.3 + s, q.z * 2.3) - 0.5);
    let r = 0.72 + g1 * 0.42 + g2 * 0.17 + g3 * 0.06;
    if (veio < 0.035) r -= 0.055;
    p.setXYZ(i, q.x * r * alonga[0], q.y * r * alonga[1], q.z * r * alonga[2]);
    c.set('#5a4140').lerp(new T.Color('#b27a58'), g2 * 0.75).multiplyScalar(0.5 + g1 * 0.7 + g3 * 0.25);
    if (veio < 0.035) c.setRGB(1, 0.24, 0.06).multiplyScalar(1.4 + (0.035 - veio) * 46);
    c.toArray(cor, i * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(cor, 3));
  g.computeVertexNormals();
  return g;
}

function coluna(v) {
  // Topo em y = 0, base bem abaixo d'água. Raio nominal 1.
  const A = 34, N = 22, pos = [], cor = [], idx = [], c = new T.Color();
  for (let i = 0; i <= A; i++) {
    const y = -Math.pow(i / A, 1.15) * 19;
    const estrato = Math.sin(y * 2.1 + v) * 0.07 + Math.sin(y * 5.3) * 0.035;
    for (let j = 0; j <= N; j++) {
      const a = ((j % N) / N) * Math.PI * 2, nx = Math.cos(a), nz = Math.sin(a);
      const n = ruido3(nx * 1.7 + v * 9, y * 0.55, nz * 1.7) - 0.5, n2 = ruido3(nx * 4.2, y * 1.7 + v, nz * 4.2) - 0.5;
      const r = (i === 0 ? 0.52 : i === 1 ? 0.84 : 0.97) + estrato + n * 0.34 + n2 * 0.15 - y * 0.012;
      pos.push(nx * r, i === 0 ? n * 0.4 : y + n2 * 0.35, nz * r);
      const faixa = Math.sin(y * 2.1 + n * 4) * 0.5 + 0.5;
      c.set('#5b2f2c').lerp(new T.Color('#c9825a'), faixa * 0.75).multiplyScalar(0.66 + n2 * 0.7);
      if (Math.abs(y + 1.35) < 0.36) c.setRGB(1, 0.4, 0.1).multiplyScalar(j % 3 === 0 ? 2.3 : 0.5);
      cor.push(c.r, c.g, c.b);
    }
  }
  const L = N + 1;
  for (let i = 0; i < A; i++) for (let j = 0; j < N; j++) { const p = i * L + j, q = p + 1, r = p + L, t = r + 1; idx.push(p, q, r, q, t, r); }
  pos.push(0, 0.16, 0); cor.push(0.5, 0.3, 0.24);
  for (let j = 0; j < N; j++) idx.push((A + 1) * L, j + 1, j);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(cor, 3));
  g.setIndex(idx);
  const f = g.toNonIndexed(); f.computeVertexNormals();
  return f;
}

function portal() {
  const m = new Montador();
  m.add(new T.TorusGeometry(3.82, 0.5, 12, 72), '#47343a');
  m.add(new T.TorusGeometry(3.82, 0.56, 10, 72, Math.PI * 2), '#2c2429', [0, 0, -0.16], undefined, [1, 1, 0.7]);
  m.add(new T.TorusGeometry(3.27, 0.06, 8, 72), '#7dffe0', [0, 0, 0.1], undefined, undefined, 2.4);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, co = Math.cos(a), se = Math.sin(a);
    m.caixa(i % 3 ? '#77574b' : '#e2621b', [co * 3.95, se * 3.95, 0.02], [1.25, 0.86, 1.15], [0, 0, a]);
    m.caixa('#1c171b', [co * 3.9, se * 3.9, 0.6], [0.8, 0.34, 0.08], [0, 0, a]);
    m.caixa('#7dffe0', [co * 3.9, se * 3.9, 0.65], [0.5, 0.1, 0.05], [0, 0, a], 2.4);
    for (const d of [-0.34, 0.34]) m.caixa('#a98a72', [co * 4.25 - se * d, se * 4.25 + co * d, 0.45], [0.16, 0.1, 0.3], [0, 0, a]);
  }
  return juntar(m.pecas);
}

function mutuca() {
  const m = new Montador(), asaG = new T.CircleGeometry(1, 20);
  const torax = new T.SphereGeometry(1, 20, 14), olho = new T.IcosahedronGeometry(1, 2);
  m.add(torax, '#39313f', [0, 0, -0.1], undefined, [0.5, 0.46, 0.62]);
  m.add(torax, '#4d4356', [0, 0.16, -0.12], undefined, [0.4, 0.38, 0.5]);
  for (let i = 0; i < 6; i++) m.add(torax, i % 2 ? '#d8c13a' : '#2b2530', [0, -0.06 - i * 0.045, -0.62 - i * 0.2], undefined, [0.44 - i * 0.055, 0.39 - i * 0.05, 0.17]);
  m.cano('#8d8090', [0, -0.34, -1.82], 0.035, 0.36, { razao: 0.2, rot: [-Math.PI / 2, 0, 0] });
  m.add(torax, '#2a242e', [0, 0.02, 0.5], undefined, [0.36, 0.3, 0.26]);
  for (const s of [-1, 1]) {
    m.add(olho, '#ff2f5e', [s * 0.27, 0.12, 0.58], [0.3, s, 0], [0.25, 0.29, 0.22], 1.9);
    m.caixa('#19151c', [s * 0.27, 0.12, 0.6], [0.02, 0.56, 0.3], [0, 0, s * 0.3]);
    m.tubo('#8d8090', [[s * 0.09, 0.26, 0.66], [s * 0.17, 0.46, 0.86], [s * 0.36, 0.5, 1.02]], 0.016, { seg: 8, lados: 6 });
    for (let i = 0; i < 3; i++) m.tubo('#6d6072', [[s * 0.32, -0.2, 0.2 - i * 0.3], [s * 0.8, 0.04 - i * 0.03, 0.34 - i * 0.42], [s * 1.02, -0.56, 0.42 - i * 0.5], [s * 0.96, -0.8, 0.5 - i * 0.5]], 0.032, { seg: 12, lados: 6 });
    m.cano('#8d8090', [s * 0.13, -0.24, 0.86], 0.045, 0.66, { lados: 10 });
    m.cano('#ff8a3c', [s * 0.13, -0.24, 1.2], 0.04, 0.04, { lados: 10, forca: 2.2 });
    m.caixa('#e2621b', [s * 0.36, 0.3, -0.1], [0.04, 0.05, 0.5], [0, 0, s * 0.5]);
  }
  const asas = [-1, 1].map((s) => {
    const a = new Montador();
    a.add(asaG, '#ffd0bb', [s * 0.98, 0, -0.18], [-Math.PI / 2, 0, s * 0.32], [0.98, 0.3, 1]);
    a.add(asaG, '#ffa98e', [s * 0.72, -0.04, -0.6], [-Math.PI / 2, 0, s * -0.35], [0.7, 0.22, 1]);
    return juntar(a.pecas);
  });
  return { corpo: juntar(m.pecas), asas };
}

// Carranca: cabeça de proa dos barcos do São Francisco, refeita como nave de guerra.
function carranca() {
  const m = new Montador(), E = new T.SphereGeometry(1, 28, 20);
  const V = '#a32218', P = '#1d1718', B = '#f0e5cf', A = '#e0a528', M = '#5b3a2a';
  m.add(casco([
    { z: -3.2, w: 1.5, c: 1.6, b: 1.2, y: 0.2, e: 2.8 }, { z: -1.4, w: 2.35, c: 2.3, b: 1.9, y: 0.1, e: 3 }, { z: 0.6, w: 2.4, c: 2.1, b: 2.1, y: 0, e: 3 },
    { z: 1.9, w: 1.95, c: 1.5, b: 1.9, y: -0.2, e: 2.8 }, { z: 2.7, w: 1.45, c: 0.7, b: 1.5, y: -0.45, e: 2.6 },
  ], { n: 40, passos: 4 }), V);
  // Focinho, narinas e maxilar aberto.
  m.add(casco([{ z: 1.6, w: 1.1, c: 0.6, b: 0.4, y: 0.35 }, { z: 2.8, w: 0.95, c: 0.55, b: 0.35, y: 0.28 }, { z: 3.5, w: 0.8, c: 0.34, b: 0.3, y: 0.18 }], { n: 28 }), '#c23323');
  m.caixa(P, [0, -0.72, 2.75], [2.7, 1.0, 0.5]); m.caixa('#ff5a24', [0, -0.75, 2.98], [2.1, 0.5, 0.1], undefined, 1.8);
  m.caixa(V, [0, -1.62, 2.6], [2.9, 0.5, 1.2], [0.12, 0, 0]); m.caixa(B, [0, -1.36, 3.12], [2.6, 0.12, 0.2]);
  for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.3, canino = i === 1 || i === 7; m.add(new T.ConeGeometry(0.15, canino ? 0.72 : 0.42, 4), B, [x, -0.28 - (canino ? 0.14 : 0), 3.05], [Math.PI, Math.PI / 4, 0]); if (i % 8) m.add(new T.ConeGeometry(0.14, 0.4, 4), B, [x + 0.02, -1.18, 3.08], [0, Math.PI / 4, 0]); }
  m.cano('#3a3034', [0, -0.75, 3.1], 0.34, 0.9, { lados: 20 }); m.cano('#ffb04d', [0, -0.75, 3.57], 0.22, 0.04, { lados: 20, forca: 2.4 });
  for (const s of [-1, 1]) {
    m.add(E, P, [s * 0.5, 0.32, 3.42], undefined, [0.22, 0.17, 0.12]);
    // Olhos saltados com íris acesa e pálpebra.
    m.add(E, P, [s * 1.05, 1.12, 1.95], undefined, [0.82, 0.78, 0.5]); m.add(E, B, [s * 1.05, 1.1, 2.16], undefined, [0.62, 0.6, 0.48]);
    m.add(E, '#ff6a1f', [s * 1.02, 1.06, 2.5], undefined, [0.31, 0.33, 0.18], 2.2); m.add(E, '#120c0c', [s * 1.01, 1.05, 2.63], undefined, [0.12, 0.2, 0.08]);
    m.caixa(A, [s * 1.1, 1.82, 2.1], [1.5, 0.26, 0.6], [0.1, 0, s * 0.32]); m.caixa(P, [s * 1.1, 1.66, 2.16], [1.4, 0.1, 0.6], [0.1, 0, s * 0.32]);
    // Orelhas, bochechas pintadas e motores.
    m.add(new T.ConeGeometry(0.62, 1.9, 5), M, [s * 2.2, 1.95, -0.2], [0, 0, -s * 0.55]); m.add(new T.ConeGeometry(0.34, 1.2, 5), A, [s * 2.22, 1.9, 0.12], [0, 0, -s * 0.55]);
    for (let i = 0; i < 3; i++) m.caixa(i === 1 ? B : P, [s * (2.2 - i * 0.12), -0.15 - i * 0.36, 1.6 + i * 0.12], [0.5, 0.13, 1.3], [0, -s * 0.36, 0]);
    m.cano('#3b3438', [s * 3.05, -0.5, -0.9], 0.72, 3, { lados: 14, razao: 0.82 }); m.cano(A, [s * 3.05, -0.5, 0.45], 0.76, 0.2, { lados: 14 });
    m.cano('#17131a', [s * 3.05, -0.5, 0.66], 0.56, 0.2, { lados: 14 }); m.cano('#ff6a1f', [s * 3.05, -0.5, 0.78], 0.36, 0.04, { lados: 14, forca: 1.7 });
    m.caixa('#5d4a44', [s * 2.5, -0.5, -0.7], [0.8, 0.4, 1.6]);
  }
  // Juba de tábuas entalhadas.
  for (let f = 0; f < 3; f++) for (let i = 0; i < 13; i++) {
    const a = -0.35 + (i / 12) * (Math.PI + 0.7), R = 2.55 + f * 0.34, L = 1.5 - f * 0.12;
    m.caixa([P, M, '#7c2018'][(i + f) % 3], [Math.cos(a) * R, 0.15 + Math.sin(a) * R, -0.7 - f * 0.85], [L, 0.46, 0.5], [0, 0.45, a]);
    if (f === 0 && i % 2 === 0) m.caixa(A, [Math.cos(a) * (R + 0.78), 0.15 + Math.sin(a) * (R + 0.78), -0.7], [0.12, 0.3, 0.3], [0, 0.45, a]);
  }
  m.caixa(A, [0, 2.4, 1.2], [0.5, 0.5, 1.6], [0.35, 0, 0]); m.caixa('#ff6a1f', [0, 2.55, 1.92], [0.22, 0.22, 0.1], [0.35, 0, 0], 2.4);
  return juntar(m.pecas);
}

// Ícones próprios desenhados com traço, usados nas cápsulas e no painel de equipamento.
export function icone(x, tipo, cx, cy, r, cor) {
  x.save(); x.translate(cx, cy); x.scale(r / 50, r / 50);
  x.strokeStyle = x.fillStyle = cor; x.lineWidth = 8; x.lineCap = x.lineJoin = 'round';
  const l = (...p) => { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); };
  if (tipo === 'pulso') { l([-16, 34], [-16, -4]); l([16, 34], [16, -4]); l([-16, -24], [-16, -36]); l([16, -24], [16, -36]); }
  else if (tipo === 'leque') { for (const a of [-0.85, -0.42, 0, 0.42, 0.85]) l([Math.sin(a) * 14, 34 - Math.cos(a) * 14], [Math.sin(a) * 66, 34 - Math.cos(a) * 66]); }
  else if (tipo === 'lanca') { l([0, 40], [0, -12]); x.beginPath(); x.moveTo(0, -44); x.lineTo(14, -8); x.lineTo(-14, -8); x.fill(); l([-24, 8], [24, 8]); }
  else if (tipo === 'enxame') { for (const [a, b] of [[-22, 10], [22, 10], [0, -18], [0, 34]]) { x.beginPath(); x.moveTo(a, b - 18); x.lineTo(a + 11, b + 9); x.lineTo(a, b + 3); x.lineTo(a - 11, b + 9); x.fill(); } }
  else if (tipo === 'reparo') { l([0, -32], [0, 32]); l([-32, 0], [32, 0]); }
  else { x.beginPath(); x.moveTo(0, -38); x.lineTo(32, -24); x.quadraticCurveTo(32, 20, 0, 40); x.quadraticCurveTo(-32, 20, -32, -24); x.closePath(); x.stroke(); }
  x.restore();
}

export function criarObjetos(cena) {
  const grupo = new T.Group(); cena.add(grupo);
  const mRocha = vivo({ roughness: 0.92, metalness: 0.04 });
  const mMaquina = vivo({ roughness: 0.46, metalness: 0.42 });
  const mMadeira = vivo({ roughness: 0.55, metalness: 0.12 });
  const G = { rochas: [0, 1, 2, 3].map(rocha), colunas: [0, 1].map(coluna), portal: portal(), mutuca: mutuca(), carranca: carranca() };
  const mAsa = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.34, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending });
  const sprite = (map, cor, o = 1) => new T.SpriteMaterial({ map, color: cor, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false });
  const tQuente = brilho('rgba(255,96,32,.4)', 'rgba(255,226,170,.95)'), tNeutro = brilho('rgba(255,255,255,.28)');
  const mOrbe = sprite(tQuente, new T.Color(1.5, 1.1, 1)), mHalo = sprite(tNeutro, '#7dffe0', 0.3);

  // Cerca: feixe horizontal entre duas torres.
  const torre = new Montador();
  for (const s of [-1, 1]) {
    torre.caixa('#3b2d33', [s * 12.6, -6.2, 0], [1.1, 13.4, 1.3]); torre.caixa('#e2621b', [s * 12.6, -1.8, 0.68], [0.7, 1.2, 0.06]);
    for (let i = 0; i < 6; i++) torre.caixa(i % 2 ? '#f0e5cf' : '#241b1f', [s * 12.02, -0.9 - i * 0.5, 0.2], [0.1, 0.5, 0.9]);
    torre.caixa('#241b1f', [s * 12.3, 0, 0], [1.6, 1.5, 1.8]); torre.cano('#ff4a2a', [s * 11.4, 0, 0], 0.46, 0.3, { lados: 18, rot: [0, 0, Math.PI / 2], forca: 2.2 });
    for (const y of [-0.55, 0.55]) torre.caixa('#8f6c5c', [s * 11.8, y, 0], [1.2, 0.18, 1.2]);
  }
  const gTorre = juntar(torre.pecas);
  const gFeixe = new T.CylinderGeometry(0.34, 0.34, 22.8, 12, 1, true).rotateZ(Math.PI / 2);
  const uCerca = { uT: { value: 0 } };
  const mFeixe = new T.ShaderMaterial({
    uniforms: uCerca, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP=position; vec4 m=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
    fragmentShader: `varying vec3 vP; varying vec3 vN; varying vec3 vV; uniform float uT;
      void main(){ float f=pow(abs(dot(normalize(vN),vV)),1.5); float r=.75+.25*sin(vP.x*3.+uT*30.)*sin(vP.x*7.3-uT*41.);
      gl_FragColor=vec4((vec3(1.6,.28,.1)*f+vec3(1.8,1.5,1.)*pow(f,7.))*r,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  });

  // Véu interno do portal, só para dizer "entre aqui".
  const mVeu = new T.ShaderMaterial({
    uniforms: uCerca, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: 'varying vec2 vP; void main(){ vP=position.xy/3.3; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 vP; uniform float uT; void main(){ float r=length(vP); float o=smoothstep(.86,1.,fract(r*3.-uT*1.1)); gl_FragColor=vec4(vec3(.12,.75,.62)*(pow(r,5.)*.5+o*.16*r),1.); }',
  });

  const capsulas = {};
  for (const k in ITENS) {
    const cor = new T.Color(ITENS[k].cor), m = new Montador();
    const forte = cor.clone();
    for (let i = 0; i < 3; i++) m.add(new T.TorusGeometry(1.12, 0.035, 8, 48), forte, [0, 0, 0], [i * 1.05, i * 1.05, 0], undefined, 1.9);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.283 + 0.785; m.caixa('#f0e5cf', [Math.cos(a) * 1.12, Math.sin(a) * 1.12, 0], [0.34, 0.2, 0.34], [0, 0, a]); }
    const [c, x] = tela(192, 192);
    x.fillStyle = 'rgba(22,15,17,.86)'; x.beginPath(); x.arc(96, 96, 82, 0, 7); x.fill();
    x.strokeStyle = ITENS[k].cor; x.lineWidth = 7; x.stroke(); icone(x, k, 96, 96, 50, ITENS[k].cor);
    capsulas[k] = { geo: juntar(m.pecas), placa: new T.SpriteMaterial({ map: textura(c), transparent: true, depthWrite: false }), halo: sprite(tNeutro, cor, 0.5) };
  }

  const malha = (geo, mat) => new T.Mesh(geo, mat);
  const sp = (mat, e) => { const s = new T.Sprite(mat); s.scale.setScalar(e); return s; };
  function fabricar(o) {
    const g = new T.Group();
    if (o.tipo === 'rocha') { const m = malha(G.rochas[o.variante], mRocha); m.scale.setScalar(o.raio * 1.08); g.add(m); g.userData.gira = m; }
    else if (o.tipo === 'coluna') { const m = malha(G.colunas[o.id % 2], mRocha); m.scale.set(o.raio, 1, o.raio); m.rotation.y = o.id; g.add(m); }
    else if (o.tipo === 'portal') { const v = malha(new T.CircleGeometry(3.3, 48), mVeu); const r = malha(G.portal, mMaquina); g.add(r, v); g.userData.aro = r; }
    else if (o.tipo === 'cerca') { const f = malha(gFeixe, mFeixe), f2 = malha(gFeixe, mFeixe); f2.scale.set(1, 2.1, 2.1); g.add(malha(gTorre, mMaquina), f); }
    else if (o.tipo === 'item') { const c = capsulas[o.item], a = malha(c.geo, mMaquina); g.add(a, sp(c.halo, 4.4), sp(c.placa, 1.75)); g.userData.gira = a; }
    else if (o.tipo === 'mutuca') { const a = G.mutuca.asas.map((w) => malha(w, mAsa)); a.forEach((w) => w.position.set(0, 0.36, -0.05)); g.add(malha(G.mutuca.corpo, mMaquina), ...a); g.scale.setScalar(1.45); g.userData.asas = a; }
    else if (o.tipo === 'carranca') { const b = malha(G.carranca, mMadeira); g.add(b); g.scale.setScalar(1.22); g.userData.corpo = b; }
    else if (o.tipo === 'orbe') g.add(sp(mOrbe, 2.6), sp(mOrbe, 1.3));
    return g;
  }

  const vistos = new Map();
  const c = new T.Color(), branco = new T.Color('#fff');

  // Tiros: um miolo e um halo, ambos em lote único.
  const MAX = 140;
  const gTiro = new T.SphereGeometry(1, 10, 8);
  const miolo = new T.InstancedMesh(gTiro, new T.MeshBasicMaterial({ fog: false }), MAX);
  const halo = new T.InstancedMesh(gTiro, new T.MeshBasicMaterial({ transparent: true, opacity: 0.16, blending: T.AdditiveBlending, depthWrite: false, fog: false }), MAX);
  for (const m of [miolo, halo]) { m.frustumCulled = false; m.count = 0; for (let i = 0; i < MAX; i++) m.setColorAt(i, c.set('#fff')); cena.add(m); }
  const corTiro = {}; for (const k in ARMAS) corTiro[k] = new T.Color(ARMAS[k].cor);
  const tam = { pulso: [0.07, 1.7], leque: [0.06, 1.5], lanca: [0.14, 6.5], enxame: [0.12, 0.55] };
  const M4 = new T.Matrix4(), Q = new T.Quaternion(), D = new T.Vector3(), Z = new T.Vector3(0, 0, -1), S = new T.Vector3(), P = new T.Vector3();

  return {
    grupo,
    // Um exemplar de cada, para compilar os materiais antes de a partida começar.
    amostras() {
      const base = { id: 1, raio: 1, variante: 0, x: 0, y: 0 };
      const l = ['rocha', 'coluna', 'portal', 'cerca', 'mutuca', 'carranca', 'orbe'].map((tipo) => fabricar({ ...base, tipo }));
      for (const item in ITENS) l.push(fabricar({ ...base, tipo: 'item', item }));
      return l;
    },
    modelo: (o) => fabricar({ id: 1, raio: 1, variante: 0, ...o }),
    limpar() { for (const g of vistos.values()) grupo.remove(g); vistos.clear(); },
    atualizar(partida, t, limite = Infinity) {
      uCerca.uT.value = t % 100;
      const vivos = new Set();
      for (const o of partida.objetos) {
        vivos.add(o.id);
        let g = vistos.get(o.id);
        if (!g) { g = fabricar(o); vistos.set(o.id, g); grupo.add(g); }
        g.position.set(o.x, o.y, o.z); g.visible = -o.z < limite;
        const u = g.userData, dor = o.ferido !== undefined && partida.t - o.ferido < 0.07;
        if (o.tipo === 'rocha') { u.gira.rotation.set(o.giro + t * 0.5, o.giro * 2 + t * 0.35, 0); g.scale.setScalar(dor ? 1.12 : 1); }
        else if (o.tipo === 'item') { u.gira.rotation.set(t * 1.1, t * 1.7, 0); g.position.y += Math.sin(t * 3) * 0.12; }
        else if (o.tipo === 'portal') u.aro.rotation.z = t * 0.25;
        else if (o.tipo === 'mutuca') {
          u.asas[0].rotation.z = Math.sin(t * 95) * 0.6; u.asas[1].rotation.z = -Math.sin(t * 95) * 0.6;
          g.rotation.set(0.12, (partida.nave.x - o.x) * 0.02, -(o.vx || 0) * 0.05); g.scale.setScalar(dor ? 1.7 : 1.45);
        } else if (o.tipo === 'carranca') {
          g.rotation.set(Math.sin(t * 1.3) * 0.06, (partida.nave.x - o.x) * 0.025, -(o.vx || 0) * 0.03);
          u.corpo.position.set(dor ? (Math.random() - 0.5) * 0.25 : 0, dor ? (Math.random() - 0.5) * 0.25 : 0, 0);
        } else if (o.tipo === 'orbe') g.scale.setScalar(1 + Math.sin(t * 30 + o.id) * 0.13);
      }
      for (const [id, g] of vistos) if (!vivos.has(id)) { grupo.remove(g); vistos.delete(id); }
      let n = 0;
      for (const s of partida.tiros) {
        if (n >= MAX) break;
        const [r, l] = tam[s.tipo];
        Q.setFromUnitVectors(Z, D.set(s.vx, s.vy, s.vz).normalize());
        P.set(s.x, s.y, Math.min(s.z, -3 - l));
        miolo.setMatrixAt(n, M4.compose(P, Q, S.set(r, r, l)));
        halo.setMatrixAt(n, M4.compose(P, Q, S.set(r * 2.6, r * 2.6, l * 1.2)));
        miolo.setColorAt(n, c.copy(corTiro[s.tipo]).lerp(branco, 0.2).multiplyScalar(1.7));
        halo.setColorAt(n, c.copy(corTiro[s.tipo]).multiplyScalar(1.6));
        n++;
      }
      for (const m of [miolo, halo]) { m.count = n; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
    },
  };
}

// Faíscas, brasas, destroços, clarões e textos de pontos.
export function criarEfeitos(cena) {
  const N = 900, pos = new Float32Array(N * 3), cor = new Float32Array(N * 3), tamanho = new Float32Array(N), vel = new Float32Array(N * 3), vida = new Float32Array(N), total = new Float32Array(N).fill(1), base = new Float32Array(N);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('cor', new T.BufferAttribute(cor, 3)); g.setAttribute('tam', new T.BufferAttribute(tamanho, 1));
  const u = { uAlt: { value: 400 } };
  const pts = new T.Points(g, new T.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'attribute vec3 cor; attribute float tam; varying vec3 vC; uniform float uAlt; void main(){ vC=cor; vec4 m=modelViewMatrix*vec4(position,1.); gl_PointSize=min(140.,tam*length(modelViewMatrix[0].xyz)*projectionMatrix[1][1]*uAlt/max(.05,-m.z)); gl_Position=projectionMatrix*m; }',
    fragmentShader: 'varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,0.,d); gl_FragColor=vec4(vC*(a*a+pow(a,8.)*2.),1.); }',
  }));
  pts.frustumCulled = false; pts.renderOrder = 7; cena.add(pts);
  let cursor = 0;
  const c = new T.Color();
  const emitir = (x, y, z, vx, vy, vz, dur, t, k) => {
    const i = cursor; cursor = (cursor + 1) % N;
    pos.set([x, y, z], i * 3); vel.set([vx, vy, vz], i * 3); c.set(k); cor.set([c.r, c.g, c.b], i * 3);
    vida[i] = total[i] = dur; base[i] = t;
  };
  const estouro = (x, y, z, n, f, t, cores, dur = 0.8) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), v = f * (0.25 + Math.random() * 0.75);
      emitir(x, y, z, Math.cos(a) * Math.sin(b) * v, Math.sin(a) * Math.sin(b) * v, Math.cos(b) * v, dur * (0.4 + Math.random() * 0.6), t * (0.4 + Math.random()), cores[i % cores.length]);
    }
  };
  // Destroços
  const ND = 90, gd = new T.TetrahedronGeometry(1, 0), destros = new T.InstancedMesh(gd, new T.MeshStandardMaterial({ roughness: 0.8, flatShading: true }), ND);
  const D = Array.from({ length: ND }, () => ({ v: 0, p: new T.Vector3(), q: new T.Vector3(), g: new T.Vector3(), e: 0 }));
  destros.frustumCulled = false; destros.count = ND; for (let i = 0; i < ND; i++) destros.setColorAt(i, c.set('#fff')); cena.add(destros);
  let cd = 0;
  const quebrar = (x, y, z, n, f, e, cores) => {
    for (let i = 0; i < n; i++) {
      const d = D[cd]; d.v = 1.5; d.p.set(x, y, z); d.q.randomDirection().multiplyScalar(f * (0.3 + Math.random())); d.q.z += 30; d.g.set(Math.random() * 9, Math.random() * 9, 0); d.e = e * (0.3 + Math.random() * 0.9);
      destros.setColorAt(cd, c.set(cores[i % cores.length])); cd = (cd + 1) % ND;
    }
    destros.instanceColor.needsUpdate = true;
  };
  // Clarões e anéis
  const tFlash = brilho('rgba(255,120,50,.42)', 'rgba(255,236,190,.95)');
  const flashes = Array.from({ length: 10 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: tFlash, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); s.visible = false; s.renderOrder = 8; cena.add(s); return { s, v: 0, d: 1, e: 1 }; });
  const gAnel = new T.RingGeometry(0.86, 1, 48);
  const aneis = Array.from({ length: 6 }, () => { const s = new T.Mesh(gAnel, new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); s.visible = false; cena.add(s); return { s, v: 0, d: 1, e: 1 }; });
  let cf = 0, ca = 0;
  const flash = (x, y, z, e, d = 0.3, k = '#ffffff') => { const f = flashes[cf]; cf = (cf + 1) % flashes.length; f.s.position.set(x, y, z); f.s.material.color.set(k); f.v = f.d = d; f.e = e; f.s.visible = true; };
  const anel = (x, y, z, e, d = 0.6, k = '#ffb070') => { const f = aneis[ca]; ca = (ca + 1) % aneis.length; f.s.position.set(x, y, z); f.s.material.color.set(k); f.v = f.d = d; f.e = e; f.s.visible = true; };
  // Textos
  const textos = Array.from({ length: 8 }, () => { const [cv, x] = tela(320, 96), tx = textura(cv), s = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); s.visible = false; s.renderOrder = 20; cena.add(s); return { s, x, tx, v: 0 }; });
  let ct = 0;
  const texto = (x, y, z, t, k = '#ffe1a8', e = 1) => {
    z = Math.min(z, -14);
    const f = textos[ct]; ct = (ct + 1) % textos.length;
    f.x.clearRect(0, 0, 320, 96); f.x.font = '700 62px "Avenir Next Condensed","Arial Narrow",sans-serif'; f.x.textAlign = 'center'; f.x.textBaseline = 'middle';
    f.x.lineWidth = 12; f.x.strokeStyle = 'rgba(20,10,12,.85)'; f.x.strokeText(t, 160, 50); f.x.fillStyle = k; f.x.fillText(t, 160, 50);
    f.tx.needsUpdate = true; f.v = 0.95; f.e = e * (1.6 + Math.max(0, -z) * 0.055); f.s.position.set(x, y, z); f.s.visible = true;
  };
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3();
  return {
    emitir, estouro, quebrar, flash, anel, texto, u,
    limpar() { vida.fill(0); for (const d of D) d.v = 0; for (const f of [...flashes, ...aneis, ...textos]) { f.v = 0; f.s.visible = false; } },
    atualizar(dt, vel0) {
      for (let i = 0; i < N; i++) {
        if (vida[i] <= 0) { tamanho[i] = 0; continue; }
        vida[i] -= dt; const j = i * 3, k = Math.max(0, vida[i] / total[i]), a = Math.exp(-dt * 1.8);
        pos[j] += vel[j] * dt; pos[j + 1] += vel[j + 1] * dt; pos[j + 2] += vel[j + 2] * dt;
        vel[j] *= a; vel[j + 1] *= a; vel[j + 2] += (vel0 * 0.5 - vel[j + 2]) * (1 - a) * 0.6;
        tamanho[i] = base[i] * k;
      }
      for (const k of ['position', 'cor', 'tam']) g.attributes[k].needsUpdate = true;
      D.forEach((d, i) => { d.v -= dt; if (d.v > 0) { d.p.addScaledVector(d.q, dt); d.q.y -= 9 * dt; } const e = d.v > 0 ? d.e * Math.min(1, d.v * 2) : 0; destros.setMatrixAt(i, M.compose(d.p, Q.setFromEuler(E.set(d.g.x * d.v, d.g.y * d.v, 0)), S.setScalar(e))); });
      destros.instanceMatrix.needsUpdate = true;
      for (const f of flashes) if (f.v > 0) { f.v -= dt; const k = Math.max(0, f.v / f.d); f.s.scale.setScalar(f.e * (1.25 - k * 0.35)); f.s.material.opacity = k * k; f.s.visible = f.v > 0; }
      for (const f of aneis) if (f.v > 0) { f.v -= dt; const k = Math.max(0, f.v / f.d); f.s.scale.setScalar(f.e * (1 - k * k)); f.s.material.opacity = k * 0.8; f.s.visible = f.v > 0; }
      for (const f of textos) if (f.v > 0) { f.v -= dt; f.s.position.y += dt * 2.4; f.s.scale.set(f.e * 1.6, f.e * 0.48, 1); f.s.material.opacity = Math.min(1, f.v * 3); f.s.visible = f.v > 0; }
    },
  };
}
