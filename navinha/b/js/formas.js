// Ferramentas de modelagem: cascos por seções, asas com perfil, junção de peças e texturas pintadas.
import * as T from 'three';
import { sorteador } from './regras.js';

const potencia = (v, e) => Math.sign(v) * Math.abs(v) ** e;
const catmull = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

// Casco ao longo de z. Seção: z, w (meia largura), c (altura acima), b (altura abaixo), y, x, e (2 = elipse).
export function casco(secoes, { n = 40, passos = 5, tampas = true } = {}) {
  const base = secoes.map((s) => ({ x: 0, y: 0, e: 2.2, b: s.c, ...s }));
  const S = [];
  const campos = ['z', 'w', 'c', 'b', 'y', 'x', 'e'];
  for (let i = 0; i < base.length - 1; i++) {
    for (let k = 0; k < passos; k++) {
      const s = {};
      for (const f of campos) {
        const v = catmull((base[i - 1] || base[i])[f], base[i][f], base[i + 1][f], (base[i + 2] || base[i + 1])[f], k / passos);
        s[f] = f === 'z' ? base[i].z + (base[i + 1].z - base[i].z) * (k / passos) : 'wcb'.includes(f) ? Math.max(0.002, v) : v;
      }
      S.push(s);
    }
  }
  S.push(base[base.length - 1]);
  const pos = [], uv = [], idx = [];
  const z0 = S[0].z, zf = S[S.length - 1].z;
  for (const s of S) {
    for (let j = 0; j <= n; j++) {
      const a = -Math.PI / 2 + (j / n) * Math.PI * 2, co = Math.cos(a), se = Math.sin(a);
      pos.push(s.x + s.w * potencia(co, 2 / s.e), s.y + (se > 0 ? s.c : s.b) * potencia(se, 2 / s.e), s.z);
      uv.push(j / n, (s.z - z0) / (zf - z0));
    }
  }
  const L = n + 1;
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < n; j++) {
    const p = i * L + j, q = p + 1, r = p + L, t = r + 1;
    idx.push(p, q, r, q, t, r);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const no = g.attributes.normal;
  for (let i = 0; i < S.length; i++) {
    const a = i * L, b = a + n;
    const v = new T.Vector3(no.getX(a) + no.getX(b), no.getY(a) + no.getY(b), no.getZ(a) + no.getZ(b)).normalize();
    no.setXYZ(a, v.x, v.y, v.z); no.setXYZ(b, v.x, v.y, v.z);
  }
  if (!tampas) return g;
  return juntar([{ geo: g }, { geo: tampa(S[0], n, -1) }, { geo: tampa(S[S.length - 1], n, 1) }]);
}
function tampa(s, n, dir) {
  const pos = [s.x, s.y, s.z], uv = [0.5, 0.5], nor = [0, 0, dir], idx = [];
  for (let j = 0; j <= n; j++) {
    const a = -Math.PI / 2 + (j / n) * Math.PI * 2, co = Math.cos(a), se = Math.sin(a);
    pos.push(s.x + s.w * potencia(co, 2 / s.e), s.y + (se > 0 ? s.c : s.b) * potencia(se, 2 / s.e), s.z);
    uv.push(j / n, dir < 0 ? 0 : 1); nor.push(0, 0, dir);
    if (j < n) dir > 0 ? idx.push(0, j + 1, j + 2) : idx.push(0, j + 2, j + 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// Asa do lado direito (+x). Estação: x, y, z do bordo de ataque, corda c, espessura e, inclinação i.
export function asa(estacoes, { n = 28, v0 = 0, v1 = 1 } = {}) {
  const pos = [], uv = [], idx = [], L = n + 1, N = estacoes.length;
  estacoes.forEach((s, k) => {
    for (let j = 0; j <= n; j++) {
      const a = (j / n) * Math.PI * 2, cf = 0.5 * (1 + Math.cos(a));
      const yt = 5 * s.e * (0.2969 * Math.sqrt(cf) - 0.126 * cf - 0.3516 * cf * cf + 0.2843 * cf ** 3 - 0.1036 * cf ** 4) * (a < Math.PI ? 1 : -1) * s.c;
      const giro = (s.i || 0) * (cf - 0.4) * s.c;
      pos.push(s.x, s.y + yt - giro, s.z + cf * s.c);
      uv.push(cf, v0 + (v1 - v0) * (k / (N - 1)));
    }
  });
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < n; j++) {
    const p = i * L + j, q = p + 1, r = p + L, t = r + 1;
    idx.push(p, r, q, q, r, t);
  }
  const ult = (N - 1) * L;
  for (let j = 1; j < n - 1; j++) idx.push(ult, ult + j + 1, ult + j);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function espelhar(g) {
  const m = g.clone().applyMatrix4(new T.Matrix4().makeScale(-1, 1, 1));
  if (!m.index) m.setIndex([...Array(m.attributes.position.count).keys()]);
  const i = m.index.array;
  for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; }
  return m;
}

// Une peças numa só malha, com cor por vértice. Reduz chamadas de desenho no Quest.
export function juntar(pecas) {
  let nv = 0, ni = 0;
  for (const p of pecas) { nv += p.geo.attributes.position.count; ni += p.geo.index ? p.geo.index.count : p.geo.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), cor = new Float32Array(nv * 3);
  const idx = new Uint32Array(ni);
  const v = new T.Vector3(), nm = new T.Matrix3(), c = new T.Color();
  let a = 0, b = 0;
  for (const { geo, matriz, cor: k = 0xffffff, forca = 1 } of pecas) {
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv;
    if (matriz) nm.getNormalMatrix(matriz);
    c.set(k).multiplyScalar(forca);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); if (matriz) v.applyMatrix4(matriz);
      v.toArray(pos, (a + i) * 3);
      v.fromBufferAttribute(N, i); if (matriz) v.applyMatrix3(nm).normalize();
      v.toArray(nor, (a + i) * 3);
      if (U) { uv[(a + i) * 2] = U.getX(i); uv[(a + i) * 2 + 1] = U.getY(i); }
      cor[(a + i) * 3] = c.r; cor[(a + i) * 3 + 1] = c.g; cor[(a + i) * 3 + 2] = c.b;
    }
    const n = geo.index ? geo.index.count : P.count;
    for (let i = 0; i < n; i++) idx[b + i] = a + (geo.index ? geo.index.getX(i) : i);
    a += P.count; b += n;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.BufferAttribute(nor, 3));
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  g.setAttribute('color', new T.BufferAttribute(cor, 3));
  g.setIndex(new T.BufferAttribute(idx, 1));
  return g;
}

