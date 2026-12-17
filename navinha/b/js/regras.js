// Regras da missão, sem nada de renderização. Roda igual no navegador e no Node.
// Convenção: a nave fica em z = 0 e o mundo vem de z negativo para z positivo.

export const DURACAO = 45;
export const VELOCIDADE = 62;
export const ALCANCE = 260;
export const LIMITES = { x: 9.5, baixo: -4.2, alto: 6.4 };
export const CASCO = { x: 1.5, y: 0.7 };
export const ALCANCE_SONAR = 130;
const PASSO = 1 / 60;

export const ARMAS = {
  pulso: { nome: 'PULSO', nota: 'duplo, sem limite', cadencia: 0.135, dano: 1, vel: 200, carga: Infinity, cor: '#ffc46b' },
  leque: { nome: 'LEQUE', nota: 'cinco feixes abertos', cadencia: 0.18, dano: 1, vel: 185, carga: 70, cor: '#58d6b8' },
  lanca: { nome: 'LANÇA', nota: 'atravessa tudo', cadencia: 0.42, dano: 7, vel: 260, carga: 24, cor: '#c79bff' },
  enxame: { nome: 'ENXAME', nota: 'quatro guiados', cadencia: 0.62, dano: 3, vel: 95, carga: 16, cor: '#ff8a5c' },
};
export const ORDEM = ['pulso', 'leque', 'lanca', 'enxame'];

export const ITENS = {
  leque: { nome: 'LEQUE', cor: ARMAS.leque.cor },
  lanca: { nome: 'LANÇA', cor: ARMAS.lanca.cor },
  enxame: { nome: 'ENXAME', cor: ARMAS.enxame.cor },
  reparo: { nome: 'REPARO', cor: '#9be564' },
  escudo: { nome: 'ESCUDO', cor: '#6fb7ff' },
};

export function sorteador(semente) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const limitar = (v, a, b) => Math.min(b, Math.max(a, v));

