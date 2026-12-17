import test from 'node:test';
import assert from 'node:assert/strict';
import { ajustarTaxa, medirVoo, usarQuest2, textoMedicao } from '../navinha/quest.js';

test('Quest 2 detectado, perfil manual e retorno para tela', () => {
  assert.equal(usarQuest2('', 'Android; Quest 2) OculusBrowser'), true);
  assert.equal(usarQuest2('?quest=0', 'Quest 2'), false);
  assert.equal(usarQuest2('?quest=2', 'Desktop'), true);
  assert.equal(usarQuest2('', 'Quest 3'), false);
  assert.equal(usarQuest2('', 'Quest 20'), false);
});

test('solicita 72 Hz somente quando o visor anuncia a frequência', async () => {
  const pedidos = [];
  const s = { updateTargetFrameRate: async n => pedidos.push(n) };
  await ajustarTaxa(s);
  await ajustarTaxa({ ...s, supportedFrameRates: [90] });
  await ajustarTaxa({ ...s, supportedFrameRates: Float32Array.of(72, 90) });
  assert.deepEqual(pedidos, [72]);
});

test('uma recusa à mudança de Hz não interrompe o voo', async () => {
  await ajustarTaxa({ supportedFrameRates:[72], async updateTargetFrameRate() { throw new Error('recusa'); } });
});

test('pausa e telas de apresentação não entram nos intervalos de voo', () => {
  const m = medirVoo();
  m.quadro(0, false);
  m.quadro(8000, true);
  assert.equal(m.resultado(), null);
  for (let i=1; i<=72; i++) m.quadro(8000+i*1000/72, true);
  m.quadro(9010, false);
  m.quadro(50000, true);
  for (let i=1; i<=72; i++) m.quadro(50000+i*1000/72, true);
  assert.deepEqual(m.resultado(), { intervalos:144, fps:72, segundos:2, p95:13.9 });
});

test('P95 por posição na distribuição e FPS pelo tempo total, incluindo atrasos', () => {
  const m = medirVoo();
  for (let i=0; i<=19; i++) m.quadro(i*10, true);
  m.quadro(400, true);
  assert.deepEqual(m.resultado(), { intervalos:20, fps:50, segundos:0.4, p95:10 });
  m.quadro(610, true);
  assert.equal(m.resultado().p95,210);
  assert.match(textoMedicao({...m.resultado(), modo:'VR', hz:90}), /VR · 90 Hz/);
});

test('visor sem leitura de Hz e ausência de jogo não inventam taxas', () => {
  assert.doesNotMatch(textoMedicao(null), /Hz|FPS/);
  assert.doesNotMatch(textoMedicao({modo:'AR', segundos:1, fps:70, p95:14}), /Hz/);
});
