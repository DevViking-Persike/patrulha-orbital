# Dois voos no Quest 2

Abra [Dois voos](https://orbita.victorpersike.dev.br/navinha/?quest=2) no Meta Quest Browser. A tela inicial carrega só as capas. Escolha um voo e selecione **Entrar em VR** para ver o cenário completo ou **Entrar em AR** para ver a maquete na sala. Cada opção aparece quando o navegador informa suporte ao modo.

| Voo | Controles adicionais |
|---|---|
| [A · Sal de Órbita](https://orbita.victorpersike.dev.br/navinha/a/?quest=2) | B ou Y também pausa |
| [B · Carcará](https://orbita.victorpersike.dev.br/navinha/b/?quest=2) | B ou Y troca a arma. A empunhadura faz o giro |

Os dois jogos usam WebXR. O APK da vitrine instala a campanha Patrulha Orbital. Para jogar em um monitor, use [Comparar na tela](https://orbita.victorpersike.dev.br/navinha/?quest=0).

## Teste no aparelho

A validação física está pendente na [revisão NAV-02](METRICAS.md). Para completar o teste, use o mesmo modo e uma duração semelhante nos dois jogos.

1. Pressione o gatilho para partir. Pilote com o analógico e dispare com o gatilho.
2. Use A ou X para alternar entre a vista externa e a cabine. Confira a escala, o conforto e a legibilidade dos painéis ao movimentar a cabeça.
3. Clique no analógico para pausar. Use o gatilho para retomar. Confirme que o menu do sistema também pausa o jogo.
4. Saia da sessão imersiva e registre os indicadores na tabela. Selecione **Escolher outro voo** para voltar ao menu.
5. Repita com o segundo jogo e depois com o outro modo.

| Voo e modo | Hz informados | Segundos ativos | FPS médios | P95 em ms | Observações |
|---|---:|---:|---:|---:|---|
| A em VR | | | | | |
| B em VR | | | | | |
| A em AR | | | | | |
| B em AR | | | | | |

O perfil solicita 72 Hz se o navegador oferecer essa opção. A referência para essa taxa é um quadro a cada 13,89 ms. Os FPS estimam a frequência das chamadas WebXR durante o voo ativo. O P95 indica o intervalo que 95% das amostras não ultrapassaram. Consulte o [guia de frequência da Meta](https://developers.meta.com/vr/documentation/web/webxr-frames/) para interpretar a taxa escolhida pelo sistema.

A medição reúne os períodos de voo ativo de uma sessão, excluindo pausas. O menu guarda a última sessão com amostras de cada voo na aba atual. O jogo não envia esses dados ao Neurônio.

## Teste automático no Chromium

Na raiz do repositório, instale as dependências e execute os testes unitários. O teste de navegador é opcional e usa o Playwright em uma instalação local sem alterar o arquivo de dependências do jogo.

```sh
npm ci
npm test
npm install --no-save --package-lock=false playwright@1.63.0
npx playwright install chromium
npm run dev
```

Em outro terminal, rode o teste contra o servidor de desenvolvimento em `127.0.0.1:5173`.

```sh
node tools/quest2/navegador.cjs
```

Para testar a versão publicada, passe a origem por argumento.

```sh
node tools/quest2/navegador.cjs https://orbita.victorpersike.dev.br
```

O [teste](../../tools/quest2/navegador.cjs) injeta um [visor simulado](../../tools/quest2/visor-simulado.js) em um navegador isolado. Ele verifica os controles, os modos AR e VR, a perda de foco, a retomada, o painel, a recusa da permissão e o retorno à votação. A taxa de 72 Hz no teste é simulada. O desempenho no aparelho precisa ser medido separadamente.
