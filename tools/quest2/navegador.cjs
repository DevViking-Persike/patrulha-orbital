// Navegador de teste isolado. O visor simulado é injetado apenas no contexto descartável.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const origem = new URL(process.argv[2] || 'http://127.0.0.1:5173').origin;
const inicio = origem + '/navinha/?quest=2';

async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: process.platform === 'darwin' ? ['--use-angle=metal', '--enable-gpu'] : [],
  });
  const erros = [];
  try {
    const p = await browser.newPage({ viewport: { width: 1024, height: 720 } });
    p.setDefaultTimeout(12000);
    p.on('pageerror', (e) => erros.push(e.message));
    p.on('response', (r) => {
      if (r.status() >= 400) erros.push('HTTP ' + r.status() + ' ' + r.url());
    });
    p.on('request', (r) => {
      if (r.url().startsWith('http') && new URL(r.url()).origin !== origem)
        erros.push('Origem inesperada');
    });
    await p.addInitScript({ path: path.join(__dirname, 'visor-simulado.js') });
    await p.goto(inicio);
    await p.waitForSelector('#quest');
    assert.equal(await p.locator('iframe').count(), 0);
    await p.setViewportSize({ width: 380, height: 760 });
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await p.setViewportSize({ width: 1024, height: 720 });
    const botao = async (i) =>
      p.evaluate(async (i) => {
        const b = window.xrTeste.dir.gamepad.buttons[i],
          quadros = async (n) => {
            for (let t = 0; t < n; t++) await new Promise(requestAnimationFrame);
          };
        b.pressed = true;
        b.value = 1;
        await quadros(3);
        b.pressed = false;
        b.value = 0;
        await quadros(4);
      }, i);
    for (const voo of ['a', 'b']) {
      await p
        .locator('.q-capa')
        .nth(voo === 'a' ? 0 : 1)
        .click();
      const pausado = () =>
        p.evaluate(() =>
          window.carcara
            ? ['pausado', 'apresentacao'].includes(window.carcara.estado)
            : !document.querySelector('#intro').hidden,
        );
      for (const modo of ['ar', 'vr']) {
        const seletor = '#quest-visor[open] [data-modo=' + modo + ']';
        await p.locator(seletor).click();
        await p.waitForFunction(() => !document.querySelector('#quest-visor').open);
        assert.deepEqual(await p.evaluate(() => [xrTeste.sessao.mode, xrTeste.sessao.frameRate]), [
          'immersive-' + modo,
          72,
        ]);
        assert(await pausado(), 'A missão deve aguardar o gatilho');
        await botao(0);
        assert(!(await pausado()), 'Gatilho de partida');
        const antes = await p.evaluate(() => document.body.dataset.camera);
        assert(['externa', 'interna'].includes(antes), 'Vista inicial ausente');
        await botao(4);
        assert.equal(
          await p.evaluate(() => document.body.dataset.camera),
          antes === 'externa' ? 'interna' : 'externa',
          'Câmera',
        );
        await botao(3);
        assert(await pausado(), 'Pausa');
        await botao(0);
        assert(!(await pausado()), 'Retomada');
        await p.evaluate(() => {
          const s = xrTeste.sessao;
          s.visibilityState = 'visible-blurred';
          s.dispatchEvent(new Event('visibilitychange'));
        });
        await botao(0);
        assert(await pausado(), 'O menu do sistema impede a retomada');
        await p.evaluate(() => {
          const s = xrTeste.sessao;
          s.visibilityState = 'visible';
          s.dispatchEvent(new Event('visibilitychange'));
        });
        await botao(0);
        assert(!(await pausado()));
        await p.evaluate(() => xrTeste.sessao.end());
        await p.waitForSelector('#quest-visor[open]');
        const texto = await p.locator('#quest-visor [role=status]').textContent();
        assert(
          texto.includes(modo.toUpperCase() + ' · 72 Hz') &&
            texto.includes('P95') &&
            texto.includes('FPS'),
          texto,
        );
        console.log(
          'OK',
          voo,
          modo,
          '· sessão simulada, gatilho, câmera, pausa, perda de foco, retomada, saída e painel',
        );
      }
      await p.locator('#quest-visor a').first().click();
      await p.waitForSelector('#quest');
      assert.match(await p.locator('#medida-' + voo).textContent(), /FPS/);
    }
    await p.locator('.q-capa').first().click();
    await p.waitForSelector('#quest-visor button[data-modo=ar]');
    await p.evaluate(() => {
      navigator.xr.requestSession = async () => {
        throw new Error('Permissão recusada no simulador');
      };
    });
    await p.locator('#quest-visor button[data-modo=ar]').click();
    assert.match(await p.locator('#quest-visor [role=status]').textContent(), /permissão/);
    await p.locator('#quest-visor a').last().click();
    await p.locator('#start').click();
    await p.waitForSelector('body.flight #scene');
    await p.goto(origem + '/navinha/?quest=0');
    await p.waitForSelector('iframe#b');
    assert.equal(await p.locator('iframe').count(), 2);
    await p.frameLocator('iframe#a').locator('#start').waitFor();
    await p.frameLocator('iframe#b').locator('#partir').waitFor();
    await p.locator('button[data-preferencia=b]').click();
    await p.locator('#openresult').click();
    assert.match(await p.locator('#minha').textContent(), /Claude Code/);
    assert.deepEqual(erros, []);
    console.log('OK recusa, retorno à tela, voto e autoria. Sem erros ou chamadas externas.');
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