// T é o instante em que o objeto chega à nave. Inimigos usam "entra", o instante em que aparecem.
export function criarRoteiro(semente = 11) {
  const rnd = sorteador(semente);
  const r = [];
  const add = (T, tipo, x, y, o = {}) => r.push({ T, tipo, x, y, ...o });

  add(7.0, 'item', 0, 0.3, { item: 'leque' });
  add(14.6, 'item', -4.6, 2.2, { item: 'lanca' });
  add(20.6, 'item', 4.4, -0.8, { item: 'reparo' });
  add(25.2, 'item', 3.2, 3.4, { item: 'enxame' });
  add(31.0, 'item', -4.2, 0.6, { item: 'escudo' });
  add(37.4, 'item', 0.6, 3.0, { item: 'reparo' });

  add(10.2, 'portal', 2.6, 0.9);
  add(17.6, 'portal', -3.4, 1.6);
  add(29.2, 'portal', 1.4, 2.2);
  add(42.3, 'portal', 0, 1.0);

  const colunas = [
    [12.0, -5.2, 4.2, 1.5], [12.6, 6.4, 6.0, 1.8], [16.0, 1.4, 1.4, 1.6], [19.2, -7.2, 7.0, 1.9],
    [19.5, 0.4, 2.6, 1.5], [23.8, -2.6, 5.4, 1.7], [24.0, 7.0, 3.0, 1.6], [30.2, 6.6, 6.5, 1.9],
    [33.2, -1.0, 2.2, 1.6], [33.7, 7.2, 5.0, 1.6], [36.4, -6.4, 6.2, 1.9], [39.4, 3.4, 4.4, 1.6], [40.0, -4.4, 3.0, 1.6],
  ];
  for (const [T, x, topo, raio] of colunas) add(T, 'coluna', x, topo, { raio });

  add(21.8, 'cerca', 0, 2.0);
  add(27.2, 'cerca', 0, -0.9);
  add(35.2, 'cerca', 0, 1.4);

  const fixos = r.slice();
  let T = 4.5;
  while (T < 43.6) {
    const raio = 0.85 + rnd() * 1.25;
    // Uma em cada três rochas mira a faixa central, para que ficar parado custe caro.
    const centro = rnd() < 0.36;
    const x = centro ? (rnd() - 0.5) * 4 : (rnd() - 0.5) * 19;
    const y = centro ? (rnd() - 0.5) * 3 : -3.6 + rnd() * 9.4;
    const livre = fixos.every((f) => {
      const dt = Math.abs(f.T - T);
      if (f.tipo === 'item') return dt > 0.75 || Math.hypot(f.x - x, f.y - y) > 3.4 + raio;
      if (f.tipo === 'portal') return dt > 0.6 || Math.hypot(f.x - x, f.y - y) > 6.4;
      if (f.tipo === 'cerca') return dt > 0.5;
      return dt > 0.35 || Math.abs(f.x - x) > f.raio + raio + 3.6;
    });
    if (livre) add(T, 'rocha', x, y, { raio, variante: Math.floor(rnd() * 4), giro: rnd() * 6.28 });
    T += 0.56 - 0.24 * (T / 45) + rnd() * 0.16;
  }

  const drones = [
    [8.4, 4.5, 2.4], [14.2, -4, 3.2], [15.0, 4.5, 1], [20.8, 0, 4.4], [21.6, -6, 1.2], [22.3, 6, 1.8],
    [27.6, -5, 3], [28.3, 5, 0.6], [36.2, -7, 4.2], [37.0, 7, 0.4],
  ];
  for (const [entra, x, y] of drones) r.push({ entra, tipo: 'mutuca', x, y });
  r.push({ entra: 31.8, tipo: 'carranca', x: 0, y: 1.6 });

  for (const o of r) o.nasce = o.entra ?? Math.max(0, o.T - ALCANCE / VELOCIDADE);
  return r.sort((a, b) => a.nasce - b.nasce);
}

// Sobreposição lateral entre o casco em (x, y) e o objeto quando ele estiver em z = 0.
export function encosta(o, x, y, margem = 0, px = o.x, py = o.y) {
  const cx = CASCO.x + margem, cy = CASCO.y + margem;
  switch (o.tipo) {
    case 'coluna': return Math.abs(px - x) < o.raio * 0.8 + cx && y - cy < o.topo;
    case 'cerca': return Math.abs(py - y) < 0.34 + cy;
    case 'portal': { const d = Math.hypot(px - x, py - y); return d > 2.95 - margem && d < 4.7 + margem; }
    case 'orbe': return ((px - x) / (o.raio + cx)) ** 2 + ((py - y) / (o.raio + cy)) ** 2 < 1;
    default: return ((px - x) / (o.raio + cx)) ** 2 + ((py - y) / (o.raio + cy)) ** 2 < 1;
  }
}
const PERIGOS = new Set(['rocha', 'coluna', 'cerca', 'portal', 'orbe']);

export class Partida {
  constructor(semente = 11) {
    this.t = 0;
    this.resto = 0;
    this.fase = 'jogando';
    this.nave = { x: 0, y: 0, vx: 0, vy: 0, giro: 0, giroLado: 1, recarga: 0, protegida: 0 };
    this.integridade = 100;
    this.escudo = 0;
    this.pontos = 0;
    this.cadeia = 1;
    this.cadeiaT = 0;
    this.arma = 'pulso';
    this.carga = { pulso: Infinity, leque: 0, lanca: 0, enxame: 0 };
    this.espera = 0;
    this.objetos = [];
    this.tiros = [];
    this.eventos = [];
    this.alvo = null;
    this.proximoId = 1;
    this.roteiro = criarRoteiro(semente);
    this.indice = 0;
    this.placar = { disparos: 0, acertos: 0, abatidos: 0, itens: 0, portais: 0, danos: 0, rasantes: 0, bonus: 0 };
    this.sonar = this.analisar();
  }