const CAIXA = new T.BoxGeometry(1, 1, 1);
const cilindros = new Map();
export function cilindro(lados = 16, razao = 1) {
  const k = lados + '/' + razao;
  if (!cilindros.has(k)) cilindros.set(k, new T.CylinderGeometry(razao, 1, 1, lados));
  return cilindros.get(k);
}

export class Montador {
  constructor(base = null) { this.pecas = []; this.base = base; }
  em(base) { const m = new Montador(base); m.pecas = this.pecas; return m; }
  add(geo, cor, pos = [0, 0, 0], rot = [0, 0, 0], esc = [1, 1, 1], forca = 1) {
    const matriz = new T.Matrix4().compose(new T.Vector3(...pos), new T.Quaternion().setFromEuler(new T.Euler(...rot)), new T.Vector3(...(typeof esc === 'number' ? [esc, esc, esc] : esc)));
    if (this.base) matriz.premultiply(this.base);
    this.pecas.push({ geo, matriz, cor, forca });
    return this;
  }
  caixa(cor, pos, tam, rot, forca) { return this.add(CAIXA, cor, pos, rot, tam, forca); }
  // Cilindro com eixo em z por padrão, útil para canos e bocais.
  cano(cor, pos, raio, comp, { lados = 16, razao = 1, rot = [Math.PI / 2, 0, 0], forca = 1 } = {}) { return this.add(cilindro(lados, razao), cor, pos, rot, [raio, comp, raio], forca); }
  tubo(cor, pontos, raio, { lados = 8, seg = 24, forca = 1 } = {}) {
    const curva = new T.CatmullRomCurve3(pontos.map((p) => new T.Vector3(...p)));
    return this.add(new T.TubeGeometry(curva, seg, raio, lados), cor, undefined, undefined, undefined, forca);
  }
  malha(material) { const m = new T.Mesh(juntar(this.pecas), material); m.castShadow = m.receiveShadow = true; return m; }
}

