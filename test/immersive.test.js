import test from 'node:test';
import assert from 'node:assert/strict';
import { enterImmersive } from '../src/sim/immersive.js';

function setup({ request, prepare, end } = {}) {
  const calls = [];
  const events = new EventTarget();
  const record = (name, action) => (...args) => {
    calls.push([name, ...args]);
    return action?.(...args);
  };
  const session = {
    end: record('end', end),
    addEventListener: record('listen', events.addEventListener.bind(events)),
  };
  const onEnd = record('onEnd');
  const enter = () => enterImmersive({
    request: record('request', request ?? (async () => session)),
    prepare: record('prepare', prepare),
    start: record('start'),
    onEnd,
  });
  return { enter, calls, events, session, onEnd };
}

test('a recusa devolve o erro do pedido e interrompe a entrada', async () => {
  const error = new Error('permissão negada');
  const { enter, calls } = setup({ request: () => Promise.reject(error) });
  const result = await enter();
  assert.deepEqual(result, { entered: false, error });
  assert.equal(result.error, error);
  assert.deepEqual(calls, [['request']]);
});

test('uma falha na preparação encerra a sessão uma vez, antes de registrar ou iniciar', async () => {
  const error = new Error('falha na preparação');
  const { enter, calls, session } = setup({ prepare() { throw error; } });
  const result = await enter();
  assert.deepEqual(result, { entered: false, error, session });
  assert.equal(result.error, error);
  assert.equal(result.session, session);
  assert.deepEqual(calls, [['request'], ['prepare', session], ['end']]);
});

test('a rejeição de end preserva a falha original da preparação', async () => {
  const error = new Error('preparação recusada');
  const { enter, session } = setup({
    prepare: () => Promise.reject(error),
    end: () => Promise.reject(new Error('sessão já encerrada')),
  });
  const result = await enter();
  assert.deepEqual(result, { entered: false, error, session });
  assert.equal(result.error, error);
});

test('a entrada aguarda a preparação, registra o ouvinte e então inicia', async () => {
  const { promise, resolve } = Promise.withResolvers();
  const { enter, calls, session } = setup({ prepare: () => promise });
  const entering = enter();
  await new Promise(done => setImmediate(done));
  const beforeReady = calls.map(([name]) => name);
  resolve();
  const result = await entering;
  assert.deepEqual(beforeReady, ['request', 'prepare']);
  assert.deepEqual(calls.map(([name]) => name), ['request', 'prepare', 'listen', 'start']);
  assert.deepEqual(result, { entered: true, session });
  assert.equal(result.session, session);
});

test('o ouvinte de end recebe onEnd e a opção once', async () => {
  const { enter, calls, onEnd } = setup();
  await enter();
  assert.deepEqual(calls.filter(([name]) => name === 'listen'), [
    ['listen', 'end', onEnd, { once: true }],
  ]);
});

test('prepare e start recebem a sessão fornecida por request', async () => {
  const { enter, calls, session } = setup();
  await enter();
  for (const name of ['prepare', 'start']) {
    assert.equal(calls.find(([called]) => called === name)?.[1], session, name);
  }
});

test('o primeiro evento end chama onEnd uma única vez', async () => {
  const { enter, calls, events } = setup();
  await enter();
  const count = () => calls.filter(([name]) => name === 'onEnd').length;
  assert.equal(count(), 0);
  events.dispatchEvent(new Event('end'));
  assert.equal(count(), 1);
  events.dispatchEvent(new Event('end'));
  assert.equal(count(), 1);
});

test('um pedido recusado não aciona onEnd, mesmo após um evento end', async () => {
  const { enter, calls, events } = setup({
    request: () => Promise.reject(new Error('sessão recusada')),
  });
  await enter();
  events.dispatchEvent(new Event('end'));
  assert.deepEqual(calls.map(([name]) => name), ['request']);
});