  get progresso() { return limitar(this.t / DURACAO, 0, 1); }
  get restante() { return Math.max(0, DURACAO - this.t); }

  passo(dt, entrada) {
    this.resto += Math.min(dt, 0.25);
    while (this.resto >= PASSO && this.fase === 'jogando') {
      this.resto -= PASSO;
      this.quadro(PASSO, entrada);
      entrada.trocar = 0; entrada.escolher = null; entrada.giro = false;
    }
    this.sonar = this.analisar();
  }

  avisar(tipo, dados = {}) { this.eventos.push({ tipo, ...dados }); }

  quadro(dt, e) {
    this.t += dt;
    this.moverNave(dt, e);
    this.armar(dt, e);
    while (this.indice < this.roteiro.length && this.roteiro[this.indice].nasce <= this.t) this.nascer(this.roteiro[this.indice++]);
    this.moverObjetos(dt);
    this.moverTiros(dt);
    this.objetos = this.objetos.filter((o) => !o.fora);
    this.tiros = this.tiros.filter((s) => !s.fora);
    if (this.cadeiaT > 0 && (this.cadeiaT -= dt) <= 0) this.cadeia = 1;
    if (this.fase === 'jogando' && this.t >= DURACAO - 1e-9) {
      this.fase = 'vitoria';
      this.placar.bonus = Math.round(this.integridade) * 10;
      this.pontos += this.placar.bonus;
      this.avisar('vitoria');
    }
  }

  moverNave(dt, e) {
    const n = this.nave;
    let ix = limitar(e.x || 0, -1, 1), iy = limitar(e.y || 0, -1, 1);
    const m = Math.hypot(ix, iy);
    if (m > 1) { ix /= m; iy /= m; }
    n.recarga = Math.max(0, n.recarga - dt);
    n.protegida = Math.max(0, n.protegida - dt);
    if (e.giro && n.recarga <= 0) {
      n.giro = 0.55; n.recarga = 2.2;
      n.giroLado = ix < -0.1 ? -1 : 1;
      this.avisar('giro');
    }
    const girando = n.giro > 0;
    n.giro = Math.max(0, n.giro - dt);
    const k = 1 - Math.exp(-dt * 8);
    const ganho = girando ? 1.5 : 1;
    n.vx += (ix * 15.5 * ganho - n.vx) * k;
    n.vy += (iy * 12 - n.vy) * k;
    n.x += n.vx * dt; n.y += n.vy * dt;
    if (Math.abs(n.x) > LIMITES.x) { n.x = Math.sign(n.x) * LIMITES.x; n.vx = 0; }
    if (n.y < LIMITES.baixo) { n.y = LIMITES.baixo; n.vy = 0; }
    if (n.y > LIMITES.alto) { n.y = LIMITES.alto; n.vy = 0; }
  }

  selecionar(a) {
    if (a && (a === 'pulso' || this.carga[a] > 0) && a !== this.arma) { this.arma = a; this.avisar('arma', { arma: a }); }
  }