export function tela(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
export function textura(canvas, { cor = true, repete = false } = {}) {
  const t = new T.CanvasTexture(canvas);
  if (cor) t.colorSpace = T.SRGBColorSpace;
  if (repete) t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

// Blindagem: pintura + juntas de painéis, rebites, desgaste e fuligem, com relevo e rugosidade casados.
export function blindagem({ w = 1024, h = 1024, semente = 1, divisoes = 6, pintar, desgaste = 1 }) {
  const rnd = sorteador(semente);
  const [cor, c] = tela(w, h), [rel, r] = tela(w, h), [rug, g] = tela(w, h);
  pintar(c, w, h);
  r.fillStyle = '#808080'; r.fillRect(0, 0, w, h);
  g.fillStyle = 'rgb(0,118,0)'; g.fillRect(0, 0, w, h);
  const paineis = [];
  const dividir = (x, y, a, b, n) => {
    if (n <= 0 || (n < divisoes - 2 && rnd() < 0.16) || a < 46 || b < 46) { paineis.push([x, y, a, b]); return; }
    const f = 0.3 + rnd() * 0.4;
    if (a / w > (b / h) * (0.7 + rnd() * 0.6)) { dividir(x, y, a * f, b, n - 1); dividir(x + a * f, y, a * (1 - f), b, n - 1); }
    else { dividir(x, y, a, b * f, n - 1); dividir(x, y + b * f, a, b * (1 - f), n - 1); }
  };
  dividir(0, 0, w, h, divisoes);
  for (const [x, y, a, b] of paineis) {
    const tom = rnd();
    c.fillStyle = tom > 0.5 ? `rgba(255,250,235,${(tom - 0.5) * 0.17})` : `rgba(20,12,10,${(0.5 - tom) * 0.22})`;
    c.fillRect(x, y, a, b);
    g.fillStyle = `rgba(0,${Math.round(80 + rnd() * 90)},0,.6)`; g.fillRect(x, y, a, b);
    const nivel = 118 + Math.floor(rnd() * 22);
    r.fillStyle = `rgb(${nivel},${nivel},${nivel})`; r.fillRect(x, y, a, b);
    c.strokeStyle = 'rgba(22,14,12,.62)'; c.lineWidth = 2.2; c.strokeRect(x, y, a, b);
    c.strokeStyle = 'rgba(255,246,228,.22)'; c.lineWidth = 1; c.strokeRect(x + 2, y + 2, a - 4, b - 4);
    r.strokeStyle = '#1c1c1c'; r.lineWidth = 3.2; r.strokeRect(x, y, a, b);
    if (rnd() < 0.7) {
      const passo = 15;
      for (let i = x + 9; i < x + a - 6; i += passo) for (const j of [y + 8, y + b - 8]) rebite(i, j);
      for (let j = y + 23; j < y + b - 14; j += passo) for (const i of [x + 8, x + a - 8]) rebite(i, j);
    }
    if (rnd() < 0.2 && a > 70 && b > 60) {
      const px = x + a * 0.3, py = y + b * 0.35, pa = a * 0.4, pb = b * 0.3;
      c.fillStyle = 'rgba(28,20,18,.5)'; r.fillStyle = '#4a4a4a';
      for (let k = 0; k < 4; k++) { c.fillRect(px, py + (k * pb) / 4, pa, pb / 9); r.fillRect(px, py + (k * pb) / 4, pa, pb / 9); }
    }
  }
  function rebite(x, y) {
    c.fillStyle = 'rgba(30,20,16,.42)'; c.fillRect(x - 1.4, y - 1.4, 2.8, 2.8);
    r.fillStyle = '#c4c4c4'; r.beginPath(); r.arc(x, y, 1.9, 0, 7); r.fill();
  }
  for (let i = 0; i < 130 * desgaste; i++) {
    const x = rnd() * w, y = rnd() * h, l = 10 + rnd() * 60;
    const gr = c.createLinearGradient(x, y, x, y - l);
    gr.addColorStop(0, `rgba(30,18,14,${0.05 + rnd() * 0.14})`); gr.addColorStop(1, 'rgba(30,18,14,0)');
    c.fillStyle = gr; c.fillRect(x, y - l, 2 + rnd() * 7, l);
  }
  for (let i = 0; i < 260 * desgaste; i++) {
    const [x, y, a, b] = paineis[Math.floor(rnd() * paineis.length)];
    const borda = rnd() < 0.5;
    const px = borda ? x + rnd() * a : x + (rnd() < 0.5 ? 0 : a), py = borda ? y + (rnd() < 0.5 ? 0 : b) : y + rnd() * b;
    c.fillStyle = `rgba(214,206,196,${0.25 + rnd() * 0.4})`; c.fillRect(px, py, 1 + rnd() * 5, 1 + rnd() * 2.4);
    g.fillStyle = 'rgba(0,60,0,.8)'; g.fillRect(px, py, 5, 3);
  }
  return { map: textura(cor), bumpMap: textura(rel, { cor: false }), roughnessMap: textura(rug, { cor: false }), paineis };
}

// Ruído de valor 3D barato para deformar rochas.
export function ruido3(x, y, z) {
  const f = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t), u = s(x - X), v = s(y - Y), w = s(z - Z);
  const m = (a, b, t) => a + (b - a) * t;
  return m(m(m(f(X, Y, Z), f(X + 1, Y, Z), u), m(f(X, Y + 1, Z), f(X + 1, Y + 1, Z), u), v),
    m(m(f(X, Y, Z + 1), f(X + 1, Y, Z + 1), u), m(f(X, Y + 1, Z + 1), f(X + 1, Y + 1, Z + 1), u), v), w);
}
