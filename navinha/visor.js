import { ajustarTaxa, medirVoo, textoMedicao, usarQuest2 } from './quest.js';
import './visor.css';

export const quest2 = window.top === window.self && usarQuest2(location.search, navigator.userAgent);

// A mesma janela organiza a entrada e a saída nos dois jogos. A sessão WebXR
// continua sendo solicitada no clique do usuário, pela função de cada voo.
export function prepararVisor(voo, renderer, entrar) {
  if (!quest2) return null;
  renderer.xr.setFramebufferScaleFactor(0.8);
  const dialogo = document.createElement('dialog');
  dialogo.id = 'quest-visor';
  dialogo.setAttribute('aria-labelledby', 'quest-titulo');
  dialogo.innerHTML = `
    <div class="q-marca">META QUEST 2  /  VOO ${voo.toUpperCase()}</div>
    <h2 id="quest-titulo">${voo === 'a' ? 'Sal de Órbita' : 'Carcará'}</h2>
    <p>Use o gatilho para partir e disparar. Pilote com o analógico, clique nele para pausar e pressione A ou X para trocar de vista.</p>
    <div class="q-opcoes">
      <button type="button" data-modo="vr" hidden>Entrar em VR</button>
      <button type="button" data-modo="ar" hidden>Entrar em AR</button>
    </div>
    <p role="status">Consultando os modos disponíveis…</p>
    <div class="q-links"><a href="../?quest=2">← Escolher outro voo</a><a href="?quest=0">Jogar na tela</a></div>`;
  document.body.append(dialogo);
  dialogo.addEventListener('cancel', e => e.preventDefault());
  dialogo.showModal();
  const status = dialogo.querySelector('[role=status]');
  const botoes = Array.from(dialogo.querySelectorAll('button'));
  let monitor, ativa, hz;
  async function oferecerModos() {
    const suporte = await Promise.all(botoes.map(async botao => {
      try { return !!(await navigator.xr?.isSessionSupported('immersive-' + botao.dataset.modo)); }
      catch { return false; }
    }));
    status.textContent = suporte.some(Boolean)
      ? 'VR mostra o cenário completo. Em AR, a maquete aparece na sua sala.'
      : 'Este navegador não liberou AR ou VR. Abra o link no Meta Quest Browser ou jogue na tela.';
    for (const [i, botao] of botoes.entries()) {
      botao.hidden = !suporte[i];
      botao.onclick = async () => {
        for (const b of botoes) b.disabled = true;
        status.textContent = 'Abrindo o visor…';
        try {
          if (!await entrar(botao.dataset.modo)) throw new Error();
        } catch {
          status.textContent = 'O visor não abriu. Confira a permissão do navegador e tente de novo.';
        } finally {
          for (const b of botoes) b.disabled = false;
        }
      };
    }
  }
  oferecerModos();
  return {
    iniciar(sessao, modo) {
      dialogo.close();
      ativa = sessao;
      hz = sessao.frameRate || null;
      monitor = medirVoo();
      renderer.xr.setFoveation?.(1);
      ajustarTaxa(sessao);
      sessao.addEventListener('visibilitychange', () => monitor?.quadro(0, false));
      sessao.addEventListener('end', () => {
        if (ativa !== sessao) return;
        const dados = monitor.resultado();
        ativa = monitor = null;
        if (dados) {
          dados.modo = modo.toUpperCase();
          dados.hz = hz;
          try { sessionStorage.setItem('dois-voos-' + voo, JSON.stringify(dados)); }
          catch { /* A medição também aparece sem acesso ao armazenamento. */ }
        }
        status.textContent = textoMedicao(dados);
        dialogo.showModal();
      }, { once: true });
    },
    quadro(t, jogando) {
      if (!ativa) return;
      hz = ativa.frameRate || hz;
      monitor.quadro(t, jogando && ativa.visibilityState === 'visible');
    },
  };
}