  armar(dt, e) {
    if (e.escolher) this.selecionar(e.escolher);
    if (e.trocar) {
      let i = ORDEM.indexOf(this.arma);
      do { i = (i + 1) % ORDEM.length; } while (ORDEM[i] !== 'pulso' && this.carga[ORDEM[i]] <= 0);
      this.selecionar(ORDEM[i]);
    }
    this.mirar();
    this.espera -= dt;
    if (!e.fogo || this.espera > 0) return;
    const a = ARMAS[this.arma], n = this.nave;
    this.espera = a.cadencia;
    const alvo = this.objetos.find((o) => o.id === this.alvo);
    const atirar = (ox, oy, dx, dy, extra = {}) => {
      this.tiros.push({ id: this.proximoId++, tipo: this.arma, x: n.x + ox, y: n.y + oy, z: -2.4, vx: dx, vy: dy, vz: -a.vel, dano: a.dano, vida: 1.7, batidos: [], ...extra });
      this.placar.disparos++;
    };
    const rumo = (ox, oy, abre = 0) => {
      if (!alvo) return [abre, 0];
      const tempo = Math.max(0.05, -alvo.z / (a.vel + VELOCIDADE * 0.6));
      return [(alvo.x + (alvo.vx || 0) * tempo - n.x - ox) / tempo * 0.94 + abre, ((alvo.ym ?? alvo.y) - n.y - oy) / tempo * 0.94];
    };
    if (this.arma === 'pulso') for (const s of [-1, 1]) atirar(s * 1.09, -0.09, ...rumo(s * 1.09, -0.09));
    else if (this.arma === 'leque') for (let i = -2; i <= 2; i++) atirar(i * 0.45, -0.2, ...rumo(i * 0.45, -0.2, i * 11));
    else if (this.arma === 'lanca') atirar(0, -0.35, ...rumo(0, -0.35), { perfura: true });
    else for (let i = 0; i < 4; i++) atirar((i % 2 ? 1 : -1) * (1 + (i >> 1) * 0.5), -0.3, (i % 2 ? 1 : -1) * 16, i < 2 ? 10 : -7, { guiado: true, vida: 2.6 });
    this.avisar('tiro', { arma: this.arma });
    if (this.arma !== 'pulso' && --this.carga[this.arma] <= 0) {
      this.avisar('vazia', { arma: this.arma });
      this.arma = ORDEM.slice().reverse().find((k) => this.carga[k] > 0) || 'pulso';
    }
  }

  // Assistência leve: escolhe o alvo destrutível mais alinhado, sem tirar o voo do jogador.
  mirar() {
    const n = this.nave;
    let melhor = null, nota = 0.105;
    for (const o of this.objetos) {
      if (!o.hp || o.z > -8 || o.z < -190) continue;
      const ang = Math.hypot(o.x - n.x, (o.ym ?? o.y) - n.y) / (-o.z + 14) * (o.tipo === 'rocha' ? 1.25 : 0.8);
      if (ang < nota) { nota = ang; melhor = o; }
    }
    this.alvo = melhor ? melhor.id : null;
  }

  nascer(r) {
    const o = { id: this.proximoId++, tipo: r.tipo, x: r.x, y: r.y, z: r.T ? -(r.T - this.t) * VELOCIDADE : -230, vx: 0, vy: 0, t: 0 };
    if (r.tipo === 'rocha') Object.assign(o, { raio: r.raio, hp: Math.ceil(r.raio * 1.5), variante: r.variante, giro: r.giro });
    else if (r.tipo === 'coluna') Object.assign(o, { raio: r.raio, topo: r.y, y: r.y });
    else if (r.tipo === 'item') Object.assign(o, { item: r.item, raio: 1 });
    else if (r.tipo === 'mutuca') Object.assign(o, { raio: 1.25, hp: 3, x0: r.x, y0: r.y, tiroEm: 2.1 });
    else if (r.tipo === 'carranca') Object.assign(o, { raio: 4, hp: 80, hpMax: 80, x0: r.x, y0: r.y, tiroEm: 2.6, rajada: 0 });
    this.objetos.push(o);
    if (r.tipo === 'carranca') this.avisar('chefe');
  }

  moverObjetos(dt) {
    const n = this.nave;
    for (const o of this.objetos) {
      o.t += dt;
      const antes = o.z;
      if (o.tipo === 'mutuca') this.moverMutuca(o, dt);
      else if (o.tipo === 'carranca') this.moverCarranca(o, dt);
      else if (o.tipo === 'orbe') { o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; }
      else o.z += VELOCIDADE * dt;
      if (o.fora) continue;
      if (o.tipo === 'item') this.checarItem(o);
      else if (PERIGOS.has(o.tipo)) this.checarPerigo(o, antes, n);
      if (o.z > 26) o.fora = true;
    }
  }

