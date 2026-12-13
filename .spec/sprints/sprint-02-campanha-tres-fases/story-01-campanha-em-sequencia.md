# Campanha de três fases em sequência

> **Story:** `story-01-campanha-em-sequencia` · **Sprint:** `sprint-02-campanha-tres-fases`
> Um arquivo por story: a story, as tasks (com a documentação de cada uma) e o
> estado. O bloco de estado no fim é escrito só pelo `kanban.py`.

## Story
**Como** piloto da Interceptora **quero** atravessar três setores em sequência, cada um mais longo e mais cheio que o anterior, **para** ter uma campanha com começo, meio e fim em vez de uma missão única de 45 segundos.

**Fora do escopo:** gravidade (story 02); looping e barreiras (story 03); salvar progresso ou recorde; escolher a fase no menu; edição Godot/APK; novos inimigos e novas armas; mudar qualquer regra da fase 1.

## Refinamento
### Perguntas e respostas
| # | Pergunta | Resposta | Quem respondeu |
|---|---|---|---|
| 1 | O que acontece ao vencer uma fase? | Vencer a 1 abre a 2 e depois a 3; a pontuação acumula; perder repete a fase atual; fechar a página recomeça da fase 1. Nada fica salvo. | dono |
| 2 | Em qual edição? | Só navegador/WebXR (Three.js). O APK Godot fica com a missão única. | dono |
| 3 | De onde vêm as formações hoje? | De `src/formations.json` (14 ondas, última aos 40 s), importado em `src/mission.js:1` e percorrido em `src/mission.js:125`. | código |
| 4 | Onde está a duração? | Constante `DURATION = 45` em `src/mission.js:5`; aparece no relógio (`src/main.js:81`) e no painel da cena (`src/scene.js:409`). | código |
| 5 | Quantos objetos cabem ao mesmo tempo? | 16 (`src/mission.js:31`). O que não cabe é descartado em silêncio (`src/mission.js:128`). Cada objeto fica ativo 54/13 ≈ 4,15 s (de z = −59 até z = −5 a 13 u/s). | código |
| 6 | Que regra não pode quebrar? | A fase 1 é a missão atual, sem mudança: os 22 testes de `test/mission.test.js` passam sem serem editados. | código + refinamento |
| 7 | Nomes e durações das fases? | 1 «Cinturão de Cérbero» 45 s · 2 «Maré de Tártaro» 60 s · 3 «Luas de Hécate» 75 s. | proposta do refinamento, aprovada junto com a story |
| 8 | Fase inválida (onda fora de ordem, objeto fora do corredor, tipo desconhecido)? | O validador devolve a lista de problemas; as três fases do jogo têm de sair com lista vazia. | proposta do refinamento |
| 9 | Como o dono confere? | Jogando no navegador: vencer a fase 1 mostra «Próxima fase» e abre a 2; perder na 2 oferece «Repetir fase» e mantém os pontos da 1; vencer a 3 mostra «Campanha concluída» com o total. O QA do fechamento percorre esse roteiro. | dono |

### Dúvidas em aberto
- —

### Riscos
- A fase 1 mudar sem querer ao parametrizar a missão → T02 exige os 22 testes de caracterização intactos e passando.
- Formações novas estourarem o reservatório de 16 objetos (onda some sem aviso) → T01 valida o pico de objetos simultâneos de cada fase.
- Código de tela (`main.js`, `scene.js`) não roda em teste de unidade → T04 tira os textos e o relógio para funções puras testadas; a ligação é conferida pelo build na entrega e pelo QA no fechamento.
- `Mission.step` (complexidade 20) e `advanceTarget` (17) já estão acima do teto de 10 → vale a catraca: não podem piorar; T02 deve extrair a entrada das ondas em vez de engordar `step`.

### Toca
- [x] tela · [ ] auth · [ ] dados

## Tasks
<!-- 1 task = 1 commit. Uma seção `### TNN — título` por task, na ordem. -->

### T01 — Fases como dados e validador de fase
**Depende de:** — · **Escopo de escrita:** `src/sim/levels.js`, `src/levels/fase-2.json`, `src/levels/fase-3.json`, `test/levels.test.js`

`src/sim/levels.js` exporta:
- `LEVELS`: as três fases, na ordem, cada uma `{ id, number, name, duration, formations }`:
  `cerbero` · 1 · «Cinturão de Cérbero» · 45 · o conteúdo de `src/formations.json` (o mesmo arquivo, sem cópia);
  `tartaro` · 2 · «Maré de Tártaro» · 60 · `src/levels/fase-2.json`;
  `hecate` · 3 · «Luas de Hécate» · 75 · `src/levels/fase-3.json`.
- `validateLevel(level)`: devolve um array de textos, um por problema; vazio = fase válida. Não lança.

Formato das ondas igual ao de hoje: `{ "at": segundos, "objects": [[tipo, x, y], …] }`. `levels.js` pode importar de `mission.js` (`LIMIT`, `isPickup`), mas `mission.js` **não** importa de `levels.js`.

Regras do validador: (a) `at` ≥ 0 e nunca menor que o da onda anterior; (b) última onda até `duration − 5`; (c) tipo é `drone`, `rock` ou uma cápsula (`isPickup`); (d) `|x| ≤ LIMIT.x` e `|y| ≤ LIMIT.y`; (e) em nenhuma janela de 4,16 s entram mais de 16 objetos.

