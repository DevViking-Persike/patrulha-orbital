// A URL permite ativar o perfil mesmo quando o navegador omite o nome do visor.
export function usarQuest2(busca, agente) {
  const perfil = new URLSearchParams(busca).get('quest');
  return perfil === null ? /\bQuest 2\b/i.test(agente) : perfil === '2';
}

export async function ajustarTaxa(sessao) {
  if (sessao.supportedFrameRates?.includes(72) && sessao.updateTargetFrameRate) {
    try { await sessao.updateTargetFrameRate(72); }
    catch { /* O sistema pode manter outra taxa por limites térmicos ou de energia. */ }
  }
}

// Intervalos entre callbacks WebXR de voo ativo. Nunca armazena poses ou entradas.
// Um histograma de 0,1 ms dá custo fixo mesmo durante sucessivas partidas.
export function medirVoo() {
  const histograma = new Uint32Array(10001);
  let ultimo = null, soma = 0, n = 0;
  return {
    quadro(t, ativo) {
      const dt = ultimo === null ? 0 : t - ultimo;
      ultimo = ativo && Number.isFinite(t) ? t : null;
      if (ultimo === null || dt <= 0) return;
      soma += dt;
      n++;
      histograma[Math.min(10000, Math.round(dt * 10))]++;
    },
    resultado() {
      if (!n) return null;
      let acumulado = 0, i = 0;
      while ((acumulado += histograma[i]) < Math.ceil(n * 0.95)) i++;
      return {
        intervalos: n, segundos: Math.round(soma / 100) / 10,
        fps: Math.round(n * 10000 / soma) / 10, p95: i / 10,
      };
    },
  };
}

export function textoMedicao(dados) {
  if (!dados) return 'Sem amostras de voo nesta sessão.';
  const n = valor => valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  const taxa = dados.hz ? ' · ' + n(dados.hz) + ' Hz' : '';
  return [dados.modo + taxa, n(dados.segundos) + ' s de voo', n(dados.fps) + ' FPS médios',
    'P95 ' + (dados.p95 >= 1000 ? '≥ ' : '') + n(dados.p95) + ' ms'].join('  ·  ');
}
