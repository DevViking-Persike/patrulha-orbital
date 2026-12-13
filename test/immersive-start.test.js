import test from 'node:test';
import assert from 'node:assert/strict';
import { enterImmersive } from '../src/sim/immersive.js';

function setup(t, endError) {
  const session = new EventTarget();
  const error = new Error('falha ao iniciar a missão');
  const onEnd = t.mock.fn();
  const remove = t.mock.method(session, 'removeEventListener');
  session.end = t.mock.fn(async () => {
    if (endError) throw endError;
    session.dispatchEvent(new Event('end'));
  });
  const enter = () => enterImmersive({
    request: async () => session,
    prepare() {},
    start() { throw error; },
    onEnd,
  });
  return { enter, error, session, onEnd, remove };
}

test('a falha ao iniciar resolve com o erro original e a sessão', async t => {
  const { enter, error, session } = setup(t);
  let result;
  await assert.doesNotReject(async () => { result = await enter(); });
  assert.deepEqual(result, { entered: false, error, session });
  assert.equal(result.error, error);
  assert.equal(result.session, session);
});

test('a falha ao iniciar encerra a sessão uma vez', async t => {
  const { enter, session } = setup(t);
  await Promise.allSettled([enter()]);
  assert.equal(session.end.mock.callCount(), 1);
});

test('a falha ao iniciar remove o ouvinte de fim registrado', async t => {
  const { enter, onEnd, remove } = setup(t);
  await Promise.allSettled([enter()]);
  assert.deepEqual(remove.mock.calls.map(call => call.arguments), [['end', onEnd]]);
});

test('o fim da sessão após a falha ao iniciar não aciona onEnd', async t => {
  const { enter, onEnd, session } = setup(t);
  await Promise.allSettled([enter()]);
  session.dispatchEvent(new Event('end'));
  assert.equal(onEnd.mock.callCount(), 0);
});

test('a rejeição ao encerrar preserva o resultado da falha ao iniciar', async t => {
  const { enter, error } = setup(t, new Error('falha ao encerrar'));
  let result;
  await assert.doesNotReject(async () => { result = await enter(); });
  assert.equal(result.entered, false);
  assert.equal(result.error, error);
});