**Aceite**
- [ ] **Dado** o módulo de fases **quando** leio `LEVELS` **então** há três fases com os ids, números, nomes e durações acima, e a fase 1 usa exatamente as formações de `src/formations.json`
- [ ] **Dado** cada fase de `LEVELS` **quando** chamo `validateLevel` **então** recebo lista vazia
- [ ] **Dado** a fase 2 **quando** conto o conteúdo **então** há pelo menos 18 ondas, 24 drones, 1 cápsula `leque` e 1 cápsula `ion`
- [ ] **Dado** a fase 3 **quando** conto o conteúdo **então** há pelo menos 24 ondas, 34 drones, 2 cápsulas `leque` e 2 cápsulas `ion`
- [ ] **Dado** uma fase com defeito **quando** chamo `validateLevel` **então** recebo um problema que cita o defeito (ordem, fim, tipo, limite ou reservatório)

**Entradas e saídas** (um teste por linha)
| Entrada | Saída esperada |
|---|---|
| `LEVELS.map(l => l.id)` | `['cerbero', 'tartaro', 'hecate']` |
| `LEVELS.map(l => l.number)` e `LEVELS.map(l => l.duration)` | `[1, 2, 3]` e `[45, 60, 75]` |
| `LEVELS.map(l => l.name)` | `['Cinturão de Cérbero', 'Maré de Tártaro', 'Luas de Hécate']` |
| `LEVELS[0].formations` | `deepEqual` ao JSON de `src/formations.json` |
| `validateLevel(LEVELS[i])`, i = 0, 1, 2 | `[]` |
| contagens da fase 2 (ondas, drones, `leque`, `ion`) | ≥ 18, ≥ 24, ≥ 1, ≥ 1 |
| contagens da fase 3 (ondas, drones, `leque`, `ion`) | ≥ 24, ≥ 34, ≥ 2, ≥ 2 |
| fase válida mínima `{ duration: 30, formations: [{ at: 1, objects: [['drone', 0, 0]] }] }` | `[]` |
| ondas com `at` 10 e depois 8 | 1 problema; o texto contém `ordem` |
| onda com `at: -1` | 1 problema; o texto contém `ordem` |
| `duration: 30` e onda em `at: 27` | 1 problema; o texto contém `fim` |
| `duration: 30` e onda em `at: 25` | `[]` (o limite entra) |
| objeto `['asteroide', 0, 0]` | 1 problema; o texto contém `tipo` |
| objeto `['rock', 3.5, 0]` | 1 problema; o texto contém `limite` |
| objeto `['rock', 0, -1.7]` | 1 problema; o texto contém `limite` |
| objeto `['rock', 3.4, 1.64]` | `[]` (a borda entra) |
| duas ondas a 1 s uma da outra com 9 e 8 objetos | 1 problema; o texto contém `reservatório` |
| duas ondas a 5 s uma da outra com 9 e 8 objetos | `[]` |

#### Documentação
<!-- preenchida por green/refactor: o que mudou, como usar, decisões. Não existe doc fora daqui. -->
`src/sim/levels.js` exporta `LEVELS` (3 fases `{ id, number, name, duration, formations }`; a fase 1 reusa o mesmo objeto importado de `src/formations.json`) e `validateLevel(level)`, que devolve a lista de problemas (vazia = válida) e não lança.
Fases 2 e 3 são dados em `src/levels/fase-2.json` (20 ondas, 40 drones, 1 `leque`, 1 `ion`) e `fase-3.json` (26 ondas, 52 drones, 2 `leque`, 2 `ion`), no mesmo formato `{ at, objects: [[tipo, x, y]] }`.
Decisões: o validador checa ordem (`at` >= 0 e não decrescente), fim (`at` <= duration - 5), tipo (`drone`, `rock` ou `isPickup`), limite (`LIMIT` de `mission.js`) e reservatório (janela de 4,16 s com no máximo 16 objetos; janela semiaberta a partir do `at` de cada onda). `levels.js` importa de `mission.js`, nunca o contrário.

### T02 — A missão joga a fase recebida
**Depende de:** T01 · **Escopo de escrita:** `src/mission.js`, `test/mission-level.test.js`

- `mission.reset(state = 'running', level)`: com `level`, passa a jogar essa fase; sem `level`, repete a última fase usada. Uma `Mission` nova começa na fase 1 (formações de `src/formations.json`, 45 s).
- `mission.level` é a fase em jogo e `mission.duration` é `level.duration`.
- As ondas saem de `level.formations`; o tempo para em `level.duration`; vence quem chega lá com escudo.
- `DURATION` continua exportado e vale 45. `mission.js` não importa `src/sim/levels.js` (a fase chega por parâmetro).

**Aceite**
- [ ] **Dado** uma missão nova **quando** leio `duration` **então** vale 45 e a primeira onda é a de `src/formations.json`
- [ ] **Dado** uma fase de 60 s passada em `reset` **quando** o tempo chega a 60 com escudo **então** o estado é `won`; aos 45,5 s ainda é `running`
- [ ] **Dado** uma fase passada em `reset` **quando** o tempo chega ao `at` de uma onda **então** os objetos dessa onda entram em z = −59
- [ ] **Dado** uma fase já jogada **quando** chamo `reset()` sem fase **então** a mesma fase recomeça do zero
- [ ] **Dado** o arquivo `test/mission.test.js` **quando** rodo os testes **então** os 22 passam sem o arquivo ter sido editado