  moverMutuca(o, dt) {
    const px = o.x;
    if (o.t < 1.5) { const k = 1 - (1 - o.t / 1.5) ** 3; o.z = -230 + 168 * k; }
    else if (o.t < 7) o.z = -62 + Math.sin(o.t * 1.3) * 5;
    else { o.z += (70 + (o.t - 7) * 60) * dt; o.y0 += 11 * dt; }
    o.x = limitar(o.x0 + Math.sin(o.t * 1.5 + o.x0) * 3.6, -11, 11);
    o.y = o.y0 + Math.sin(o.t * 2.2) * 1.1;
    o.vx = (o.x - px) / dt;
    if (o.t > o.tiroEm && o.t < 6.8) { o.tiroEm = o.t + 1.7; this.disparar(o, 0, 0); }
  }

  moverCarranca(o, dt) {
    const px = o.x;
    if (o.t < 2.4) { const k = 1 - (1 - o.t / 2.4) ** 3; o.z = -230 + 152 * k; }
    else if (this.t < DURACAO - 1.6) o.z = -78 + Math.sin(o.t * 0.7) * 6;
    else o.z -= 60 * dt;
    o.x = Math.sin(o.t * 0.75) * 6.2;
    o.y = o.y0 + Math.sin(o.t * 1.1) * 1.4;
    o.vx = (o.x - px) / dt;
    if (o.t > o.tiroEm && this.t < DURACAO - 1.4) {
      o.tiroEm = o.t + (o.hp < o.hpMax / 2 ? 1.15 : 1.5);
      const abre = o.rajada++ % 2 ? [-7, 0, 7] : [-3.5, 3.5];
      for (const a of abre) this.disparar(o, a, 0);
    }
  }

  disparar(o, abreX, abreY) {
    const n = this.nave, tempo = 1.25, z = o.z + 2;
    const vz = -z / tempo;
    this.objetos.push({
      id: this.proximoId++, tipo: 'orbe', raio: 0.45, x: o.x, y: o.y - 0.2, z, t: 0,
      vx: (n.x + abreX - o.x) / tempo, vy: (n.y + abreY - o.y + 0.2) / tempo, vz,
    });
    this.avisar('orbe', { x: o.x, y: o.y, z: o.z });
  }

  checarItem(o) {
    const n = this.nave;
    if (o.z > -26 && o.z < 3) {
      const d = Math.hypot(o.x - n.x, o.y - n.y);
      if (d < 3.6) { o.x += (n.x - o.x) * 0.12; o.y += (n.y - o.y) * 0.12; }
      if (o.z > -2.6 && d < 2.7) { o.fora = true; this.coletar(o); }
    }
  }

  coletar(o) {
    this.placar.itens++;
    this.somar(100, o, false);
    if (o.item === 'reparo') this.integridade = Math.min(100, this.integridade + 30);
    else if (o.item === 'escudo') this.escudo = 2;
    else { this.carga[o.item] = ARMAS[o.item].carga; this.arma = o.item; }
    this.avisar('item', { item: o.item, x: o.x, y: o.y, z: o.z });
  }

