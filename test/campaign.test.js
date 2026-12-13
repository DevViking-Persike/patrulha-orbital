import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { Mission } from '../src/mission.js';
import { Campaign } from '../src/sim/campaign.js';
import { LEVELS } from '../src/sim/levels.js';

let campaign, mission;
beforeEach(() => {
  campaign = new Campaign();
  mission = new Mission();
});

function jogarFase(state, score) {
  campaign.begin(mission);
  mission.score = score;
  mission.state = state;
  campaign.settle(mission);
}

function concluirCampanha() {
  jogarFase('won', 300);
  jogarFase('won', 400);
  jogarFase('won', 500);
}

function conferirCampanha(index, banked, status) {
  assert.equal(campaign.index, index);
  assert.equal(campaign.banked, banked);
  assert.equal(campaign.status, status);
}

test('a campanha começa pronta na fase 1 com zero pontos', () => {
  conferirCampanha(0, 0, 'ready');
  assert.equal(campaign.level, LEVELS[0]);
});

test('iniciar coloca a primeira missão em jogo', () => {
  campaign.begin(mission);
  assert.equal(campaign.status, 'playing');
  assert.equal(mission.state, 'running');
  assert.equal(mission.level, LEVELS[0]);
});

test('vencer a fase 1 guarda 300 pontos e avança à fase 2', () => {
  jogarFase('won', 300);
  conferirCampanha(1, 300, 'next');
  assert.equal(campaign.level, LEVELS[1]);
});

test('liquidar a mesma vitória novamente mantém os pontos e a fase', () => {
  jogarFase('won', 300);
  campaign.settle(mission);
  conferirCampanha(1, 300, 'next');
});

test('a segunda missão começa com 60 segundos e placar local zerado', () => {
  jogarFase('won', 300);
  campaign.begin(mission);
  assert.equal(mission.level, LEVELS[1]);
  assert.equal(mission.duration, 60);
  assert.equal(mission.score, 0);
});

test('perder na fase 2 descarta os 200 pontos da tentativa', () => {
  jogarFase('won', 300);
  jogarFase('lost', 200);
  conferirCampanha(1, 300, 'retry');
  assert.equal(campaign.total(mission), 300);
});

test('repetir a fase 2 preserva os pontos da primeira vitória', () => {
  jogarFase('won', 300);
  jogarFase('lost', 200);
  campaign.begin(mission);
  conferirCampanha(1, 300, 'playing');
  assert.equal(mission.level, LEVELS[1]);
  assert.equal(mission.score, 0);
  assert.equal(mission.state, 'running');
});

test('vencer a terceira fase conclui a campanha com 1200 pontos', () => {
  concluirCampanha();
  conferirCampanha(2, 1200, 'complete');
  assert.equal(campaign.total(mission), 1200);
});

test('começar após a conclusão abre a fase 1 com total zero', () => {
  concluirCampanha();
  campaign.begin(mission);
  conferirCampanha(0, 0, 'playing');
  assert.equal(mission.level, LEVELS[0]);
  assert.equal(mission.state, 'running');
  assert.equal(campaign.total(mission), 0);
});

test('liquidar uma missão em andamento preserva a campanha', () => {
  jogarFase('won', 300);
  campaign.begin(mission);
  mission.state = 'running';
  mission.score = 150;
  campaign.settle(mission);
  conferirCampanha(1, 300, 'playing');
});

test('durante a fase o total soma os pontos guardados aos atuais', () => {
  jogarFase('won', 300);
  campaign.begin(mission);
  mission.score = 150;
  assert.equal(campaign.total(mission), 450);
});

test('entre fases o total inclui apenas os pontos guardados', () => {
  jogarFase('won', 300);
  assert.equal(campaign.total(mission), 300);
});

test('reiniciar durante a fase 2 deixa campanha e missão prontas na fase 1', () => {
  jogarFase('won', 300);
  campaign.begin(mission);
  mission.score = 150;
  campaign.restart(mission);
  conferirCampanha(0, 0, 'ready');
  assert.equal(mission.state, 'ready');
  assert.equal(mission.level, LEVELS[0]);
});

test('uma campanha configurada com duas fases termina na segunda vitória', () => {
  const fases = [{ duration: 10, formations: [] }, { duration: 20, formations: [] }];
  campaign = new Campaign(fases);
  jogarFase('won', 15);
  assert.equal(campaign.level, fases[1]);
  jogarFase('won', 25);
  assert.equal(mission.level, fases[1]);
  conferirCampanha(1, 40, 'complete');
});