**Entradas e saídas** (um teste por linha)
| Entrada | Saída esperada |
|---|---|
| `new Mission().duration` | `45` |
| `new Mission().level.formations` | `deepEqual` ao JSON de `src/formations.json` |
| `F = { duration: 60, formations: [{ at: 1, objects: [['rock', 1, 0.5]] }] }`; `reset('running', F)`; 21 passos de 0,05 s | 1 objeto ativo, `kind` `rock`, `x` 1, `y` 0.5 |
| mesma `F`; 19 passos de 0,05 s | nenhum objeto ativo |
| mesma `F`; `elapsed = 59.99`; passo de 0,05 s | `state` `won`, `elapsed` 60 |
| mesma `F`; `elapsed = 45.5`; passo de 0,05 s | `state` `running` |
| mesma `F`; `reset('running', F)` e leio `duration` e `level` | `60` e o próprio `F` |
| depois de jogar `F`, `reset()` | `duration` 60, `elapsed` 0, `waveIndex` 0, `state` `running` |
| depois de jogar `F`, `reset('ready')` | `state` `ready`, `duration` 60 |
| `DURATION` | `45` |

#### Documentação
<!-- preenchida por green/refactor: o que mudou, como usar, decisões. Não existe doc fora daqui. -->
`Mission` passa a jogar a fase recebida: `mission.level` (começa em `FIRST_LEVEL`, fase 1 com `src/formations.json` e `DURATION` = 45) e o getter `mission.duration` (= `level.duration`). `reset(state = 'running', level = this.level)`: com `level` troca de fase; sem, repete a última.
O relógio para e a vitória ocorre em `this.duration`; `DURATION` segue exportado (45). A entrada das ondas foi extraída de `step` para `spawnDueWaves()` e lê `this.level.formations`; `step` caiu de complexidade 20 para 15, `advanceTarget` segue em 17, `spawnDueWaves` 6.
Decisão: `mission.js` não importa `levels.js`; a fase chega por parâmetro. Uso: `mission.reset('running', LEVELS[1])`.

### T03 — Campanha em sequência
**Depende de:** T02 · **Escopo de escrita:** `src/sim/campaign.js`, `test/campaign.test.js`

`src/sim/campaign.js` exporta `class Campaign`:
- `new Campaign(levels = LEVELS)` começa com `index` 0, `banked` 0 e `status` `ready`.
- `campaign.level` é `levels[index]`.
- `campaign.begin(mission)`: se `status` é `complete`, volta para a fase 1 com `banked` 0; depois chama `mission.reset('running', campaign.level)` e põe `status` em `playing`.
- `campaign.settle(mission)`: só age com `status` `playing` e missão `won` ou `lost` (chamar de novo não conta duas vezes).
  venceu e há próxima fase → `banked += mission.score`, `index += 1`, `status` `next`;
  venceu a última → `banked += mission.score`, `status` `complete`;
  perdeu → `status` `retry`, `index` e `banked` não mudam.
- `campaign.total(mission)`: `banked` mais `mission.score` enquanto `status` é `playing`; fora disso, só `banked`.
- `campaign.restart(mission)`: `index` 0, `banked` 0, `status` `ready` e `mission.reset('ready', levels[0])`.

**Aceite**
- [ ] **Dado** a campanha na fase 1 **quando** a missão é vencida com 300 pontos **então** a fase atual passa a ser a 2, `banked` vale 300 e `status` é `next`
- [ ] **Dado** a campanha na fase 2 com 300 guardados **quando** a missão é perdida com 200 pontos **então** continua na fase 2, `banked` segue 300 e `status` é `retry`
- [ ] **Dado** a campanha na fase 3 **quando** a missão é vencida **então** `status` é `complete` e o total soma as três fases
- [ ] **Dado** a campanha concluída **quando** começo de novo **então** volta à fase 1 com total 0
- [ ] **Dado** uma missão terminada **quando** `settle` é chamado várias vezes **então** os pontos entram uma vez só

**Entradas e saídas** (um teste por linha)
| Entrada | Saída esperada |
|---|---|
| `new Campaign()` | `index` 0, `banked` 0, `status` `ready`, `level` é `LEVELS[0]` |
| `begin(mission)` | `status` `playing`; `mission.state` `running`; `mission.level` é `LEVELS[0]` |
| jogando a fase 1, `mission.score = 300`, `mission.state = 'won'`, `settle(mission)` | `index` 1, `banked` 300, `status` `next` |
| em seguida `settle(mission)` de novo | `index` 1, `banked` 300 (nada muda) |
| em seguida `begin(mission)` | `mission.level` é `LEVELS[1]`, `mission.duration` 60, `mission.score` 0 |
| jogando a fase 2 com `banked` 300, `score = 200`, `state = 'lost'`, `settle` | `index` 1, `banked` 300, `status` `retry` |
| em seguida `begin(mission)` | `mission.level` é `LEVELS[1]`, `status` `playing` |
| jogando a fase 3 com `banked` 700, `score = 500`, `state = 'won'`, `settle` | `index` 2, `banked` 1200, `status` `complete` |
| em seguida `begin(mission)` | `index` 0, `banked` 0, `mission.level` é `LEVELS[0]` |
| `settle(mission)` com `mission.state = 'running'` | nada muda, `status` `playing` |
| `total(mission)` jogando, `banked` 300 e `score` 150 | `450` |
| `total(mission)` com `status` `next`, `banked` 300 e `score` 300 | `300` |
| `restart(mission)` no meio da fase 2 | `index` 0, `banked` 0, `status` `ready`, `mission.state` `ready`, `mission.level` é `LEVELS[0]` |
| `new Campaign([A, B])` com duas fases de teste, vence a segunda | `status` `complete` |

