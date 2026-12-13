import test from 'node:test';
import assert from 'node:assert/strict';
import { Mission } from '../src/mission.js';
import { Campaign } from '../src/sim/campaign.js';
import { LEVELS } from '../src/sim/levels.js';
import { panelModel } from '../src/sim/screen.js';

function flight() {
  const mission = new Mission();
  const campaign = new Campaign();
  return {
    mission,
    begin: () => campaign.begin(mission),
    finish(state, score) {
      mission.state = state;
      mission.score = score;
      campaign.settle(mission);
    },
    panel: mode => panelModel(campaign, mission, mode),
  };
}

test('a cabine apresenta o painel da primeira fase em jogo', () => {
  const game = flight();
  game.begin();
  game.mission.score = 150;
  assert.deepEqual(game.panel('screen'), {
    title: 'PATRULHA ORBITAL ◆ CINTURÃO DE CÉRBERO',
    line: 'Atravesse o setor',
    hint: 'C · alternar cabine / externa',
    score: 150,
    countdown: 45,
  });
});

test('em VR a fase 2 soma os pontos guardados e arredonda o tempo restante', () => {
  const game = flight();
  game.begin();
  game.finish('won', 300);
  game.begin();
  game.mission.score = 100;
  game.mission.elapsed = 12.3;
  assert.deepEqual(game.panel('vr'), {
    title: 'PATRULHA ORBITAL ◆ MARÉ DE TÁRTARO',
    line: 'Atravesse o setor',
    hint: 'Analógico · mover   Gatilho · atirar   A · câmera',
    score: 400,
    countdown: 48,
  });
});

test('em AR a dica em jogo indica movimento e tiro', () => {
  const game = flight();
  game.begin();
  assert.equal(game.panel('ar')?.hint, 'Analógico · mover   Gatilho · atirar');
});

test('o painel indica uma missão pausada', () => {
  const game = flight();
  game.begin();
  game.mission.state = 'paused';
  assert.equal(game.panel('screen')?.line, 'Pausado');
});

test('a campanha nova apresenta o treino de voo com zero pontos', () => {
  const panel = flight().panel('screen');
  assert.equal(panel?.line, 'Treino de voo');
  assert.equal(panel.score, 0);
});

test('ao vencer a fase 1 em VR o painel identifica o setor concluído', () => {
  const game = flight();
  game.begin();
  game.finish('won', 300);
  const panel = game.panel('vr');
  assert.equal(panel?.line, 'Setor livre');
  assert.equal(panel.title, 'PATRULHA ORBITAL ◆ CINTURÃO DE CÉRBERO');
  assert.equal(panel.hint, 'Gatilho para a próxima fase');
  assert.equal(panel.score, 300);
});

test('na tela a dica entre fases orienta a voltar ao menu', () => {
  const game = flight();
  game.begin();
  game.finish('won', 300);
  assert.equal(game.panel('screen')?.hint, 'Volte ao menu para continuar');
});

test('a derrota na fase 2 em VR exibe os pontos guardados e oferece repetir', () => {
  const game = flight();
  game.begin();
  game.finish('won', 300);
  game.begin();
  game.finish('lost', 100);
  const panel = game.panel('vr');
  assert.equal(panel?.line, 'Escudo esgotado');
  assert.equal(panel.hint, 'Gatilho para repetir a fase');
  assert.equal(panel.score, 300);
});

test('a campanha concluída em AR oferece jogar de novo e exibe o total', () => {
  const game = flight();
  for (const score of [300, 400, 500]) {
    game.begin();
    game.finish('won', score);
  }
  const panel = game.panel('ar');
  assert.equal(panel?.line, 'Campanha concluída');
  assert.equal(panel.hint, 'Gatilho para jogar de novo');
  assert.equal(panel.score, 1200);
});

test('depois da duração da fase a contagem fica em zero', () => {
  const game = flight();
  game.begin();
  game.mission.elapsed = game.mission.duration + 2;
  assert.equal(game.panel('screen')?.countdown, 0);
});

test('uma missão nova usa o próprio objeto da primeira fase', () => {
  assert.strictEqual(new Mission().level, LEVELS[0]);
});

test('a fase inicial da missão tem o id e o nome de Cérbero', () => {
  const { id, name } = new Mission().level;
  assert.deepEqual([id, name], ['cerbero', 'Cinturão de Cérbero']);
});