  checarPerigo(o, antes, n) {
    const fundo = o.tipo === 'rocha' ? o.raio + 1.2 : o.tipo === 'coluna' ? o.raio + 1 : 0.9;
    if (!o.bateu && o.z > -fundo && o.z < fundo + 0.6 && encosta(o, n.x, n.y, -0.12)) {
      o.bateu = true;
      if (o.tipo === 'orbe') {
        o.fora = true;
        if (n.giro > 0) { this.somar(30, o); this.avisar('desvio', { x: o.x, y: o.y, z: 0 }); return; }
      }
      this.ferir({ rocha: 14, coluna: 18, cerca: 14, portal: 11, orbe: 7 }[o.tipo], o);
      if (o.tipo === 'rocha') { o.fora = true; this.avisar('explosao', { x: o.x, y: o.y, z: o.z, raio: o.raio, de: 'rocha' }); }
    }
    if (antes < 0 && o.z >= 0 && !o.passou) {
      o.passou = true;
      if (o.tipo === 'portal' && Math.hypot(o.x - n.x, o.y - n.y) <= 2.95) {
        this.placar.portais++;
        this.avisar('portal', { id: o.id, x: o.x, y: o.y, ganho: this.somar(200, o) });
      }
    }
    if (!o.bateu && !o.rasou && o.z > fundo + 0.6 && (o.tipo === 'rocha' || o.tipo === 'coluna')) {
      o.rasou = true;
      if (encosta(o, n.x, n.y, 0.75)) { this.placar.rasantes++; this.avisar('rasante', { x: n.x, y: n.y, ganho: this.somar(25, o, false) }); }
    }
  }

  ferir(valor, o) {
    if (this.nave.protegida > 0) return;
    this.nave.protegida = 0.9;
    this.cadeia = 1; this.cadeiaT = 0;
    const lado = Math.sign(o.x - this.nave.x) || 1;
    if (this.escudo > 0) { this.escudo--; this.avisar('escudo', { lado }); return; }
    this.placar.danos++;
    this.integridade = Math.max(0, this.integridade - valor);
    this.avisar('dano', { valor, lado, de: o.tipo });
    if (this.integridade <= 0) { this.fase = 'derrota'; this.avisar('derrota', { x: this.nave.x, y: this.nave.y }); }
  }

  somar(valor, o, encadeia = true) {
    const ganho = encadeia ? valor * this.cadeia : valor;
    this.pontos += ganho;
    if (encadeia) { this.cadeia = Math.min(5, this.cadeia + 1); this.cadeiaT = 3.2; }
    return ganho;
  }

  moverTiros(dt) {
    for (const s of this.tiros) {
      s.vida -= dt;
      if (s.guiado) this.guiar(s, dt);
      const antes = s.z;
      s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
      if (s.vida <= 0 || s.z < -250 || s.z > 4) { s.fora = true; continue; }
      for (const o of this.objetos) {
        if (o.fora || o.tipo === 'item' || o.tipo === 'orbe' || o.tipo === 'portal' || s.batidos.includes(o.id)) continue;
        const prof = (o.raio || 0.4) + 1;
        if (s.z - prof > o.z + 2 || antes + prof < o.z - 2) continue;
        if (o.tipo === 'coluna') { if (Math.abs(o.x - s.x) > o.raio * 0.85 || s.y > o.topo) continue; }
        else if (o.tipo === 'cerca') continue;
        else if (Math.hypot(o.x - s.x, o.y - s.y) > o.raio + (s.tipo === 'lanca' ? 0.9 : 0.45)) continue;
        s.batidos.push(o.id);
        if (o.hp) this.acertar(o, s);
        else this.avisar('faisca', { x: s.x, y: s.y, z: o.z + o.raio, arma: s.tipo });
        if (!s.perfura || o.tipo === 'coluna') { s.fora = true; break; }
      }
    }
  }

  guiar(s, dt) {
    let alvo = this.objetos.find((o) => o.id === s.alvo && !o.fora);
    if (!alvo) {
      const usados = this.tiros.filter((q) => q.guiado && q !== s).map((q) => q.alvo);
      const peso = (o) => Math.hypot(o.x - s.x, o.y - s.y) * 2 - o.z * 0.4 + (o.tipo === 'rocha' ? 24 : 0) + (usados.includes(o.id) && o.tipo !== 'carranca' ? 60 : 0);
      alvo = this.objetos.filter((o) => o.hp && o.z < s.z - 4 && o.z > -170).sort((a, b) => peso(a) - peso(b))[0];
      s.alvo = alvo?.id;
    }
    if (!alvo) return;
    const tempo = Math.max(0.12, (s.z - alvo.z) / (-s.vz + (alvo.tipo === 'rocha' ? VELOCIDADE : 0)));
    const k = 1 - Math.exp(-dt * 7);
    s.vx += ((alvo.x - s.x) / tempo - s.vx) * k;
    s.vy += ((alvo.y - s.y) / tempo - s.vy) * k;
  }