#### Documentação
<!-- preenchida por green/refactor: o que mudou, como usar, decisões. Não existe doc fora daqui. -->
`Campaign` (`src/sim/campaign.js`) conduz as fases em sequência: `index`, `banked`, `status` (`ready`/`playing`/`next`/`retry`/`complete`), `level` (= `levels[index]`). `begin(mission)` reinicia a campanha se `complete` e chama `mission.reset('running', level)`; `settle(mission)` só age em `playing` com missão `won`/`lost` (idempotente porque sai de `playing`); `total(mission)` soma `banked` + placar só enquanto `playing`; `restart(mission)` volta à fase 1 em `ready`.
Uso: `campaign.begin(mission)` ao iniciar, `campaign.settle(mission)` a cada quadro/ao fim, `campaign.total(mission)` para o HUD. Complexidade máxima 5 (`settle`). Decisão: `levels` é guardado no construtor, permitindo campanhas de teste com 2 fases.

### T04 — Textos da campanha e ligação com a tela
**Depende de:** T03 · **Escopo de escrita:** `src/sim/screen.js`, `test/screen.test.js`, `src/main.js`, `src/scene.js`, `jogar/index.html`, `README.md`

`src/sim/screen.js` exporta funções puras (sem DOM):
- `clockText(seconds)`: `mm:ss` arredondando para cima; nunca negativo.
- `missionLabel(level)`: `MISSÃO 0N` com dois dígitos.
- `screenModel(campaign, mission)`: `{ eyebrow, title, description, action }` conforme a tabela. Com tudo `ready`, `title` e `description` são `null` (a página mantém o título e o texto de abertura).

Ligação (sem teste de unidade; conferida pelo build na entrega e pelo QA no fechamento):
- `src/main.js` cria uma `Campaign`; o botão principal e o gatilho no modo imersivo chamam `campaign.begin(mission)` (ou continuam, se pausado); ao terminar a missão chama `campaign.settle(mission)`; a sobreposição usa `screenModel`; o relógio usa `clockText(mission.duration - mission.elapsed)`; os pontos mostram `campaign.total(mission)`; sair do modo imersivo chama `campaign.restart(mission)`.
- `src/scene.js`: o painel 3D usa `mission.duration` no lugar de `DURATION` e mostra o nome da fase.
- `jogar/index.html`: o rótulo do cabeçalho (`.sector`) ganha um `id` e passa a mostrar o nome da fase em jogo.
- `README.md`: a abertura passa a descrever a campanha de três fases.

**Aceite**
- [ ] **Dado** um tempo em segundos **quando** chamo `clockText` **então** recebo `mm:ss` arredondado para cima e nunca negativo
- [ ] **Dado** a campanha em cada situação (pronta, pausada, próxima fase, repetir, concluída) **quando** chamo `screenModel` **então** recebo os textos da tabela
- [ ] **Dado** o jogo aberto no navegador **quando** venço a fase 1 **então** a tela mostra «Setor livre» e o botão «Próxima fase», e o botão abre a fase 2 com relógio de 01:00 (QA)
- [ ] **Dado** a fase 2 em jogo **quando** perco **então** a tela oferece «Repetir fase» e os pontos da fase 1 continuam no total (QA)
- [ ] **Dado** a fase 3 vencida **quando** a tela de fim aparece **então** mostra «Campanha concluída» com a pontuação final (QA)

**Entradas e saídas** (um teste por linha)
| Entrada | Saída esperada |
|---|---|
| `clockText(45)` | `'00:45'` |
| `clockText(75)` | `'01:15'` |
| `clockText(59.2)` | `'01:00'` |
| `clockText(0.4)` | `'00:01'` |
| `clockText(0)` e `clockText(-3)` | `'00:00'` |
| `missionLabel(LEVELS[1])` | `'MISSÃO 02'` |
| campanha nova, missão `ready` | `eyebrow` `'MISSÃO 01 ◆ CINTURÃO DE CÉRBERO'`, `title` `null`, `description` `null`, `action` `'Iniciar missão'` |
| fase 2 em jogo, missão `paused` | `eyebrow` `'MISSÃO 02 ◆ MARÉ DE TÁRTARO'`, `title` `'Pausado'`, `description` `'Pressione Esc ou continue quando estiver pronto.'`, `action` `'Continuar'` |
| `status` `next` depois de vencer a fase 1 com 300 | `eyebrow` `'MISSÃO 01 CONCLUÍDA'`, `title` `'Setor livre'`, `description` `'Pontuação: 300. Próximo setor: Maré de Tártaro.'`, `action` `'Próxima fase'` |
| `status` `retry` na fase 2 com `banked` 300 | `eyebrow` `'MISSÃO 02 INTERROMPIDA'`, `title` `'Escudo esgotado'`, `description` `'Pontuação da campanha: 300. Tente o setor de novo.'`, `action` `'Repetir fase'` |
| `status` `complete` com `banked` 1200 | `eyebrow` `'TRÊS SETORES LIVRES'`, `title` `'Campanha concluída'`, `description` `'Pontuação final: 1200.'`, `action` `'Jogar de novo'` |
| `status` `retry` depois de reiniciar a campanha (`restart`) | volta aos textos de campanha nova |

