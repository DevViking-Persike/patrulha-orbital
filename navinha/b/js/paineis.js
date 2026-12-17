// Telas de bordo. As mesmas imagens servem à cabine, à câmera externa e ao VR/AR.
import { ARMAS, ORDEM, ITENS, CASCO, DURACAO, patente } from './regras.js';
import { icone } from './objetos.js';

const F = '"Avenir Next Condensed","Roboto Condensed","Arial Narrow",sans-serif';
const K = { fundo: '#120e10', linha: '#3d3033', texto: '#f3e7d2', fraco: '#b8a594', laranja: '#ff8a3c', verde: '#58d6b8', alerta: '#ffc04d', perigo: '#ff5238' };
export const num = (v, c = 0) => v.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
const letra = (x, t, px, py, tam, cor, peso = 600, alinha = 'left') => { x.font = `${peso} ${tam}px ${F}`; x.fillStyle = cor; x.textAlign = alinha; x.textBaseline = 'middle'; x.fillText(t, px, py); };
const bloco = (x, a, b, w, h, r, cor) => { x.fillStyle = cor; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
function moldura(x, w, h) { x.clearRect(0, 0, w, h); bloco(x, 0, 0, w, h, 22, K.fundo); }

const SETA = { esquerda: Math.PI, direita: 0, suba: -Math.PI / 2, 'desça': Math.PI / 2 };
export const ORDEM_FUGA = { esquerda: 'VÁ À ESQUERDA', direita: 'VÁ À DIREITA', suba: 'SUBA', 'desça': 'DESÇA' };
function seta(x, cx, cy, r, ang, cor) {
  x.save(); x.translate(cx, cy); x.rotate(ang); x.fillStyle = cor;
  x.beginPath(); x.moveTo(r, 0); x.lineTo(0, -r); x.lineTo(0, -r * 0.42); x.lineTo(-r, -r * 0.42); x.lineTo(-r, r * 0.42); x.lineTo(0, r * 0.42); x.lineTo(0, r); x.fill(); x.restore();
}

// 640 x 480. Visto de cima: a nave fica embaixo e o que vem pela frente desce até ela.
export function desenharSonar(x, p, t) {
  const W = 640, H = 480, s = p.sonar, cx = 320, base = 372, alto = 306, ex = 23;
  moldura(x, W, H);
  const cor = s.nivel === 2 ? K.perigo : s.nivel === 1 ? K.alerta : K.verde;
  const py = (d) => base - (Math.max(0, d) / 130) ** 0.8 * alto;
  x.save(); x.beginPath(); x.roundRect(14, 14, W - 28, 366, 14); x.clip();
  x.fillStyle = '#0c1413'; x.fillRect(0, 0, W, H);
  // Faixa que a nave ocupa se mantiver a rota.
  const g = x.createLinearGradient(0, base, 0, 40);
  g.addColorStop(0, s.nivel === 2 ? 'rgba(255,82,56,.55)' : s.nivel === 1 ? 'rgba(255,192,77,.4)' : 'rgba(88,214,184,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(cx - CASCO.x * ex, 14, CASCO.x * 2 * ex, base);
  x.strokeStyle = 'rgba(88,214,184,.28)'; x.lineWidth = 2;
  for (const d of [30, 60, 90, 120]) { const r = base - py(d); x.beginPath(); x.ellipse(cx, base, r * 1.28, r, 0, Math.PI, 0); x.stroke(); letra(x, d + ' m', cx + 8, py(d) + 15, 20, 'rgba(160,226,210,.75)'); }
  for (const a of [-0.9, -0.45, 0.45, 0.9]) { x.beginPath(); x.moveTo(cx, base); x.lineTo(cx + Math.sin(a) * 460, base - Math.cos(a) * 400); x.stroke(); }
  const onda = (t * 0.75) % 1, r = onda * alto;
  x.strokeStyle = `rgba(140,255,224,${0.75 * (1 - onda)})`; x.lineWidth = 5; x.beginPath(); x.ellipse(cx, base, r * 1.28, r, 0, Math.PI, 0); x.stroke();
  // Paredes do corredor.
  x.fillStyle = 'rgba(201,130,90,.35)';
  x.fillRect(0, 0, cx - (9.5 + p.nave.x + CASCO.x) * ex, H); x.fillRect(cx + (9.5 - p.nave.x + CASCO.x) * ex, 0, W, H);
  for (const c of [...s.contatos].sort((a, b) => b.dist - a.dist)) {
    const a = cx + c.dx * ex, b = py(c.dist), k = c.risco ? (s.nivel === 2 ? K.perigo : K.alerta) : null;
    x.globalAlpha = 0.45 + 0.55 * (1 - Math.min(1, c.dist / 130));
    if (c.tipo === 'item') { x.globalAlpha = 1; x.fillStyle = K.fundo; x.beginPath(); x.arc(a, b, 24, 0, 7); x.fill(); x.lineWidth = 4; x.strokeStyle = ITENS[c.item].cor; x.stroke(); icone(x, c.item, a, b, 15, ITENS[c.item].cor); }
    else if (c.tipo === 'cerca') { x.fillStyle = k || '#c9825a'; x.fillRect(20, b - 5, W - 40, 10); }
    else if (c.tipo === 'portal') { x.strokeStyle = k || K.verde; x.lineWidth = 9; for (const l of [-1, 1]) { x.beginPath(); x.moveTo(a + l * 2.95 * ex, b); x.lineTo(a + l * 4.7 * ex, b); x.stroke(); } }
    else if (c.tipo === 'mutuca' || c.tipo === 'carranca') { const q = c.tipo === 'carranca' ? 34 : 15; x.fillStyle = '#ff7aa0'; x.beginPath(); x.moveTo(a, b + q); x.lineTo(a + q, b - q * 0.7); x.lineTo(a - q, b - q * 0.7); x.fill(); }
    else if (c.tipo === 'orbe') { x.fillStyle = k || '#ff9a5c'; x.beginPath(); x.arc(a, b, 9, 0, 7); x.fill(); }
    else { x.beginPath(); x.ellipse(a, b, Math.max(13, c.raio * ex), Math.max(11, c.raio * ex * 0.7), 0, 0, 7); x.fillStyle = k || 'rgba(201,130,90,.5)'; x.fill(); x.lineWidth = 3; x.strokeStyle = k ? '#fff' : '#c9825a'; x.stroke(); }
    x.globalAlpha = 1;
    if (c.id === s.ameaca) { x.strokeStyle = '#fff'; x.lineWidth = 4; const q = 36; for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { x.beginPath(); x.moveTo(a + i * q, b + j * (q - 14)); x.lineTo(a + i * q, b + j * q); x.lineTo(a + i * (q - 14), b + j * q); x.stroke(); } }
  }
  x.fillStyle = K.texto; x.beginPath(); x.moveTo(cx, base - 24); x.lineTo(cx + CASCO.x * ex, base + 4); x.lineTo(cx, base - 4); x.lineTo(cx - CASCO.x * ex, base + 4); x.fill();
  x.restore();
  letra(x, 'SONAR', 32, 42, 32, K.texto, 700);
  bloco(x, 14, 390, W - 28, 76, 14, s.nivel ? cor : '#17342e');
  const tinta = s.nivel ? '#1a0d0a' : K.verde;
  if (!s.nivel) letra(x, 'ROTA LIVRE', cx, 429, 42, tinta, 700, 'center');
  else {
    const f = s.fuga;
    letra(x, (s.nivel === 2 ? 'VAI BATER ' : 'ATENÇÃO ') + num(s.ttc, 1) + ' s', 34, 429, 40, tinta, 700);
    if (f) { seta(x, 402, 429, 24, SETA[f.nome], tinta); letra(x, f.nome.toUpperCase(), 440, 429, 38, tinta, 700); }
  }
}

// 640 x 480. Arsenal, cargas e proteção.
export function desenharArmas(x, p, xr = false) {
  const W = 640, H = 480;
  moldura(x, W, H);
  letra(x, 'EQUIPAMENTO', 32, 42, 32, K.texto, 700);
  letra(x, xr ? 'B ou Y troca' : 'Q troca', W - 32, 42, 26, K.fraco, 600, 'right');
  ORDEM.forEach((k, i) => {
    const a = ARMAS[k], y = 72 + i * 79, ativa = p.arma === k, c = p.carga[k], tem = k === 'pulso' || c > 0;
    bloco(x, 14, y, W - 28, 72, 12, ativa ? a.cor : '#1f181b');
    const tinta = ativa ? '#1a1012' : tem ? K.texto : '#93817a';
    letra(x, String(i + 1), 38, y + 37, 32, tinta, 700, 'center');
    icone(x, k, 88, y + 36, 25, ativa ? '#1a1012' : tem ? a.cor : '#7b6a64');
    letra(x, a.nome, 132, y + 25, 34, tinta, 700);
    letra(x, tem ? a.nota : 'pegue no percurso', 132, y + 54, 24, ativa ? '#33211b' : K.fraco, 600);
    if (k === 'pulso') letra(x, '∞', W - 40, y + 37, 52, tinta, 600, 'right');
    else {
      letra(x, tem ? String(c) : 'vazio', W - 40, y + 27, tem ? 38 : 28, tinta, 700, 'right');
      bloco(x, W - 190, y + 50, 150, 10, 5, ativa ? 'rgba(26,16,18,.28)' : '#34282b');
      if (tem) bloco(x, W - 190, y + 50, 150 * (c / a.carga), 10, 5, ativa ? '#1a1012' : a.cor);
    }
  });
  letra(x, 'ESCUDO', 32, 432, 28, p.escudo ? '#9ccdff' : K.fraco, 700);
  for (let i = 0; i < 2; i++) { x.lineWidth = 4; x.strokeStyle = '#6fb7ff'; x.beginPath(); x.roundRect(134 + i * 50, 416, 40, 32, 8); if (i < p.escudo) { x.fillStyle = '#6fb7ff'; x.fill(); } x.stroke(); }
  const pronto = p.nave.recarga <= 0;
  letra(x, 'GIRO', 340, 432, 28, pronto ? K.texto : K.fraco, 700);
  bloco(x, 408, 418, 198, 28, 8, '#34282b'); bloco(x, 408, 418, Math.max(16, 198 * (1 - p.nave.recarga / 2.2)), 28, 8, pronto ? K.verde : '#8f7a6c');
}

// 900 x 300. Missão, pontos e integridade para a cabine e o VR.
export function desenharEstado(x, p) {
  const W = 900, H = 300;
  moldura(x, W, H);
  letra(x, 'PONTOS', 36, 44, 30, K.fraco); letra(x, num(p.pontos), 36, 98, 70, K.texto, 700);
  letra(x, 'RESTAM', W - 36, 44, 30, K.fraco, 600, 'right'); letra(x, num(Math.ceil(p.restante)) + ' s', W - 36, 98, 70, K.texto, 700, 'right');
  if (p.cadeia > 1) { bloco(x, W / 2 - 56, 48, 112, 62, 14, K.laranja); letra(x, '×' + p.cadeia, W / 2, 80, 48, '#1a0d0a', 700, 'center'); }
  letra(x, 'PERCURSO', 36, 172, 30, K.fraco); bloco(x, 230, 160, W - 266, 24, 12, '#34282b'); bloco(x, 230, 160, Math.max(24, (W - 266) * p.progresso), 24, 12, K.verde);
  x.fillStyle = K.alerta; x.fillRect(230 + (W - 266) * (31.8 / DURACAO), 152, 6, 40);
  const i = Math.round(p.integridade), c = i > 55 ? K.verde : i > 28 ? K.alerta : K.perigo;
  letra(x, 'CASCO', 36, 242, 30, K.fraco);
  for (let k = 0; k < 10; k++) bloco(x, 230 + k * 50, 220, 42, 44, 6, i > k * 10 ? c : '#34282b');
  letra(x, i + '%', W - 36, 243, 56, c, 700, 'right');
}

// 1024 x 640. Aviso flutuante do VR/AR.
export function desenharAviso(x, estado, p) {
  const W = 1024, H = 640;
  moldura(x, W, H); bloco(x, 0, 0, W, 14, 7, K.laranja);
  const linha = (a, b, y) => { letra(x, a, 70, y, 38, K.laranja, 700); letra(x, b, 420, y, 38, K.texto); };
  if (estado === 'apresentacao' || estado === 'pausado') {
    letra(x, estado === 'pausado' ? 'PAUSADO' : 'CARCARÁ', 70, 104, 104, K.texto, 700);
    letra(x, estado === 'pausado' ? 'Gatilho retoma a travessia' : 'Aperte o gatilho para partir', 70, 190, 42, K.alerta);
    linha('Alavanca', 'pilotar', 282); linha('Gatilho', 'disparar', 338); linha('Aperto lateral', 'girar e desviar', 394);
    linha('A ou X', 'trocar a câmera', 450); linha('B ou Y', 'trocar a arma', 506); linha('Clique na alavanca', 'pausar', 562);
  } else {
    const v = p.fase === 'vitoria';
    letra(x, v ? 'TRAVESSIA CUMPRIDA' : 'NAVE PERDIDA', 70, 100, 84, v ? K.verde : K.perigo, 700);
    letra(x, patente(p), 70, 180, 42, K.alerta);
    linha('Pontos', num(p.pontos), 280); linha('Casco', Math.round(p.integridade) + '%', 336); linha('Abatidos', String(p.placar.abatidos), 392); linha('Cápsulas', p.placar.itens + ' de 6', 448);
    letra(x, 'Gatilho voa de novo', 70, 552, 46, K.texto, 700);
  }
}