  acertar(o, s) {
    o.hp -= s.dano; o.ferido = this.t;
    this.placar.acertos++;
    if (o.hp > 0) { this.avisar('faisca', { x: s.x, y: s.y, z: o.z + o.raio * 0.8, arma: s.tipo }); return; }
    o.hp = 0; o.fora = true;
    this.placar.abatidos++;
    const ganho = this.somar({ rocha: 50, mutuca: 150, carranca: 1500 }[o.tipo], o);
    this.avisar('explosao', { x: o.x, y: o.y, z: o.z, raio: o.raio, de: o.tipo, ganho });
  }

  // Sonar: projeta cada objeto até z = 0 e responde se o casco bate mantendo a posição atual.
  analisar() {
    const n = this.nave, contatos = [];
    let pior = null;
    for (const o of this.objetos) {
      if (o.z < -ALCANCE_SONAR || o.z > 4) continue;
      const vz = o.tipo === 'orbe' ? o.vz : VELOCIDADE;
      const parado = o.tipo === 'mutuca' || o.tipo === 'carranca';
      const ttc = parado ? Infinity : Math.max(0, -o.z / vz);
      const px = o.tipo === 'orbe' ? o.x + o.vx * ttc : o.x, py = o.tipo === 'orbe' ? o.y + o.vy * ttc : o.y;
      const risco = PERIGOS.has(o.tipo) && !o.bateu && o.z < 1 && encosta(o, n.x, n.y, 0.22, px, py);
      const c = { id: o.id, tipo: o.tipo, item: o.item, x: o.x, y: o.y, z: o.z, px, py, dx: o.x - n.x, dy: (o.tipo === 'coluna' ? Math.min(o.topo, n.y) : o.y) - n.y, dist: -o.z, raio: o.raio || 3.3, ttc, risco, o };
      contatos.push(c);
      if (risco && (!pior || ttc < pior.ttc)) pior = c;
    }
    const nivel = !pior ? 0 : pior.ttc < 0.95 ? 2 : pior.ttc < 2.1 ? 1 : 0;
    return { contatos, nivel, ttc: pior?.ttc ?? null, ameaca: nivel ? pior.id : null, fuga: nivel ? this.fuga(contatos, pior) : null };
  }

  fuga(contatos, pior) {
    const n = this.nave;
    const perto = contatos.filter((c) => PERIGOS.has(c.tipo) && !c.o.bateu && c.ttc < pior.ttc + 0.45);
    let melhor = null;
    for (const [nome, sx, sy] of [['esquerda', -1, 0], ['direita', 1, 0], ['suba', 0, 1], ['desça', 0, -1]]) {
      for (let d = 0.6; d <= 9; d += 0.6) {
        const x = n.x + sx * d, y = n.y + sy * d;
        if (Math.abs(x) > LIMITES.x || y < LIMITES.baixo || y > LIMITES.alto) break;
        if (perto.some((c) => encosta(c.o, x, y, 0.3, c.px, c.py))) continue;
        const custo = d * (sy ? 1.25 : 1);
        if (!melhor || custo < melhor.custo) melhor = { nome, custo, x, y };
        break;
      }
    }
    return melhor;
  }
}

export function patente(p) {
  if (p.fase === 'derrota') return 'Recruta em recuperação';
  if (p.pontos >= 26000) return 'Lenda do cânion';
  if (p.pontos >= 17000) return 'Ás de rapina';
  if (p.pontos >= 8000) return 'Piloto de travessia';
  return 'Planador estreante';
}