#### Documentação
<!-- preenchida por green/refactor: o que mudou, como usar, decisões. Não existe doc fora daqui. -->
`src/sim/screen.js` (puro, sem DOM): `clockText(seconds)` (`mm:ss`, arredonda para cima, nunca negativo), `missionLabel(level)` (`MISSÃO 0N`) e `screenModel(campaign, mission)` → `{ eyebrow, title, description, action }`. Escolhe o texto por `campaign.status` (`next`/`retry`/`complete`, uma função pequena por caso) e, fora deles, por `mission.state` (`paused` ou abertura, com `title`/`description` `null`). Complexidade máxima 3.
Ligação: `src/main.js` cria `Campaign`; `startMission` chama `campaign.begin(mission)` (botão, gatilho no modo imersivo e entrada em XR; o botão continua a pausa quando `paused`); `render` chama `campaign.settle(mission)` após `mission.step`; `restoreScreen` chama `campaign.restart(mission)`. `updateScreen` foi quebrada em `updateHud` (relógio via `clockText(mission.duration - mission.elapsed)`, pontos via `campaign.total`) e `showOverlay(screenModel(...))`; refaz a tela quando muda `state:status:index`. Na abertura o título e a descrição voltam aos do HTML. `src/scene.js`: o painel 3D usa `mission.duration` (sem `DURATION`) e mostra o nome da fase no título. `jogar/index.html`: `.sector` ganhou `id="sector"` e mostra `SETOR <FASE>`. `README.md` descreve a campanha de três fases.
Complexidade (antes → depois): `updateScreen` 11 → 4; `render` 15 → 15; `controllers` 14 → 14; `paint` (cena) 59 → 59. Decisão: o texto «Pontuação: N» usa `banked` (total da campanha). QA no navegador fica para o fechamento.

