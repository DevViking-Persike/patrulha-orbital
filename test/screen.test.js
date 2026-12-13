import test from 'node:test';
import assert from 'node:assert/strict';
import { Mission } from '../src/mission.js';
import { Campaign } from '../src/sim/campaign.js';
import { LEVELS } from '../src/sim/levels.js';
import { clockText, missionLabel, screenModel } from '../src/sim/screen.js';

for (const [seconds, expected] of [[45, '00:45'], [75, '01:15'], [59.2, '01:00'], [0.4, '00:01']]) {
  test(`clockText(${seconds}) mostra ${expected}`, () => {
    assert.equal(clockText(seconds), expected);
  });
}

test('o relógio mostra zero para tempo zero ou negativo', () => {
  assert.deepEqual([clockText(0), clockText(-3)], ['00:00', '00:00']);
});

test('o rótulo da segunda missão usa dois dígitos', () => {
  assert.equal(missionLabel(LEVELS[1]), 'MISSÃO 02');
});

const opening = {
  eyebrow: 'MISSÃO 01 ◆ CINTURÃO DE CÉRBERO',
  title: null,
  description: null,
  action: 'Iniciar missão',
};

function playSector(campaign, mission, state, score) {
  campaign.begin(mission);
  mission.state = state;
  mission.score = score;
  campaign.settle(mission);
}

test('uma campanha nova mantém o título e a descrição de abertura', () => {
  assert.deepEqual(screenModel(new Campaign(), new Mission()), opening);
});

test('a pausa na fase 2 identifica o setor e oferece continuar', () => {
  const campaign = new Campaign();
  const mission = new Mission();
  playSector(campaign, mission, 'won', 300);
  campaign.begin(mission);
  mission.state = 'paused';
  assert.deepEqual(screenModel(campaign, mission), {
    eyebrow: 'MISSÃO 02 ◆ MARÉ DE TÁRTARO',
    title: 'Pausado',
    description: 'Pressione Esc ou continue quando estiver pronto.',
    action: 'Continuar',
  });
});

test('vencer a fase 1 mostra os pontos e o próximo setor', () => {
  const campaign = new Campaign();
  const mission = new Mission();
  playSector(campaign, mission, 'won', 300);
  assert.deepEqual(screenModel(campaign, mission), {
    eyebrow: 'MISSÃO 01 CONCLUÍDA',
    title: 'Setor livre',
    description: 'Pontuação: 300. Próximo setor: Maré de Tártaro.',
    action: 'Próxima fase',
  });
});

test('perder a fase 2 mostra os pontos guardados e oferece repetir', () => {
  const campaign = new Campaign();
  const mission = new Mission();
  playSector(campaign, mission, 'won', 300);
  playSector(campaign, mission, 'lost', 200);
  assert.deepEqual(screenModel(campaign, mission), {
    eyebrow: 'MISSÃO 02 INTERROMPIDA',
    title: 'Escudo esgotado',
    description: 'Pontuação da campanha: 300. Tente o setor de novo.',
    action: 'Repetir fase',
  });
});

test('vencer os três setores mostra o total da campanha', () => {
  const campaign = new Campaign();
  const mission = new Mission();
  for (const score of [300, 400, 500]) playSector(campaign, mission, 'won', score);
  assert.deepEqual(screenModel(campaign, mission), {
    eyebrow: 'TRÊS SETORES LIVRES',
    title: 'Campanha concluída',
    description: 'Pontuação final: 1200.',
    action: 'Jogar de novo',
  });
});

test('reiniciar após a derrota na fase 2 recupera os textos de abertura', () => {
  const campaign = new Campaign();
  const mission = new Mission();
  playSector(campaign, mission, 'won', 300);
  playSector(campaign, mission, 'lost', 200);
  campaign.restart(mission);
  assert.deepEqual(screenModel(campaign, mission), opening);
});
