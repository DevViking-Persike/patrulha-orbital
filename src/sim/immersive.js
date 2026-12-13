export async function enterImmersive({ request, prepare, start, onEnd, undo }) {
  let session;
  try {
    session = await request();
  } catch (error) {
    return { entered: false, error };
  }
  try {
    await prepare(session);
  } catch (error) {
    await endQuietly(session);
    return { entered: false, error, session };
  }
  session.addEventListener('end', onEnd, { once: true });
  try {
    start(session);
  } catch (error) {
    session.removeEventListener('end', onEnd);
    undo?.();
    await endQuietly(session);
    return { entered: false, error, session };
  }
  return { entered: true, session };
}

async function endQuietly(session) {
  try {
    await session.end();
  } catch {
    // encerrar a sessão é só limpeza: a falha dele não esconde o erro original
  }
}