## Estado
<!-- tdd:estado:inicio -->
```json
{
  "schema": 1,
  "sprint": "sprint-02-campanha-tres-fases",
  "story": "story-01-campanha-em-sequencia",
  "status": "em_execucao",
  "modo": {
    "valor": "grafo",
    "motivo": "G1: testes pelo Codex (openai) e implementação pelo Claude (anthropic); G3: 4 tasks ou mais",
    "criterios": [
      "G1"
    ],
    "por": "esteira-tdd",
    "quando": "2026-12-13T04:36:10Z",
    "trocado_de": null
  },
  "publicada": true,
  "limite_voltas": 3,
  "toca": {
    "tela": true,
    "auth": false,
    "dados": false
  },
  "aprovacoes": [
    {
      "por": "Victor Persike",
      "quando": "2026-12-13T04:36:04Z",
      "de": "refinamento",
      "tasks": [
        "T01",
        "T02",
        "T03",
        "T04"
      ]
    }
  ],
  "tasks": {
    "T01": {
      "titulo": "Fases como dados e validador de fase",
      "depende_de": [],
      "escopo": [
        "src/sim/levels.js",
        "src/levels/fase-2.json",
        "src/levels/fase-3.json",
        "test/levels.test.js"
      ],
      "status": "entregue",
      "rodada": 0,
      "pendentes": [],
      "voltas": {},
      "reforco": false,
      "nos": {
        "red": {
          "no": "red",
          "resultado": "pass",
          "executor": "codex",
          "modelo": "gpt-6.2-astra",
          "fornecedor": "openai",
          "evidencia": "node --test test/levels.test.js → 18 de 18 testes novos falharam por ERR_ASSERTION. Na fase válida mínima, validateLevel retornou undefined e o esperado era []. node --test \"test/**/*.test.js\" → 22 testes anteriores passaram e somente os 18 novos falharam. test/levels.test.js travado.",
          "quando": "2026-12-13T04:37:11Z",
          "rodada": 0
        },
        "green": {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "node --test \"test/**/*.test.js\" → 40 passando, 0 falhando (22 antigos + 18 de test/levels.test.js); testes travados inalterados",
          "quando": "2026-12-13T04:38:07Z",
          "rodada": 0
        },
        "refactor": {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Nada a refatorar: levels.js ja pequeno e sem duplicacao. node --test: 40 passando, 0 falhando. cc.mjs src/sim/levels.js: objectProblems=7, validateLevel=9, arrow=4; maior complexidade tocada = 9 (teto 10).",
          "quando": "2026-12-13T04:38:39Z",
          "rodada": 0
        },
        "mutacao": {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 89.11% ≥ piso 80.0% (mortos=90 sobreviventes=11 sem_cobertura=0 outros=0; rodada: npm mut.mjs --diff em src/sim/levels.js)",
          "quando": "2026-12-13T04:39:15Z",
          "rodada": 0
        },
        "complexidade": {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 3 função(ões) tocada(s), maior=9, teto=10",
          "quando": "2026-12-13T04:39:18Z",
          "rodada": 0
        },
        "entrega": {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "verificar-testes ok; node --test 40 verdes; build de conferencia ok; lint inexistente no projeto; diff dentro do escopo; doc T01 preenchida",
          "quando": "2026-12-13T04:40:02Z",
          "rodada": 0
        }
      },
      "testes_travados": {
        "test/levels.test.js": "b8d7b1393906f8ddce3e80df6a22aed0152bbc2a166c70914fe63544a4faccdf"
      },
      "commit": "6ed079c186bfbb34826ebd8006a997c71ed3328c",
      "historico": [
        {
          "no": "red",
          "resultado": "pass",
          "executor": "codex",
          "modelo": "gpt-6.2-astra",
          "fornecedor": "openai",
          "evidencia": "node --test test/levels.test.js → 18 de 18 testes novos falharam por ERR_ASSERTION. Na fase válida mínima, validateLevel retornou undefined e o esperado era []. node --test \"test/**/*.test.js\" → 22 testes anteriores passaram e somente os 18 novos falharam. test/levels.test.js travado.",
          "quando": "2026-12-13T04:37:11Z",
          "rodada": 0
        },
        {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "node --test \"test/**/*.test.js\" → 40 passando, 0 falhando (22 antigos + 18 de test/levels.test.js); testes travados inalterados",
          "quando": "2026-12-13T04:38:07Z",
          "rodada": 0
        },
        {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Nada a refatorar: levels.js ja pequeno e sem duplicacao. node --test: 40 passando, 0 falhando. cc.mjs src/sim/levels.js: objectProblems=7, validateLevel=9, arrow=4; maior complexidade tocada = 9 (teto 10).",
          "quando": "2026-12-13T04:38:39Z",
          "rodada": 0
        },
        {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 89.11% ≥ piso 80.0% (mortos=90 sobreviventes=11 sem_cobertura=0 outros=0; rodada: npm mut.mjs --diff em src/sim/levels.js)",
          "quando": "2026-12-13T04:39:15Z",
          "rodada": 0
        },
        {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 3 função(ões) tocada(s), maior=9, teto=10",
          "quando": "2026-12-13T04:39:18Z",
          "rodada": 0
        },
        {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "verificar-testes ok; node --test 40 verdes; build de conferencia ok; lint inexistente no projeto; diff dentro do escopo; doc T01 preenchida",
          "quando": "2026-12-13T04:40:02Z",
          "rodada": 0
        }
      ]
    },
    "T02": {
      "titulo": "A missão joga a fase recebida",
      "depende_de": [
        "T01"
      ],
      "escopo": [
        "src/mission.js",
        "test/mission-level.test.js"
      ],
      "status": "entregue",
      "rodada": 0,
      "pendentes": [],
      "voltas": {},
      "reforco": false,
      "nos": {
        "red": {
          "no": "red",
          "resultado": "pass",
          "executor": "codex",
          "modelo": "gpt-6.2-astra",
          "fornecedor": "openai",
          "evidencia": "node --test test/mission-level.test.js → 11 falhas por ERR_ASSERTION. Ao passar de 45,5 s na fase de 60 s, a missão retornou won e o esperado era running. Suíte completa: 40 testes anteriores passaram, incluindo os 22 de test/mission.test.js, intacto. test/mission-level.test.js travado.",
          "quando": "2026-12-13T04:40:59Z",
          "rodada": 0
        },
        "green": {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "node --test 'test/**/*.test.js' -> 51 passando, 0 falhando (22 de mission.test.js intactos + 10 de mission-level); verificar-testes T02 alterados=[]; cc.mjs mission.js: step 20->15, advanceTarget 17 (igual), spawnDueWaves 6; doc T02 preenchida",
          "quando": "2026-12-13T04:41:47Z",
          "rodada": 0
        },
        "refactor": {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Nada a refatorar: o diff (src/mission.js) ja extrai spawnDueWaves de step. node --test 'test/**/*.test.js': 51 pass, 0 fail (inclui os 22 de mission.test.js intactos). cc.mjs src/mission.js: maior complexidade tocada = step 15 (era 20, nao piorou), spawnDueWaves 6 (nova, <=10), reset 5, duration 1; advanceTarget 17 intocada (debito legado, igual ao commit anterior).",
          "quando": "2026-12-13T04:42:16Z",
          "rodada": 0
        },
        "complexidade": {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 4 função(ões) tocada(s), maior=6, teto=10",
          "quando": "2026-12-13T04:42:57Z",
          "rodada": 0
        },
        "mutacao": {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 87.18% ≥ piso 80.0% | mortos=34 sobreviventes=5 sem_cobertura=0 outros=0",
          "quando": "2026-12-13T04:43:04Z",
          "rodada": 0
        },
        "entrega": {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "verificar-testes ok; node --test 51 verdes; build de conferencia ok (reports/build); lint nao existe no projeto; diff dentro do escopo (mission.js, mission-level.test.js, story)",
          "quando": "2026-12-13T04:45:03Z",
          "rodada": 0
        }
      },
      "testes_travados": {
        "test/mission-level.test.js": "808aed5d3db2e81b015ce643319dd6da4e6854b85258e057eaa033e64660d761"
      },
      "commit": "2aa4b1a036fa4b9bd4375c4bcd2565a338f2c668",
      "historico": [
        {
          "no": "red",
          "resultado": "pass",
          "executor": "codex",
          "modelo": "gpt-6.2-astra",
          "fornecedor": "openai",
          "evidencia": "node --test test/mission-level.test.js → 11 falhas por ERR_ASSERTION. Ao passar de 45,5 s na fase de 60 s, a missão retornou won e o esperado era running. Suíte completa: 40 testes anteriores passaram, incluindo os 22 de test/mission.test.js, intacto. test/mission-level.test.js travado.",
          "quando": "2026-12-13T04:40:59Z",
          "rodada": 0
        },
        {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "node --test 'test/**/*.test.js' -> 51 passando, 0 falhando (22 de mission.test.js intactos + 10 de mission-level); verificar-testes T02 alterados=[]; cc.mjs mission.js: step 20->15, advanceTarget 17 (igual), spawnDueWaves 6; doc T02 preenchida",
          "quando": "2026-12-13T04:41:47Z",
          "rodada": 0
        },
        {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Nada a refatorar: o diff (src/mission.js) ja extrai spawnDueWaves de step. node --test 'test/**/*.test.js': 51 pass, 0 fail (inclui os 22 de mission.test.js intactos). cc.mjs src/mission.js: maior complexidade tocada = step 15 (era 20, nao piorou), spawnDueWaves 6 (nova, <=10), reset 5, duration 1; advanceTarget 17 intocada (debito legado, igual ao commit anterior).",
          "quando": "2026-12-13T04:42:16Z",
          "rodada": 0
        },
        {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 4 função(ões) tocada(s), maior=6, teto=10",
          "quando": "2026-12-13T04:42:57Z",
          "rodada": 0
        },
        {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 87.18% ≥ piso 80.0% | mortos=34 sobreviventes=5 sem_cobertura=0 outros=0",
          "quando": "2026-12-13T04:43:04Z",
          "rodada": 0
        },
        {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "verificar-testes ok; node --test 51 verdes; build de conferencia ok (reports/build); lint nao existe no projeto; diff dentro do escopo (mission.js, mission-level.test.js, story)",
          "quando": "2026-12-13T04:45:03Z",
          "rodada": 0
        }
      ]
    },
    "T03": {
      "titulo": "Campanha em sequência",
      "depende_de": [
        "T02"
      ],
      "escopo": [
        "src/sim/campaign.js",
        "test/campaign.test.js"
      ],
      "status": "entregue",
      "rodada": 0,
      "pendentes": [],
      "voltas": {},
      "reforco": false,
      "nos": {
        "red": {
          "no": "red",
          "resultado": "pass",
          "executor": "codex",
          "modelo": "gpt-6.2-astra",
          "fornecedor": "openai",
          "evidencia": "node --test test/campaign.test.js → 14 falhas por ERR_ASSERTION, uma por linha da tabela da T03. Durante a fase 2, total(mission) retornou undefined para 300 pontos guardados e 150 atuais; esperado 450. node --test \"test/**/*.test.js\" → 51 testes anteriores passaram e somente os 14 novos falharam. test/campaign.test.js travado.",
          "quando": "2026-12-13T04:46:00Z",
          "rodada": 0
        },
        "green": {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "node --test \"test/**/*.test.js\" → 65 passando, 0 falhando (14 de campaign.test.js verdes, sem regressão); cc.mjs src/sim/campaign.js → complexidade máxima 5 (settle), teto 10; escopo: só src/sim/campaign.js + Documentação da T03",
          "quando": "2026-12-13T04:46:46Z",
          "rodada": 0
        },
        "refactor": {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Nada a refatorar: campaign.js (novo, 48 linhas) ja enxuto, sem aninhamento nem duplicacao relevante. node --test \"test/**/*.test.js\" -> 65 passando, 0 falhando. cc.mjs src/sim/campaign.js -> maior complexidade tocada = 5 (settle); demais 1-2; teto 10. Nenhum arquivo alterado.",
          "quando": "2026-12-13T04:47:13Z",
          "rodada": 0
        },
        "complexidade": {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 6 função(ões) tocada(s), maior=5, teto=10",
          "quando": "2026-12-13T04:47:49Z",
          "rodada": 0
        },
        "mutacao": {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 100.0% ≥ piso 80.0% (mortos=47 sobreviventes=0 sem_cobertura=0 outros=0)",
          "quando": "2026-12-13T04:47:49Z",
          "rodada": 0
        },
        "entrega": {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "verificar-testes ok; 65 testes verdes; build ok (sem lint no projeto); diff dentro do escopo; documentação preenchida",
          "quando": "2026-12-13T04:48:40Z",
          "rodada": 0
        }
      },
      "testes_travados": {
        "test/campaign.test.js": "166cd074dc6df269a314189071fdd87f61fde96e053464f87c3a2fecaf3cb602"
      },
      "commit": "20138ba7a42b0355fc3bbcfc75d864dcd6f46818",
      "historico": [
        {
          "no": "red",
          "resultado": "pass",
          "executor": "codex",
          "modelo": "gpt-6.2-astra",
          "fornecedor": "openai",
          "evidencia": "node --test test/campaign.test.js → 14 falhas por ERR_ASSERTION, uma por linha da tabela da T03. Durante a fase 2, total(mission) retornou undefined para 300 pontos guardados e 150 atuais; esperado 450. node --test \"test/**/*.test.js\" → 51 testes anteriores passaram e somente os 14 novos falharam. test/campaign.test.js travado.",
          "quando": "2026-12-13T04:46:00Z",
          "rodada": 0
        },
        {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "node --test \"test/**/*.test.js\" → 65 passando, 0 falhando (14 de campaign.test.js verdes, sem regressão); cc.mjs src/sim/campaign.js → complexidade máxima 5 (settle), teto 10; escopo: só src/sim/campaign.js + Documentação da T03",
          "quando": "2026-12-13T04:46:46Z",
          "rodada": 0
        },
        {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Nada a refatorar: campaign.js (novo, 48 linhas) ja enxuto, sem aninhamento nem duplicacao relevante. node --test \"test/**/*.test.js\" -> 65 passando, 0 falhando. cc.mjs src/sim/campaign.js -> maior complexidade tocada = 5 (settle); demais 1-2; teto 10. Nenhum arquivo alterado.",
          "quando": "2026-12-13T04:47:13Z",
          "rodada": 0
        },
        {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 6 função(ões) tocada(s), maior=5, teto=10",
          "quando": "2026-12-13T04:47:49Z",
          "rodada": 0
        },
        {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 100.0% ≥ piso 80.0% (mortos=47 sobreviventes=0 sem_cobertura=0 outros=0)",
          "quando": "2026-12-13T04:47:49Z",
          "rodada": 0
        },
        {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "verificar-testes ok; 65 testes verdes; build ok (sem lint no projeto); diff dentro do escopo; documentação preenchida",
          "quando": "2026-12-13T04:48:40Z",
          "rodada": 0
        }
      ]
    },
    "T04": {
      "titulo": "Textos da campanha e ligação com a tela",
      "depende_de": [
        "T03"
      ],
      "escopo": [
        "src/sim/screen.js",
        "test/screen.test.js",
        "src/main.js",
        "src/scene.js",
        "jogar/index.html",
        "README.md"
      ],
      "status": "em_execucao",
      "rodada": 0,
      "pendentes": [
        "entrega"
      ],
      "voltas": {},
      "reforco": false,
      "nos": {
        "red": {
          "no": "red",
          "resultado": "pass",
          "executor": "codex",
          "modelo": "gpt-6.2-astra",
          "fornecedor": "openai",
          "evidencia": "node --test test/screen.test.js → 12 testes novos falharam por ERR_ASSERTION, um por linha da tabela. clockText(59.2) retornou undefined e o esperado era 01:00. node --test \"test/**/*.test.js\" → 65 anteriores passaram e somente os 12 novos falharam. test/screen.test.js travado.",
          "quando": "2026-12-13T04:49:36Z",
          "rodada": 0
        },
        "green": {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "node --test 'test/**/*.test.js' -> 77 passando, 0 falhando; npm run build -- --outDir reports/build --emptyOutDir -> ok; cc: updateScreen 11->4, render 15->15, controllers 14->14, paint 59->59",
          "quando": "2026-12-13T04:51:40Z",
          "rodada": 0
        },
        "refactor": {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "node --test: 77 passando, 0 falhando; npm run build -- --outDir reports/build --emptyOutDir: built in 17.70s, verde. Refatorei só a duplicacao do eyebrow em src/sim/screen.js (helper levelEyebrow). cc.mjs (atual vs --base HEAD): updateScreen 11->4, showOverlay 6, screen.js max 3; render 15->15, controllers 14->14, paint(scene) 59->59 (nao pioraram). Maior complexidade tocada = 6 (showOverlay).",
          "quando": "2026-12-13T04:53:14Z",
          "rodada": 0
        },
        "mutacao": {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 100.0% ≥ piso 80.0% | mortos=48 sobreviventes=0 sem_cobertura=0 outros=0 (mut.mjs --diff: src/sim/screen.js, 48 mutantes)",
          "quando": "2026-12-13T04:53:53Z",
          "rodada": 0
        },
        "complexidade": {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 18 função(ões) tocada(s), maior=59, teto=10; DÉBITO src/main.js:157 render cc=15 (antes 15, não piorou); DÉBITO src/scene.js:328 paint cc=59 (antes 59, não piorou)",
          "quando": "2026-12-13T04:53:56Z",
          "rodada": 0
        }
      },
      "testes_travados": {
        "test/screen.test.js": "668ebecbe889ff0c80459e886fa956c254a7eb584f4564d8b3f5875852aca231"
      },
      "commit": null,
      "historico": [
        {
          "no": "red",
          "resultado": "pass",
          "executor": "codex",
          "modelo": "gpt-6.2-astra",
          "fornecedor": "openai",
          "evidencia": "node --test test/screen.test.js → 12 testes novos falharam por ERR_ASSERTION, um por linha da tabela. clockText(59.2) retornou undefined e o esperado era 01:00. node --test \"test/**/*.test.js\" → 65 anteriores passaram e somente os 12 novos falharam. test/screen.test.js travado.",
          "quando": "2026-12-13T04:49:36Z",
          "rodada": 0
        },
        {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "node --test 'test/**/*.test.js' -> 77 passando, 0 falhando; npm run build -- --outDir reports/build --emptyOutDir -> ok; cc: updateScreen 11->4, render 15->15, controllers 14->14, paint 59->59",
          "quando": "2026-12-13T04:51:40Z",
          "rodada": 0
        },
        {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "node --test: 77 passando, 0 falhando; npm run build -- --outDir reports/build --emptyOutDir: built in 17.70s, verde. Refatorei só a duplicacao do eyebrow em src/sim/screen.js (helper levelEyebrow). cc.mjs (atual vs --base HEAD): updateScreen 11->4, showOverlay 6, screen.js max 3; render 15->15, controllers 14->14, paint(scene) 59->59 (nao pioraram). Maior complexidade tocada = 6 (showOverlay).",
          "quando": "2026-12-13T04:53:14Z",
          "rodada": 0
        },
        {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 100.0% ≥ piso 80.0% | mortos=48 sobreviventes=0 sem_cobertura=0 outros=0 (mut.mjs --diff: src/sim/screen.js, 48 mutantes)",
          "quando": "2026-12-13T04:53:53Z",
          "rodada": 0
        },
        {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 18 função(ões) tocada(s), maior=59, teto=10; DÉBITO src/main.js:157 render cc=15 (antes 15, não piorou); DÉBITO src/scene.js:328 paint cc=59 (antes 59, não piorou)",
          "quando": "2026-12-13T04:53:56Z",
          "rodada": 0
        }
      ]
    }
  },
  "fechamento": {
    "rodada": 0,
    "pendentes": [],
    "voltas": {},
    "nos": {},
    "historico": []
  },
  "parada": null
}
```
<!-- tdd:estado:fim -->
