import test from 'node:test';
import assert from 'node:assert/strict';
import { Mission } from '../src/mission.js';
import { Campaign } from '../src/sim/campaign.js';
import { enterImmersive } from '../src/sim/immersive.js';

function win(campaign, mission, score) {
  campaign.begin(mission);
  mission.score = score;
  mission.state = 'won';
  campaign.settle(mission);
}

function afterFirstLevel() {
  const campaign = new Campaign();
  const mission = new Mission();
  win(campaign, mission, 300);
  return { campaign, mission, saved: campaign.snapshot() };
}

function xrEntry(start) {
  const calls = [];
  const session = new EventTarget();
  session.end = async () => { calls.push('session.end'); };
  const options = { request: async () => session, prepare() {}, start, onEnd() {} };
  return { calls, session, options };
}

test('snapshot guarda o estado inicial da campanha', () => {
  assert.deepEqual(new Campaign().snapshot(), { index: 0, banked: 0, status: 'ready' });
});

test('rewind recupera Próxima fase e os 300 pontos após começar a fase 2', () => {
  const { campaign, mission, saved } = afterFirstLevel();
  campaign.begin(mission);
  campaign.rewind(mission, saved);
  assert.deepEqual([campaign.status, campaign.index, campaign.banked, campaign.total(mission)],
    ['next', 1, 300, 300]);
});

test('rewind deixa a missão pronta na fase restaurada', () => {
  const { campaign, mission, saved } = afterFirstLevel();
  const secondLevel = campaign.level;
  campaign.begin(mission);
  campaign.rewind(mission, saved);
  assert.equal(mission.state, 'ready');
  assert.equal(mission.level, secondLevel);
  assert.equal(mission.level, campaign.level);
});

test('rewind restaura também o índice e os pontos se a campanha já avançou', () => {
  const { campaign, mission, saved } = afterFirstLevel();
  const secondLevel = campaign.level;
  win(campaign, mission, 400);
  campaign.begin(mission);
  campaign.rewind(mission, saved);
  assert.deepEqual([campaign.index, campaign.banked, campaign.status], [1, 300, 'next']);
  assert.equal(mission.level, secondLevel);
});

test('uma falha na tela após iniciar a fase 2 em XR devolve a campanha a Próxima fase', async () => {
  const { campaign, mission, saved } = afterFirstLevel();
  const error = new Error('falha ao atualizar a tela');
  const { options, session } = xrEntry(() => {
    campaign.begin(mission);
    throw error;
  });
  const result = await enterImmersive({ ...options, undo: () => campaign.rewind(mission, saved) });
  assert.deepEqual(result, { entered: false, error, session });
  assert.deepEqual([campaign.status, campaign.index, campaign.total(mission), mission.state],
    ['next', 1, 300, 'ready']);
});

test('falha em start chama undo uma vez antes de encerrar a sessão', async () => {
  const { calls, options } = xrEntry(() => { throw new Error('falha em start'); });
  await enterImmersive({ ...options, undo: () => calls.push('undo') });
  assert.deepEqual(calls, ['undo', 'session.end']);
});

test('falha em start sem undo devolve o erro e a sessão', async () => {
  const error = new Error('falha em start');
  const { session, options } = xrEntry(() => { throw error; });
  assert.deepEqual(await enterImmersive(options), { entered: false, error, session });
});

test('entrada bem-sucedida preserva a sessão sem chamar undo', async () => {
  const { calls, options, session } = xrEntry(() => {});
  const result = await enterImmersive({ ...options, undo: () => calls.push('undo') });
  assert.deepEqual(result, { entered: true, session });
  assert.deepEqual(calls, []);
});
