import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir, stat } from 'node:fs/promises';

const allowedFile = /^(?:index\.html|jogar\/index\.html|navinha\/(?:(?:a|b)\/)?index\.html|assets\/[\w-]+\.(?:css|js)|media\/[\w-]+\.webp|models\/(?:cabine|interceptora)\.glb|downloads\/PatrulhaOrbital-Quest\.apk(?:\.sha256)?)$/;
const credentials = /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{60,}|AKIA[0-9A-Z]{16}/;
for (const entry of await readdir('dist', { recursive: true, withFileTypes: true })) {
  if (entry.isDirectory()) continue;
  const path = `${entry.parentPath}/${entry.name}`.slice('dist/'.length);
  assert.ok(entry.isFile() && allowedFile.test(path), `Arquivo fora do pacote esperado: ${path}`);
  if (/\.(?:html|js|css)$/.test(path)) {
    assert.ok(!credentials.test(await readFile(`dist/${path}`, 'utf8')), `Indício de credencial em ${path}`);
  }
}

const origin = new URL(process.argv[2] || 'http://127.0.0.1:4180');
const apk = '/downloads/PatrulhaOrbital-Quest.apk';
const fetchPath = (path, options) => fetch(new URL(path, origin), options);

for (const [path, title, xr] of [
  ['/', 'Órbita | Jogos educacionais', '()'],
  ['/jogar/', 'Patrulha Orbital', '(self)'],
  ['/navinha/', 'Dois voos | Órbita', '()'],
  ['/navinha/a/', 'Sal de Órbita · Travessia de Nácar', '(self)'],
  ['/navinha/b/', 'Carcará: travessia do Jurema', '(self)'],
]) {
  const response = await fetchPath(path);
  assert.equal(response.status, 200, path);
  assert.match(response.headers.get('content-type') ?? '', /^text\/html/);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  const filho = path === '/navinha/a/' || path === '/navinha/b/';
  assert.equal(response.headers.get('x-frame-options'), filho ? 'SAMEORIGIN' : 'DENY');
  assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(response.headers.get('permissions-policy'),
    `xr-spatial-tracking=${xr}, camera=(), microphone=(), geolocation=()`);
  assert.equal(response.headers.has('set-cookie'), false);
  const csp = response.headers.get('content-security-policy') ?? '';
  for (const directive of ["script-src 'self'", filho ? "frame-ancestors 'self'" : "frame-ancestors 'none'", "object-src 'none'", "form-action 'none'"]) {
    assert.ok(csp.split(';').map(value => value.trim()).includes(directive), directive);
  }
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/);
  if (path === '/navinha/') assert.ok(csp.includes("frame-src 'self'"));
  const expectedConnectionPolicy = path.startsWith('/navinha/') ? "connect-src 'self'" : path === '/' ? "connect-src 'none'" : "connect-src 'self' blob:";
  assert.ok(csp.split(';').map(value => value.trim()).includes(expectedConnectionPolicy));
  const html = await response.text();
  assert.ok(html.includes(`<title>${title}</title>`));
  for (const [, asset] of html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) {
    const assetResponse = await fetchPath(asset, { method: 'HEAD' });
    assert.equal(assetResponse.status, 200, asset);
    assert.match(assetResponse.headers.get('content-type') ?? '', /javascript|text\/css/);
  }
}
const menuQuest = await fetchPath('/navinha/?quest=2');
assert.equal(menuQuest.status, 200);
const selecao = await menuQuest.text();
for (const voo of ['a', 'b']) {
  assert.ok(selecao.includes('href="./' + voo + '/?quest=2"'));
  const capa = await fetchPath('/media/voo-' + voo + '.webp', { method: 'HEAD' });
  assert.equal(capa.status, 200);
  assert.equal(capa.headers.get('content-type'), 'image/webp');
}
for (const p of ['/navinha','/navinha/a','/navinha/b']) {
  const resposta = await fetchPath(p,{redirect:'manual'});
  assert.equal(resposta.status,308);
  assert.equal(resposta.headers.get('location'), p+'/');
  const entrada = await fetchPath(p+'/index.html');
  assert.equal(entrada.status,200);
  const html = await entrada.text();
  assert.doesNotMatch(html, /<style\b|<script\b(?![^>]*\bsrc=)|\son\w+=/i);
}
for (const p of ['/navinha/prompt.txt','/navinha/a/testes/','/navinha/b/README.md','/navinha/c/']) {
  assert.equal((await fetchPath(p)).status,404,p);
}
const redirect = await fetchPath('/jogar', { redirect: 'manual' });
assert.equal(redirect.status, 308);
assert.equal(redirect.headers.get('location'), '/jogar/');
assert.equal((await fetchPath('/rota-inexistente')).status, 404);
assert.equal((await fetchPath('/models/cabine.glb', { method: 'HEAD' })).headers.get('content-type'), 'model/gltf-binary');

assert.ok((await stat('dist'+apk)).mode & 0o004, 'O APK precisa ser legível pelo usuário do contêiner');
const previewRange = await fetchPath(apk, { headers: { Range: 'bytes=0-3' } });
assert.equal(previewRange.status, 206);
assert.match(previewRange.headers.get('content-range') ?? '', /^bytes 0-3\/\d+$/);
assert.deepEqual(new Uint8Array(await previewRange.arrayBuffer()), Uint8Array.of(80, 75, 3, 4));

const download = await fetchPath(apk);
assert.equal(download.status, 200);
assert.equal(download.headers.get('content-type'), 'application/vnd.android.package-archive');
assert.match(download.headers.get('content-disposition') ?? '', /^attachment;/);
const hash = createHash('sha256');
for await (const bytes of download.body) hash.update(bytes);
const publishedDigest = await fetchPath(`${apk}.sha256`);
assert.equal(publishedDigest.status, 200);
assert.equal(await publishedDigest.text(), `${hash.digest('hex')}  PatrulhaOrbital-Quest.apk\n`);
console.log('Site, jogo, cabeçalhos, ativos, download e SHA-256 conferidos.');
