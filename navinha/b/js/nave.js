// CRC-07 "Carcará": caça de travessia inspirado na ave de rapina brasileira.
// Capuz escuro, face laranja, pescoço creme e pontas de asa brancas abertas como penas.
import * as T from 'three';
import { casco, asa, espelhar, juntar, Montador, blindagem, tela, textura } from './formas.js';

export const CORES = { creme: '#e9dcc3', laranja: '#e2621b', capuz: '#231c1f', marrom: '#4a3029', metal: '#6f7078', grafite: '#2b2c32', motor: new T.Color(0.35, 1.9, 1.75) };

export function pinturaCasco(c, w, h) {
  const faixa = (v0, v1, cor) => { c.fillStyle = cor; c.fillRect(0, h * (1 - v1), w, h * (v1 - v0)); };
  faixa(0, 1, CORES.creme);
  faixa(0, 0.1, '#3a3436');
  faixa(0.1, 0.27, CORES.laranja);
  faixa(0.27, 0.285, '#fff4dd');
  faixa(0.66, 0.76, CORES.marrom); faixa(0.9, 0.93, CORES.laranja); faixa(0.93, 1, '#3a3234');
  // Barrado do peito, como na plumagem.
  c.fillStyle = CORES.marrom;
  for (let i = 0; i < 6; i++) c.fillRect(0, h * (1 - 0.655 + i * 0.026), w, h * (0.015 - i * 0.0021));
  // Capuz no dorso (u = 0.5).
  c.fillStyle = CORES.capuz;
  c.beginPath();
  c.moveTo(w * 0.47, h * (1 - 0.16)); c.lineTo(w * 0.53, h * (1 - 0.16));
  c.lineTo(w * 0.63, h * (1 - 0.34)); c.lineTo(w * 0.61, h * (1 - 1)); c.lineTo(w * 0.39, h * (1 - 1)); c.lineTo(w * 0.37, h * (1 - 0.34));
  c.fill();
  c.strokeStyle = CORES.laranja; c.lineWidth = w * 0.006; c.stroke();
  // Ventre escuro.
  c.fillStyle = '#39302f'; c.fillRect(0, 0, w * 0.07, h * 0.8); c.fillRect(w * 0.93, 0, w * 0.07, h * 0.8);
  c.font = `700 ${h * 0.034}px "Avenir Next Condensed","Arial Narrow",sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const [u, g] of [[0.27, -Math.PI / 2], [0.73, Math.PI / 2]]) {
    c.save(); c.translate(w * u, h * (1 - 0.45)); c.rotate(g);
    c.fillStyle = '#2a2022'; c.fillText('CRC-07', 0, -h * 0.012);
    c.font = `600 ${h * 0.014}px "Arial Narrow",sans-serif`; c.fillText('TRAVESSIA · ESQUADRA CAATINGA', 0, h * 0.016);
    c.font = `700 ${h * 0.034}px "Avenir Next Condensed","Arial Narrow",sans-serif`;
    c.restore();
  }
}

function pinturaAsa(c, w, h) {
  // x = corda (0 no bordo de ataque), y = envergadura (base da tela é a raiz).
  const g = c.createLinearGradient(0, h, 0, 0);
  g.addColorStop(0, '#563a30'); g.addColorStop(0.5, '#3f2b28'); g.addColorStop(0.72, '#2e2223');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = '#f1e7d4'; c.fillRect(0, 0, w, h * 0.24);
  c.fillStyle = CORES.laranja; c.fillRect(0, h * 0.24, w, h * 0.026);
  c.fillStyle = '#e9dcc3'; c.fillRect(0, h * 0.3, w, h * 0.01); c.fillRect(w * 0.055, h * 0.79, w * 0.685, h * 0.09); c.fillStyle = CORES.laranja; c.fillRect(w * 0.055, h * 0.775, w * 0.685, h * 0.012);
  c.fillStyle = '#1d1718'; c.fillRect(0, 0, w * 0.055, h); c.fillRect(w * 0.74, h * 0.34, w * 0.014, h * 0.6);
  c.fillStyle = 'rgba(233,220,195,.8)';
  for (let i = 0; i < 5; i++) c.fillRect(w * 0.79, h * (0.42 + i * 0.1), w * 0.2, h * 0.006);
  c.save(); c.translate(w * 0.42, h * 0.62); c.rotate(-Math.PI / 2);
  c.strokeStyle = 'rgba(233,220,195,.92)'; c.lineWidth = w * 0.012; c.beginPath(); c.arc(0, 0, w * 0.13, 0, 7); c.stroke();
  c.fillStyle = CORES.laranja; c.beginPath(); c.moveTo(-w * 0.07, w * 0.06); c.quadraticCurveTo(0, -w * 0.12, w * 0.095, -w * 0.02); c.quadraticCurveTo(w * 0.03, 0, w * 0.02, w * 0.07); c.fill();
  c.restore();
  c.fillStyle = '#d9a21c'; c.font = `700 ${w * 0.034}px "Arial Narrow",sans-serif`;
  c.fillText('NÃO PISE', w * 0.5, h * 0.88);
}

const chama = {
  vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; uniform float uT; uniform float uF;
    void main(){ vUv=uv; vec3 p=position; float k=1.-uv.y; p.xz*=1.+.08*sin(uT*47.+k*21.)*k; p.y*=uF;
    vec4 m=modelViewMatrix*vec4(p,1.); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`,
  fragmentShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; uniform float uT; uniform vec3 uCor;
    void main(){ float k=1.-vUv.y; float f=pow(abs(dot(vN,vV)),1.6);
    float o=.62+.38*sin(k*34.-uT*60.); float a=f*pow(1.-k,1.5)*(.72+.28*o)*1.35;
    vec3 c=mix(uCor,vec3(1.9,2.,1.9),pow(f,4.)*(1.-k)); gl_FragColor=vec4(c*a*1.15,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`,
};

export function criarNave() {
  const raiz = new T.Group();
  const corpo = new T.Group();
  raiz.add(corpo);

  const pele = blindagem({ w: 2048, h: 2048, semente: 7, divisoes: 8, pintar: pinturaCasco });
  const peleAsa = blindagem({ w: 1024, h: 2048, semente: 23, divisoes: 7, pintar: pinturaAsa });
  const matCasco = new T.MeshPhysicalMaterial({ map: pele.map, bumpMap: pele.bumpMap, bumpScale: 2.2, roughnessMap: pele.roughnessMap, roughness: 1, metalness: 0.28, clearcoat: 0.55, clearcoatRoughness: 0.32, envMapIntensity: 1.1 });
  const matAsa = new T.MeshPhysicalMaterial({ map: peleAsa.map, bumpMap: peleAsa.bumpMap, bumpScale: 2, roughnessMap: peleAsa.roughnessMap, roughness: 1, metalness: 0.3, clearcoat: 0.45, clearcoatRoughness: 0.35 });
  const matPeca = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.72 });
  const matTinta = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.2, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  const matLuz = new T.MeshBasicMaterial({ vertexColors: true });

  // Fuselagem com bico arqueado.
  const fus = casco([
    { z: -4.7, w: 0.03, c: 0.03, b: 0.05, y: -0.4 },
    { z: -4.45, w: 0.13, c: 0.11, b: 0.1, y: -0.32 },
    { z: -3.8, w: 0.3, c: 0.22, b: 0.19, y: -0.19, e: 2.3 },
    { z: -2.9, w: 0.48, c: 0.33, b: 0.27, y: -0.08, e: 2.5 },
    { z: -1.7, w: 0.66, c: 0.44, b: 0.34, y: 0, e: 2.7 },
    { z: -0.3, w: 0.78, c: 0.52, b: 0.4, y: 0.02, e: 2.9 },
    { z: 1.2, w: 0.74, c: 0.56, b: 0.4, y: 0.04, e: 2.8 },
    { z: 2.5, w: 0.54, c: 0.44, b: 0.32, y: 0.08, e: 2.5 },
    { z: 3.5, w: 0.3, c: 0.26, b: 0.2, y: 0.12 },
  ], { n: 56, passos: 7 });
  const mFus = new T.Mesh(fus, matCasco);

  // Naceles laterais que fundem no corpo.
  const nac = casco([
    { z: -1.75, w: 0.3, c: 0.3, b: 0.28, x: 1.02, e: 3.4 },
    { z: -1.2, w: 0.37, c: 0.36, b: 0.33, x: 1.03, e: 3.3 },
    { z: 0.4, w: 0.44, c: 0.42, b: 0.37, x: 1.04, e: 2.8 },
    { z: 2.1, w: 0.42, c: 0.4, b: 0.36, x: 1.04, y: 0.02, e: 2.3 },
    { z: 3.15, w: 0.34, c: 0.34, b: 0.33, x: 1.04, y: 0.03, e: 2 },
  ], { n: 36, passos: 6, tampas: false });
  const nacelas = new T.Mesh(juntar([{ geo: nac }, { geo: espelhar(nac) }]), matCasco);

  // Asa em gaivota: sobe perto do corpo, quebra e desce levemente enflechada para trás.
  const painel = asa([
    { x: 0.95, y: 0.02, z: -0.75, c: 2.9, e: 0.12 },
    { x: 1.5, y: 0.2, z: -0.5, c: 2.45, e: 0.105 },
    { x: 2.15, y: 0.38, z: -0.12, c: 1.95, e: 0.095 },
    { x: 2.75, y: 0.4, z: 0.22, c: 1.62, e: 0.085 },
    { x: 3.35, y: 0.28, z: 0.62, c: 1.3, e: 0.08 },
    { x: 3.75, y: 0.16, z: 0.92, c: 1.08, e: 0.07 },
  ], { v0: 0, v1: 0.82 });
  const penas = [];
  for (let i = 0; i < 4; i++) {
    const z = 0.93 + i * 0.27, abre = -0.16 + i * 0.2, sobe = 0.34 - i * 0.14, L = 1.25 - i * 0.13;
    penas.push({ geo: asa([
      { x: 3.68, y: 0.165, z, c: 0.36, e: 0.14 },
      { x: 3.68 + L * 0.5, y: 0.16 + sobe * 0.35, z: z + abre * 0.35 + 0.1, c: 0.27, e: 0.11 },
      { x: 3.68 + L, y: 0.16 + sobe, z: z + abre + 0.3, c: 0.12, e: 0.1 },
    ], { n: 14, v0: 0.82, v1: 1 }) });
  }
  const leme = asa([
    { x: 0, y: 0, z: 0, c: 1.35, e: 0.1 }, { x: 0.55, y: 0, z: 0.45, c: 0.98, e: 0.09 }, { x: 1.2, y: 0, z: 1.02, c: 0.5, e: 0.08 },
  ], { v0: 0.3, v1: 0.95 });
  const mLeme = new T.Matrix4().compose(new T.Vector3(1.02, 0.3, 1.75), new T.Quaternion().setFromEuler(new T.Euler(0, 0, 1.06)), new T.Vector3(1, 1, 1));
  const cauda = asa([{ x: 0.1, y: 0.14, z: 2.7, c: 1.45, e: 0.09 }, { x: 0.45, y: 0.14, z: 3.05, c: 1.25, e: 0.07 }, { x: 0.72, y: 0.12, z: 3.5, c: 0.82, e: 0.06 }], { v0: 0.55, v1: 1 });
  const quilha = asa([{ x: 0, y: 0, z: 0, c: 1.1, e: 0.1 }, { x: 0.5, y: 0, z: 0.5, c: 0.5, e: 0.08 }], { v0: 0.1, v1: 0.5 });
  const mQuilha = new T.Matrix4().compose(new T.Vector3(1.04, -0.3, 1.7), new T.Quaternion().setFromEuler(new T.Euler(0, 0, -1.25)), new T.Vector3(1, 1, 1));
  const lado = juntar([{ geo: painel }, ...penas, { geo: leme, matriz: mLeme }, { geo: cauda }, { geo: quilha, matriz: mQuilha }]);
  const asas = new T.Mesh(juntar([{ geo: lado }, { geo: espelhar(lado) }]), matAsa);

  // Peças mecânicas, canhões, bocais, tubulação e sensores.
  const P = new Montador(), K = new Montador(), L = new Montador();
  const { metal, grafite, laranja, creme } = CORES;
  for (const s of [-1, 1]) {
    // Entradas de ar com lábio, divisor e pás.
    P.add(new T.TorusGeometry(0.3, 0.035, 10, 40), metal, [s * 1.02, 0.005, -1.76], [0, 0, 0], [1, 0.98, 1]);
    P.cano('#121317', [s * 1.02, 0.005, -1.64], 0.29, 0.16, { lados: 32 });
    P.cano('#53545c', [s * 1.02, 0.005, -1.75], 0.075, 0.16, { razao: 0.15, rot: [-Math.PI / 2, 0, 0] });
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; P.caixa('#44454d', [s * 1.02 + Math.cos(a) * 0.17, 0.005 + Math.sin(a) * 0.17, -1.73], [0.2, 0.012, 0.05], [0.5, 0, a]); }
    // Bocal com pétalas e anéis.
    P.cano('#3a3a41', [s * 1.04, 0.03, 3.2], 0.345, 0.14, { lados: 36 });
    P.add(new T.TorusGeometry(0.335, 0.026, 10, 40), '#8c7a6a', [s * 1.04, 0.03, 3.27]);
    for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; P.caixa(i % 2 ? '#4b4541' : '#5d544d', [s * 1.04 + Math.cos(a) * 0.3, 0.03 + Math.sin(a) * 0.3, 3.48], [0.035, 0.108, 0.46], [0, 0, a].map((v, k) => (k === 2 ? v : v)), 1); }
    P.add(new T.TorusGeometry(0.262, 0.02, 8, 36), '#2b2624', [s * 1.04, 0.03, 3.69]);
    P.cano('#0c0d10', [s * 1.04, 0.03, 3.28], 0.25, 0.05, { lados: 30 });
    L.add(new T.CircleGeometry(0.215, 30), CORES.motor, [s * 1.04, 0.03, 3.32], undefined, undefined, 0.62);
    L.add(new T.RingGeometry(0.225, 0.248, 36), '#ffb277', [s * 1.04, 0.03, 3.34], undefined, undefined, 1.2);
    // Canhões principais sob a asa.
    P.caixa(grafite, [s * 1.75, 0.02, 0.2], [0.17, 0.2, 1.15]);
    P.cano(grafite, [s * 1.75, -0.14, 0.1], 0.125, 1.6, { lados: 20 });
    P.cano(metal, [s * 1.75, -0.14, -1.15], 0.058, 1.1, { lados: 16 });
    for (let i = 0; i < 5; i++) P.add(new T.TorusGeometry(0.075, 0.014, 8, 20), i % 2 ? '#a07a4a' : metal, [s * 1.75, -0.14, -0.78 - i * 0.14]);
    P.cano('#8d8e97', [s * 1.75, -0.14, -1.72], 0.078, 0.16, { lados: 16 });
    P.cano('#08090b', [s * 1.75, -0.14, -1.81], 0.045, 0.02, { lados: 14 });
    L.caixa('#ffb04d', [s * 1.84, -0.1, 0.1], [0.012, 0.03, 0.5], undefined, 1.3);
    // Articulação e atuadores na quebra da asa.
    P.cano(metal, [s * 2.5, 0.43, 0.95], 0.05, 1.2, { lados: 12 });
    for (const z of [0.45, 0.9, 1.35]) P.cano('#93837a', [s * 2.5, 0.43, z], 0.066, 0.1, { lados: 14 });
    P.tubo('#8a5a36', [[s * 0.6, 0.44, 1.1], [s * 0.82, 0.48, 1.5], [s * 0.9, 0.44, 2.2], [s * 0.8, 0.36, 2.8]], 0.022);
    P.tubo('#55565e', [[s * 0.55, 0.49, 1.1], [s * 0.74, 0.52, 1.6], [s * 0.8, 0.47, 2.3]], 0.018);
    // Grelhas de calor sobre a nacele.
    for (let i = 0; i < 7; i++) P.caixa('#1d1c20', [s * 1.04, 0.425 - Math.abs(i - 3) * 0.002, 0.2 + i * 0.13], [0.42, 0.024, 0.055], [0.35, 0, 0]);
    K.caixa(laranja, [s * 1.04, 0.432, 1.3], [0.4, 0.016, 0.05]);
    // Propulsores de atitude.
    for (const z of [-3.2, 2.5]) for (const y of [0.05, -0.05]) P.cano('#19191d', [s * (z < 0 ? 0.43 : 0.53), y - (z < 0 ? 0.1 : -0.1), z], 0.028, 0.06, { lados: 10, rot: [0, 0, Math.PI / 2] });
    // Luzes de navegação e formação.
    const nav = s < 0 ? '#ff2a1c' : '#35ff86';
    L.caixa(nav, [s * 3.76, 0.17, 1.0], [0.05, 0.035, 0.12], undefined, 2.2);
    L.caixa('#ffe2b0', [s * 0.79, 0.12, 0.2], [0.012, 0.035, 0.8], undefined, 0.9);
    L.caixa('#58d6b8', [s * 1.49, 0.02, 1.2], [0.012, 0.03, 0.6], [0, 0, 0], 1.1);
    // Antenas e sonda.
    P.cano(metal, [s * 0.36, -0.2, -4.1], 0.012, 0.7, { lados: 8 });
    P.caixa('#1d1c20', [s * 0.66, 0.3, 0.8], [0.1, 0.07, 0.7], [0, 0, s * 0.5]);
  }
  // Dorso: espinha, tomadas, trilhos e antena.
  P.caixa(grafite, [0, 0.62, 1.25], [0.3, 0.1, 1.5]);
  for (let i = 0; i < 8; i++) P.caixa(i % 2 ? metal : '#3a3a41', [0, 0.69, 0.68 + i * 0.17], [0.2, 0.05, 0.1]);
  for (let i = 0; i < 5; i++) P.caixa('#121317', [0, 0.645, 0.62 + i * 0.3], [0.34, 0.03, 0.06]);
  P.cano(metal, [0, 0.83, 2.05], 0.011, 0.5, { rot: [0.5, 0, 0], lados: 6 });
  P.add(new T.SphereGeometry(0.05, 12, 8), '#c9c1b4', [0, 0.72, 0.5]);
  L.caixa('#ff5b2e', [0, 0.74, 1.95], [0.05, 0.04, 0.05], undefined, 2.4);
  // Sensor do bico, "olho" e cílios de resfriamento.
  P.cano('#8d8e97', [0, -0.44, -4.86], 0.014, 0.5, { lados: 8 });
  for (const s of [-1, 1]) {
    P.add(new T.SphereGeometry(0.095, 18, 12), '#0b0c0f', [s * 0.4, 0.02, -3.05], undefined, [0.55, 0.8, 1.5]);
    L.add(new T.SphereGeometry(0.04, 12, 8), '#ffc46b', [s * 0.435, 0.02, -3.13], undefined, [0.5, 0.8, 1.6], 1.8);
    for (let i = 0; i < 4; i++) P.caixa('#191717', [s * (0.55 + i * 0.022), -0.12, -2.45 + i * 0.11], [0.03, 0.15, 0.035], [0, 0, s * 0.12]);
  }
  P.caixa('#26252a', [0, -0.42, 0.2], [0.55, 0.1, 2.2]);
  for (let i = 0; i < 6; i++) P.caixa('#4b4c54', [i % 2 ? 0.16 : -0.16, -0.48, -0.6 + i * 0.32], [0.14, 0.04, 0.2]);

  // Carlinga: bolha com armação, assento e piloto.
  const vidroGeo = casco([
    { z: -2.55, w: 0.06, c: 0.04, b: 0.02, y: 0.3 }, { z: -2.2, w: 0.27, c: 0.2, b: 0.1, y: 0.32 }, { z: -1.6, w: 0.4, c: 0.4, b: 0.1, y: 0.36 },
    { z: -0.9, w: 0.42, c: 0.47, b: 0.1, y: 0.4 }, { z: -0.2, w: 0.36, c: 0.36, b: 0.1, y: 0.44 }, { z: 0.45, w: 0.2, c: 0.16, b: 0.06, y: 0.5 },
  ], { n: 36, passos: 6 });
  const vidro = new T.Mesh(vidroGeo, new T.MeshPhysicalMaterial({ color: '#3a2a20', roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.46, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.2, depthWrite: false }));
  vidro.renderOrder = 2;
  for (const [z, w, h, y] of [[-1.72, 0.385, 0.375, 0.355], [-0.75, 0.415, 0.455, 0.41], [0.02, 0.325, 0.3, 0.455]]) {
    const pts = []; for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI; pts.push([Math.cos(a) * (w + 0.012), y + Math.sin(a) ** 0.95 * (h + 0.014), z]); }
    P.tubo('#2a2326', pts, 0.023, { seg: 30 });
  }
  P.tubo('#2a2326', [[0, 0.53, -2.2], [0, 0.77, -1.6], [0, 0.885, -0.9], [0, 0.81, -0.2], [0, 0.67, 0.45]], 0.018);
  P.caixa('#1b1a1e', [0, 0.36, -0.35], [0.4, 0.5, 0.16], [-0.25, 0, 0]);
  P.caixa('#1b1a1e', [0, 0.42, -1.95], [0.42, 0.14, 0.3]);
  L.caixa('#58d6b8', [0, 0.5, -1.81], [0.3, 0.035, 0.012], [-0.4, 0, 0], 1.3);
  K.add(new T.SphereGeometry(0.15, 24, 18), creme, [0, 0.62, -0.72]);
  K.add(new T.SphereGeometry(0.135, 20, 14), '#1a1210', [0, 0.61, -0.765], undefined, [1, 0.72, 1]);
  K.caixa(laranja, [0, 0.755, -0.7], [0.04, 0.03, 0.2]);
  K.add(new T.SphereGeometry(0.2, 18, 12), '#5a4636', [0, 0.36, -0.68], undefined, [1.05, 0.85, 0.75]);

  const mPecas = P.malha(matPeca), mTinta = K.malha(matTinta), mLuz = L.malha(matLuz);
  mLuz.castShadow = false;
  for (const m of [mFus, nacelas, asas]) m.castShadow = m.receiveShadow = true;
  corpo.add(mFus, nacelas, asas, mPecas, mTinta, mLuz, vidro);

  // Módulos de arma: o equipamento ativo aparece de fato na nave.
  const modulos = {};
  {
    const m = new Montador(), z = new Montador();
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      m.cano('#33565a', [s * (0.42 + i * 0.13), -0.42 - (i === 1 ? 0.04 : 0), -1.05], 0.045, 1.2, { rot: [Math.PI / 2, 0, -s * (i - 1) * 0.09], lados: 14 });
      z.cano('#58d6b8', [s * (0.42 + i * 0.13) + s * (i - 1) * 0.054, -0.42 - (i === 1 ? 0.04 : 0), -1.67], 0.036, 0.04, { lados: 14, forca: 2 });
    }
    m.caixa(grafite, [0, -0.47, -0.45], [1.3, 0.16, 0.6]);
    modulos.leque = [m, z];
  }
  {
    const m = new Montador(), z = new Montador();
    m.cano(grafite, [0, -0.56, -0.5], 0.16, 1.6, { lados: 8 }).cano(metal, [0, -0.56, -2.1], 0.06, 2.2);
    for (let i = 0; i < 7; i++) { m.add(new T.TorusGeometry(0.11, 0.024, 8, 22), '#5c4a7a', [0, -0.56, -1.4 - i * 0.2]); z.add(new T.TorusGeometry(0.085, 0.01, 6, 22), '#c79bff', [0, -0.56, -1.5 - i * 0.2], undefined, undefined, 2); }
    m.caixa('#3a3a41', [0, -0.5, 0.2], [0.36, 0.18, 0.7]);
    modulos.lanca = [m, z];
  }
  {
    const m = new Montador(), z = new Montador();
    for (const s of [-1, 1]) {
      m.caixa('#5d4337', [s * 2.35, 0.03, 0.75], [0.5, 0.34, 1.15]); m.caixa(grafite, [s * 2.35, 0.27, 0.8], [0.12, 0.22, 0.7]);
      for (let i = 0; i < 6; i++) {
        const x = s * 2.35 + ((i % 3) - 1) * 0.15, y = 0.11 - Math.floor(i / 3) * 0.16;
        m.cano('#15120f', [x, y, 0.17], 0.062, 0.03, { lados: 14 }); z.cano('#ff8a5c', [x, y, 0.158], 0.034, 0.03, { lados: 10, razao: 0.2, rot: [-Math.PI / 2, 0, 0], forca: 1.4 });
      }
    }
    modulos.enxame = [m, z];
  }
  for (const k in modulos) {
    const g = new T.Group(); g.add(modulos[k][0].malha(matPeca), modulos[k][1].malha(matLuz)); g.visible = false; corpo.add(g); modulos[k] = g;
  }

  // Chamas, brilho e trilhas das pontas.
  const matChama = new T.ShaderMaterial({ ...chama, uniforms: { uT: { value: 0 }, uF: { value: 1 }, uCor: { value: new T.Color(0.12, 0.85, 0.8) } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
  const gChama = new T.CylinderGeometry(0.05, 0.24, 2.6, 24, 12, true); gChama.translate(0, 1.3, 0); gChama.scale(1, -1, 1);
  const gFina = gChama.clone().scale(0.5, 0.72, 0.5);
  const chamas = new T.Mesh(juntar([-1, 1].flatMap((s) => [gChama, gFina].map((geo) => ({ geo, matriz: new T.Matrix4().makeTranslation(s * 1.04, 0, 0) })))), matChama);
  // A geometria aponta para -y; gira para sair em +z.
  chamas.rotation.x = -Math.PI / 2; chamas.position.set(0, 0.03, 3.4); chamas.renderOrder = 4;
  corpo.add(chamas);

  const [cb, b] = tela(128, 128);
  const gr = b.createRadialGradient(64, 64, 2, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(190,255,245,.55)'); gr.addColorStop(1, 'rgba(40,160,150,0)');
  b.fillStyle = gr; b.fillRect(0, 0, 128, 128);
  const brilhoTex = textura(cb);
  const brilhos = [-1, 1].map((s) => { const sp = new T.Sprite(new T.SpriteMaterial({ map: brilhoTex, color: '#8ffff0', blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.6 })); sp.position.set(s * 1.04, 0.03, 3.75); sp.scale.setScalar(1.25); sp.renderOrder = 5; corpo.add(sp); return sp; });

  const bolha = new T.Mesh(new T.SphereGeometry(1, 40, 24), new T.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uA: { value: 0 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vP=position; vec4 m=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
    fragmentShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP; uniform float uT; uniform float uA;
      void main(){ float f=pow(1.-abs(dot(vN,vV)),2.6); vec2 h=vec2(atan(vP.x,vP.z)*5.,vP.y*7.); float g=smoothstep(.9,1.,max(sin(h.x*3.+sin(h.y*3.)),sin(h.y*3.+uT*2.)));
      gl_FragColor=vec4(vec3(.25,.6,1.4)*(f*.62+g*.1)*uA,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  }));
  bolha.scale.set(5.1, 1.9, 5.2); bolha.visible = false; bolha.renderOrder = 6; corpo.add(bolha);

  return {
    raiz, corpo, modulos, externas: [mFus, nacelas, mPecas, mTinta, mLuz, vidro, chamas, ...brilhos],
    atualizar(dt, t, { arma, escudo, forca, pisca }) {
      for (const k in modulos) modulos[k].visible = k === arma;
      matChama.uniforms.uT.value = t % 100; matChama.uniforms.uF.value = forca * (0.94 + Math.sin(t * 39) * 0.06);
      for (const s of brilhos) s.material.opacity = 0.14 + 0.16 * forca + Math.sin(t * 43) * 0.05;
      bolha.material.uniforms.uT.value = t % 100;
      const alvo = escudo > 0 ? 0.24 + escudo * 0.13 : 0;
      bolha.material.uniforms.uA.value += (alvo + pisca - bolha.material.uniforms.uA.value) * Math.min(1, dt * 9);
      bolha.visible = bolha.material.uniforms.uA.value > 0.02;
    },
  };
}
