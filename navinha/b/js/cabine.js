// Cabine em escala real. Origem nos olhos do piloto, olhando para -z, medidas em metros.
import * as T from 'three';
import { casco, espelhar, juntar, Montador, tela, textura } from './formas.js';
import { vivo } from './objetos.js';
import { pinturaCasco, CORES } from './nave.js';
import { blindagem } from './formas.js';
import { sorteador } from './regras.js';

const F = '"Avenir Next Condensed","Roboto Condensed","Arial Narrow",sans-serif';
const PALETA = ['#ff8a3c', '#58d6b8', '#f3e7d2', '#ffc04d', '#ff5238', '#6fb7ff', '#9be564'];

// Placa serigrafada: chapa, parafusos, grupos com título e legenda de cada tecla.
function placa(w, h, grupos, semente) {
  const [c, x] = tela(w, h), r = sorteador(semente);
  x.fillStyle = '#2a2629'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '255,240,220' : '0,0,0'},${r() * 0.05})`; x.fillRect(r() * w, r() * h, 1 + r() * 26, 1); }
  for (const g of grupos) {
    x.fillStyle = 'rgba(12,9,11,.5)'; x.beginPath(); x.roundRect(g.x, g.y, g.w, g.h, 12); x.fill();
    x.strokeStyle = 'rgba(243,231,210,.42)'; x.lineWidth = 2.5; x.stroke();
    x.font = `700 22px ${F}`; x.textBaseline = 'middle';
    const l = x.measureText(g.titulo).width + 18;
    x.fillStyle = '#2a2629'; x.fillRect(g.x + 18, g.y - 12, l, 24); x.fillStyle = '#f3e7d2'; x.textAlign = 'left'; x.fillText(g.titulo, g.x + 27, g.y + 1);
    x.font = `600 15px ${F}`; x.textAlign = 'center'; x.fillStyle = 'rgba(243,231,210,.75)';
    for (const t of g.teclas || []) x.fillText(t.nome, t.x, t.y + 31);
  }
  for (const a of [18, w - 18]) for (const b of [18, h - 18]) { x.fillStyle = '#8b8283'; x.beginPath(); x.arc(a, b, 9, 0, 7); x.fill(); x.strokeStyle = '#1a1618'; x.lineWidth = 3; x.beginPath(); x.moveTo(a - 6, b - 4); x.lineTo(a + 6, b + 4); x.stroke(); }
  return textura(c);
}
const SIGLAS = ['BOMB', 'VENT', 'GER 1', 'GER 2', 'TRIM', 'FLAP', 'LUZ', 'O₂', 'DEGELO', 'RÁDIO', 'BUS A', 'BUS B', 'IGN', 'COMB', 'HIDR', 'ANT', 'FILTRO', 'CALOR', 'PRESS', 'GIRO', 'MAPA', 'TRAVA', 'ALARME', 'TESTE'];
function grade(titulo, x, y, w, h, cols, lins, inicio = 0) {
  const teclas = [];
  for (let j = 0; j < lins; j++) for (let i = 0; i < cols; i++) teclas.push({ x: x + (w * (i + 0.5)) / cols, y: y + 26 + ((h - 34) * (j + 0.36)) / lins, nome: SIGLAS[(inicio + j * cols + i) % SIGLAS.length] });
  return { titulo, x, y, w, h, teclas };
}

function mostrador(titulo, unidade, max, cor) {
  const [c, x] = tela(256, 256);
  x.fillStyle = '#0f0c0e'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill();
  x.lineWidth = 12; x.strokeStyle = cor; x.beginPath(); x.arc(128, 128, 102, Math.PI * 1.75, Math.PI * 2.25); x.stroke();
  x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let i = 0; i <= 20; i++) {
    const a = Math.PI * (0.75 + (i / 20) * 1.5), g = i % 4 === 0;
    x.strokeStyle = '#f3e7d2'; x.lineWidth = g ? 5 : 2.5; x.beginPath(); x.moveTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112); x.lineTo(128 + Math.cos(a) * (g ? 90 : 99), 128 + Math.sin(a) * (g ? 90 : 99)); x.stroke();
    if (g) { x.font = `600 24px ${F}`; x.fillStyle = '#f3e7d2'; x.fillText(String(Math.round((max * i) / 20)), 128 + Math.cos(a) * 70, 128 + Math.sin(a) * 70); }
  }
  x.font = `700 24px ${F}`; x.fillText(titulo, 128, 196); x.font = `600 19px ${F}`; x.fillStyle = '#b8a594'; x.fillText(unidade, 128, 221);
  return textura(c);
}

export function criarCabine(telas) {
  const raiz = new T.Group();
  const mEstrutura = vivo({ roughness: 0.55, metalness: 0.35 });
  const mCouro = vivo({ roughness: 0.88, metalness: 0.02 });
  const E = new Montador(), C = new Montador(), R = new Montador(), RC = new Montador();

  // Bico visto por dentro, com a mesma pintura da nave.
  const bico = casco([
    { z: -5.2, w: 0.04, c: 0.04, b: 0.05, y: -1.02 }, { z: -4.6, w: 0.2, c: 0.13, b: 0.12, y: -0.96 }, { z: -3.4, w: 0.42, c: 0.2, b: 0.2, y: -0.84 }, { z: -2, w: 0.62, c: 0.24, b: 0.3, y: -0.7 }, { z: -0.9, w: 0.8, c: 0.28, b: 0.4, y: -0.58 },
  ], { n: 40, passos: 5 });
  const pele = blindagem({ w: 1024, h: 1024, semente: 7, divisoes: 7, pintar: pinturaCasco });
  const mBico = new T.Mesh(bico, new T.MeshPhysicalMaterial({ map: pele.map, bumpMap: pele.bumpMap, bumpScale: 1.4, roughnessMap: pele.roughnessMap, roughness: 1, metalness: 0.25, clearcoat: 0.5, clearcoatRoughness: 0.3 }));
  raiz.add(mBico);

  // Painel principal: base inclinada, em pé diante do piloto.
  const INC = -0.42, painel = new T.Group(); painel.position.set(0, -0.395, -0.74); painel.rotation.x = INC; raiz.add(painel);
  const mp = new T.Matrix4().compose(painel.position, new T.Quaternion().setFromEuler(new T.Euler(INC, 0, 0)), new T.Vector3(1, 1, 1));
  const PP = E.em(mp);
  PP.caixa('#231f22', [0, -0.05, -0.05], [1.5, 0.5, 0.06]);
  // Faixa inferior serigrafada, com teclas em três grupos.
  const LW = 1.44, LH = 0.17, cw = 1536, ch = 181;
  const grupos = [grade('ENERGIA', 26, 24, 430, 142, 7, 2, 0), grade('VOO', 545, 24, 446, 142, 7, 2, 7), grade('SISTEMAS', 1080, 24, 430, 142, 7, 2, 14)];
  const faixa = new T.Mesh(new T.PlaneGeometry(LW, LH), new T.MeshStandardMaterial({ map: placa(cw, ch, grupos, 3), roughness: 0.6, metalness: 0.3 }));
  faixa.position.set(0, -0.215, -0.018); painel.add(faixa);

  const teclas = [];
  const semear = (base, g, w, h, W, H, r) => {
    for (const q of g.flatMap((k) => k.teclas || [])) {
      const m = new T.Matrix4().makeTranslation((q.x / w - 0.5) * W, (0.5 - q.y / h) * H, 0.004).premultiply(base);
      teclas.push({ m, cor: new T.Color(PALETA[Math.floor(r() * PALETA.length)]), ritmo: r() < 0.22 ? 0.4 + r() * 2.2 : 0, fase: r() * 6, aceso: r() < 0.6 });
    }
  };
  const r = sorteador(77);
  semear(mp.clone().multiply(new T.Matrix4().makeTranslation(0, -0.215, -0.018)), grupos, cw, ch, LW, LH, r);

  [[-0.662, grade('DEFESA', 14, 24, 164, 372, 2, 5, 4), 31], [0.662, grade('ARSENAL', 14, 24, 164, 372, 2, 5, 12), 32]].forEach(([x, g, n]) => {
    const l = new T.Mesh(new T.PlaneGeometry(0.15, 0.32), new T.MeshStandardMaterial({ map: placa(192, 410, [g], n), roughness: 0.6, metalness: 0.3 }));
    l.position.set(x, 0.016, -0.016); painel.add(l);
    semear(mp.clone().multiply(new T.Matrix4().makeTranslation(x, 0.016, -0.016)), [g], 192, 410, 0.15, 0.32, r);
  });

  // Telas: sonar à esquerda, missão no centro, equipamento à direita. Cada uma tem moldura e espaço próprios.
  const visor = (tex, x, y, w, h) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false }));
    m.position.set(x, y, 0.012); painel.add(m);
    PP.caixa('#171315', [x, y, -0.004], [w + 0.034, h + 0.034, 0.02]);
    PP.caixa('#5f5555', [x, y + h / 2 + 0.013, 0.004], [w + 0.03, 0.006, 0.02]).caixa('#5f5555', [x, y - h / 2 - 0.013, 0.004], [w + 0.03, 0.006, 0.02]);
    for (const s of [-1, 1]) { PP.caixa('#5f5555', [x + s * (w / 2 + 0.013), y, 0.004], [0.006, h + 0.03, 0.02]); for (const q of [-1, 1]) PP.cano('#a3988f', [x + s * (w / 2 + 0.013), y + q * (h / 2 + 0.013), 0.015], 0.006, 0.006, { lados: 6 }); }
    return m;
  };
  const sonar = visor(telas.sonar, -0.385, 0.017, 0.372, 0.279);
  const armas = visor(telas.armas, 0.385, 0.017, 0.372, 0.279);
  const estado = visor(telas.estado, 0, 0.1, 0.33, 0.11);
  const ponteiros = [];
  for (const [x, t, un, mx, cor] of [[-0.108, 'EMPUXO', '% nominal', 100, '#58d6b8'], [0, 'VENTO', 'nós', 200, '#ffc04d'], [0.108, 'CALOR', 'graus ×10', 120, '#ff5238']]) {
    const d = new T.Mesh(new T.CircleGeometry(0.046, 40), new T.MeshStandardMaterial({ map: mostrador(t, un, mx, cor), roughness: 0.35, emissive: '#ffffff', emissiveMap: null, emissiveIntensity: 0 }));
    d.material.emissiveMap = d.material.map; d.material.emissiveIntensity = 0.55;
    d.position.set(x, -0.058, 0.004); painel.add(d);
    PP.add(new T.TorusGeometry(0.049, 0.005, 10, 40), '#8b7a6c', [x, -0.058, 0.004]);
    const p = new T.Mesh(new T.PlaneGeometry(0.036, 0.0036).translate(0.014, 0, 0), new T.MeshBasicMaterial({ color: '#ff8a3c', toneMapped: false })); p.position.set(x, -0.058, 0.008); painel.add(p);
    PP.cano('#d9cdbd', [x, -0.058, 0.009], 0.005, 0.004, { lados: 12 }); ponteiros.push(p);
  }

  // Quebra-luz de couro sobre as telas, com luz de alarme embutida.
  const lip = [];
  for (let i = 0; i <= 16; i++) { const a = (i / 16) * 2 - 1; lip.push([a * 0.82, -0.168 - a * a * 0.035, -0.8 + a * a * 0.14]); }
  C.tubo('#3b2620', lip, 0.02, { seg: 60, lados: 10 });
  for (let i = 0; i < 15; i++) { const a = (i / 14) * 2 - 1; C.caixa(i % 2 ? '#33211c' : '#3b2620', [a * 0.78, -0.178 - a * a * 0.035, -0.935 + a * a * 0.12], [0.118, 0.022, 0.28], [0.1, -a * 0.2, -a * 0.1]); C.caixa('#c98a52', [a * 0.78 + 0.056, -0.166 - a * a * 0.035, -0.91 + a * a * 0.12], [0.003, 0.004, 0.2], [0.1, -a * 0.2, -a * 0.1]); }
  const alarme = new T.MeshBasicMaterial({ color: '#58d6b8', toneMapped: false });
  for (const s of [-1, 1]) { const b = new T.Mesh(new T.BoxGeometry(0.2, 0.008, 0.006), alarme); b.position.set(s * 0.385, -0.172, -0.752); b.rotation.set(0, -s * 0.14, -s * 0.034); raiz.add(b); }

  // Consoles laterais com teclas, alavancas, seletores e conduítes.
  const gl = [[grade('REATOR', 24, 26, 300, 220, 4, 3, 2), grade('CASCO', 24, 280, 300, 220, 4, 3, 9), { titulo: 'EMPUXO', x: 350, y: 26, w: 138, h: 474 }], [grade('ARMAS', 188, 26, 300, 220, 4, 3, 5), grade('SUPORTE', 188, 280, 300, 220, 4, 3, 13), { titulo: 'MANCHE', x: 24, y: 26, w: 138, h: 474 }]];
  const manetes = [];
  [-1, 1].forEach((s, i) => {
    const b = new T.Matrix4().compose(new T.Vector3(s * 0.62, -0.46, -0.24), new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, s * -0.3, 0, 'ZYX')), new T.Vector3(1, 1, 1));
    const P = new T.Mesh(new T.PlaneGeometry(0.4, 0.62), new T.MeshStandardMaterial({ map: placa(512, 794, gl[i], 9 + i), roughness: 0.6, metalness: 0.3 })); P.applyMatrix4(b); raiz.add(P);
    semear(b, gl[i], 512, 794, 0.4, 0.62, r);
    const L = E.em(b);
    L.caixa('#231f22', [0, 0, -0.06], [0.44, 0.68, 0.11]); L.caixa('#e2621b', [-s * 0.215, 0, -0.002], [0.01, 0.66, 0.006]);
    for (let k = 0; k < 3; k++) { const x = (k - 1) * 0.1, y = -0.17; L.cano('#4a4246', [x, y, 0.008], 0.028, 0.018, { lados: 24 }); L.cano('#c7b9a6', [x, y, 0.022], 0.019, 0.02, { lados: 12 }); L.caixa('#ff8a3c', [x, y + 0.011, 0.033], [0.003, 0.014, 0.002], undefined, 1.8); }
    for (let k = 0; k < 8; k++) { const x = -0.155 + k * 0.044, y = -0.245; L.cano('#8b8283', [x, y, 0.006], 0.008, 0.01, { lados: 8 }); L.cano('#e6dccb', [x, y + (k % 3 ? 0.007 : -0.007), 0.02], 0.004, 0.028, { lados: 8, rot: [Math.PI / 2 + (k % 3 ? -0.5 : 0.5), 0, 0], razao: 1.4 }); }
    E.tubo('#6b3f2a', [[s * 0.86, -0.3, 0.1], [s * 0.87, -0.26, -0.3], [s * 0.85, -0.3, -0.7]], 0.016); E.tubo('#4d4a52', [[s * 0.86, -0.34, 0.1], [s * 0.88, -0.31, -0.3], [s * 0.85, -0.35, -0.7]], 0.012);
    E.caixa('#2a2326', [s * 0.88, -0.42, -0.25], [0.06, 0.36, 1.1]);
    for (let k = 0; k < 6; k++) E.caixa(k % 2 ? '#58d6b8' : '#ffc04d', [s * 0.846, -0.275, -0.55 + k * 0.09], [0.006, 0.014, 0.05], undefined, k % 2 ? 1.5 : 1.3);
  });

  // Manete de empuxo e manche.
  const mk = (f) => { const m = new Montador(); f(m); const g = new T.Mesh(juntar(m.pecas), mEstrutura); raiz.add(g); return g; };
  const manete = mk((m) => { m.cano('#8b8283', [0, 0.07, 0], 0.011, 0.14, { rot: [0, 0, 0] }); m.cano('#2a2326', [0, 0.15, 0], 0.024, 0.11, { rot: [0, 0, Math.PI / 2], lados: 18 }); m.caixa('#e2621b', [0.03, 0.172, 0], [0.026, 0.008, 0.03]); m.caixa('#ff8a3c', [-0.02, 0.172, 0], [0.02, 0.008, 0.02], undefined, 1.8); });
  manete.position.set(-0.53, -0.45, -0.36); manetes.push(manete);
  const manche = mk((m) => {
    m.cano('#4a4246', [0, 0.03, 0], 0.034, 0.06, { rot: [0, 0, 0], razao: 0.6, lados: 18 }); m.cano('#8b8283', [0, 0.09, 0], 0.012, 0.1, { rot: [0, 0, 0] });
    m.cano('#2a2326', [0, 0.18, 0], 0.024, 0.12, { rot: [0.12, 0, 0], lados: 16, razao: 0.86 }); for (let i = 0; i < 4; i++) m.cano('#3f3437', [0, 0.14 + i * 0.026, 0.001], 0.0265, 0.008, { rot: [0.12, 0, 0], lados: 16 });
    m.caixa('#2a2326', [0, 0.25, -0.008], [0.05, 0.034, 0.05], [0.2, 0, 0]); m.cano('#ff5238', [-0.01, 0.272, 0], 0.007, 0.012, { rot: [0.2, 0, 0], forca: 1.8 }); m.cano('#58d6b8', [0.012, 0.272, 0], 0.006, 0.01, { rot: [0.2, 0, 0], forca: 1.6 }); m.caixa('#e2621b', [0, 0.21, -0.032], [0.014, 0.034, 0.014]);
  });
  manche.position.set(0.53, -0.45, -0.36);

  // Armação da carlinga e painel de teto.
  const arco = (z, w, h, y, raio) => { const p = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI; p.push([Math.cos(a) * w, y + Math.sin(a) ** 0.8 * h, z + Math.sin(a) * 0.12]); } E.tubo('#2c2528', p, raio, { seg: 44, lados: 10 }); E.tubo('#7a4a30', p.map(([a, b, c]) => [a * 0.975, b - 0.012, c + 0.02]), raio * 0.28, { seg: 44, lados: 6 }); };
  arco(-0.86, 0.86, 0.82, -0.3, 0.026); arco(0.12, 0.93, 0.98, -0.32, 0.034);
  for (const s of [-1, 1]) E.tubo('#2c2528', [[s * 0.87, -0.28, -0.82], [s * 0.93, -0.26, -0.3], [s * 0.94, -0.28, 0.2]], 0.028, { seg: 24 });
  for (const s of [-1, 1]) E.tubo('#2c2528', [[s * 0.3, 0.49, -0.74], [s * 0.34, 0.6, -0.3], [s * 0.36, 0.63, 0.16]], 0.018, { seg: 20 });
  const bt = new T.Matrix4().compose(new T.Vector3(0, 0.54, -0.44), new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2 + 0.42, 0, 0)), new T.Vector3(1, 1, 1));
  const gt = [grade('TETO', 20, 24, 472, 208, 8, 2, 3)];
  const teto = new T.Mesh(new T.PlaneGeometry(0.5, 0.25), new T.MeshStandardMaterial({ map: placa(512, 256, gt, 21), roughness: 0.6, metalness: 0.3 })); teto.applyMatrix4(bt); raiz.add(teto); semear(bt, gt, 512, 256, 0.5, 0.25, r);
  E.em(bt).caixa('#231f22', [0, 0, -0.03], [0.54, 0.29, 0.05]);

  // Fundo: encosto, piso e parede traseira para quem olhar em volta no VR.
  RC.caixa('#3b2620', [0, -0.35, 0.3], [0.52, 0.8, 0.12], [0.16, 0, 0]); RC.caixa('#2f1e1a', [0, 0.06, 0.36], [0.3, 0.2, 0.1], [0.1, 0, 0]); RC.caixa('#3b2620', [0, -0.72, 0.02], [0.54, 0.14, 0.5]);
  for (const s of [-1, 1]) { RC.caixa('#4a3027', [s * 0.25, -0.34, 0.25], [0.08, 0.76, 0.14], [0.16, 0, 0]); RC.caixa('#c98a52', [s * 0.13, -0.3, 0.215], [0.045, 0.62, 0.012], [0.16, 0, s * 0.06]); }
  R.caixa('#1f1a1d', [0, -0.2, 0.62], [1.9, 1.7, 0.08]); E.caixa('#1b171a', [0, -0.98, -0.2], [1.7, 0.05, 1.6]).caixa('#1b171a', [0, -0.72, -0.82], [1.6, 0.5, 0.05]);
  for (const s of [-1, 1]) { R.caixa('#3a3034', [s * 0.55, 0.1, 0.55], [0.3, 0.5, 0.08]); for (let i = 0; i < 5; i++) R.caixa(['#58d6b8', '#ff8a3c', '#ffc04d'][i % 3], [s * 0.55, 0.28 - i * 0.08, 0.505], [0.2, 0.014, 0.01], undefined, 1.5); }
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) R.tubo(['#6b3f2a', '#4d4a52', '#39525a'][i], [[s * (0.1 + i * 0.06), 0.4, 0.56], [s * (0.2 + i * 0.07), 0.55 + i * 0.02, 0.45], [s * (0.3 + i * 0.04), 0.62, 0.2]], 0.014, { seg: 16, lados: 6 });

  const traseira = new T.Group(); traseira.add(R.malha(mEstrutura), RC.malha(mCouro)); raiz.add(traseira, E.malha(mEstrutura), C.malha(mCouro));

  // Teclas em lote, cada uma com cor e ritmo próprios.
  const lote = new T.InstancedMesh(new T.BoxGeometry(0.03, 0.02, 0.012), new T.MeshBasicMaterial({ toneMapped: false }), teclas.length);
  const base = new T.InstancedMesh(new T.BoxGeometry(0.036, 0.026, 0.008), new T.MeshStandardMaterial({ color: '#15110f', roughness: 0.5 }), teclas.length);
  const c = new T.Color(); teclas.forEach((t, i) => { lote.setMatrixAt(i, t.m); base.setMatrixAt(i, t.m); lote.setColorAt(i, t.cor); }); lote.frustumCulled = base.frustumCulled = false; raiz.add(lote, base);

  // Fitinhas de viagem amarradas na armação: balançam com a manobra.
  const fitas = ['#ff8a3c', '#58d6b8', '#f3e7d2'].map((cor, i) => {
    const g = new T.PlaneGeometry(0.008, 0.13, 1, 8); g.translate(0, -0.065, 0);
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: cor, side: T.DoubleSide, roughness: 0.8 })); m.position.set(-0.6 + i * 0.01, 0.2 + i * 0.006, -0.76 + i * 0.006); raiz.add(m); return { m, g, i };
  });

  // Vidro com reflexo discreto.
  const vg = new T.SphereGeometry(1.25, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const vidro = new T.Mesh(vg, new T.ShaderMaterial({
    side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 vP; void main(){ float a=smoothstep(.03,0.,abs(vP.x+vP.y*.55-.62))*.05+smoothstep(.012,0.,abs(vP.x+vP.y*.55-.72))*.05+smoothstep(.05,0.,abs(vP.x*1.1-vP.y*.4+.75))*.035; gl_FragColor=vec4(vec3(1.,.8,.62)*a*smoothstep(-.1,.25,vP.y),1.); }',
  })); vidro.renderOrder = 9; raiz.add(vidro);

  const luz = new T.PointLight('#ffb98a', 0, 2.6, 1.6); luz.position.set(0, 0.28, -0.1); raiz.add(luz);
  raiz.visible = false;
  let bx = 0, bv = 0;
  return {
    raiz, luz, traseira, telas: { sonar, armas, estado }, total: teclas.length,
    atualizar(dt, t, p, entrada) {
      const n = p.nave, nivel = p.sonar.nivel;
      manche.rotation.set(-entrada.y * -0.3, 0, -entrada.x * 0.34); manete.rotation.x = -0.35 + Math.sin(t * 1.3) * 0.02 - (n.giro > 0 ? 0.3 : 0);
      [0.82 + Math.sin(t * 2.1) * 0.02 + (n.giro > 0 ? 0.14 : 0), 0.35 + Math.hypot(n.vx, n.vy) / 45 + Math.sin(t * 1.7) * 0.03, 0.4 + (entrada.fogo ? 0.25 : 0) + (100 - p.integridade) * 0.003].forEach((v, i) => { const a = -Math.PI * (0.75 + Math.min(1, v) * 1.5); ponteiros[i].rotation.z += (a - ponteiros[i].rotation.z) * Math.min(1, dt * 6); });
      alarme.color.set(nivel === 2 ? '#ff3d24' : nivel === 1 ? '#ffc04d' : '#2f8f7c').multiplyScalar(nivel === 2 ? 0.7 + 0.5 * Math.sin(t * 22) : 1);
      luz.color.set(nivel === 2 ? '#ff6a4a' : '#ffb98a');
      teclas.forEach((k, i) => { const on = k.ritmo ? Math.sin(t * k.ritmo * 3 + k.fase) > 0 : k.aceso; lote.setColorAt(i, c.copy(k.cor).multiplyScalar(on ? 1 : 0.2)); }); lote.instanceColor.needsUpdate = true;
      const puxa = -n.vx * 0.035; bv += ((puxa - bx) * 60 - bv * 5) * dt; bx += bv * dt;
      for (const f of fitas) { const a = f.g.attributes.position; for (let i = 0; i < a.count; i++) { const k = Math.floor(i / 2) / 8; a.setX(i, (i % 2 ? 0.004 : -0.004) + bx * k * k * 0.16 + Math.sin(t * 5 + f.i + k * 4) * 0.003 * k); a.setZ(i, Math.sin(t * 4 + f.i * 2 + k * 5) * 0.006 * k); } a.needsUpdate = true; }
    },
  };
}
