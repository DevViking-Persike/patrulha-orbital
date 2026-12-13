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

### T05 — Validador recusa fase incompleta sem lançar
**Depende de:** T04 · **Escopo de escrita:** `src/sim/levels.js`, `test/levels-incomplete.test.js`

Correção do bloqueante 1 da revisão cruzada (rodada 1). `validateLevel` nunca lança: estrutura incompleta vira problema na lista, e as demais regras continuam sendo avaliadas no que for possível.
- fase sem `formations` (ou que não é lista) → problema com `ondas`;
- onda sem `objects` (ou que não é lista) → problema com `objetos`;
- onda sem `at` numérico → problema com `ordem`;
- objeto que não é lista de três itens, ou com x ou y que não são números finitos → problema com `coordenada`.

**Aceite**
- [ ] **Dado** uma onda sem `objects` **quando** valido a fase **então** recebo um problema que cita os objetos, sem exceção
- [ ] **Dado** um objeto sem coordenadas ou com coordenada que não é número **quando** valido **então** recebo um problema que cita a coordenada
- [ ] **Dado** uma fase sem `formations` **quando** valido **então** recebo um problema que cita as ondas
- [ ] **Dado** as três fases do jogo **quando** valido **então** a lista continua vazia

**Entradas e saídas** (um teste por linha; fase base `{ duration: 30, formations: [...] }`)
| Entrada | Saída esperada |
|---|---|
| onda `{ at: 1 }` | não lança; 1 problema; o texto contém `objetos` |
| onda `{ at: 1, objects: 'drone' }` | 1 problema; o texto contém `objetos` |
| objeto `['rock']` | 1 problema; o texto contém `coordenada` |
| objeto `['rock', 0]` | 1 problema; o texto contém `coordenada` |
| objeto `['rock', 'a', 0]` | 1 problema; o texto contém `coordenada` |
| objeto `['rock', 0, NaN]` | 1 problema; o texto contém `coordenada` |
| objeto `'rock'` (texto no lugar da lista) | 1 problema; o texto contém `coordenada` |
| onda `{ objects: [['drone', 0, 0]] }` (sem `at`) | 1 problema; o texto contém `ordem` |
| fase `{ duration: 30 }` | não lança; 1 problema; o texto contém `ondas` |
| fase `{ duration: 30, formations: null }` | 1 problema; o texto contém `ondas` |
| onda `{ at: 1 }` seguida de onda válida com `['asteroide', 0, 0]` | 2 problemas: um com `objetos`, outro com `tipo` |
| `validateLevel(LEVELS[i])`, i = 0, 1, 2 | `[]` |

#### Documentação
<!-- preenchida por green/refactor: o que mudou, como usar, decisões. Não existe doc fora daqui. -->
`validateLevel` (`src/sim/levels.js`) nunca lança diante de fase incompleta: estrutura faltante vira problema na lista e as demais regras seguem. Fase sem `formations` (ou não lista) devolve `['ondas ausentes: formações não é uma lista']`. Por onda: `waveProblems` (ordem: `at` precisa ser número >= 0 e não menor que o da anterior; texto contém «ordem») e `objectProblems` (sem lista em `objects` → «objetos ausentes»); cada objeto passa por `singleObjectProblems`, que exige lista com x e y finitos (senão «coordenada inválida» e pula as checagens de tipo/limite) e mantém as regras de tipo e limite. `objectsOf` trata `objects` ausente como lista vazia na contagem da janela do reservatório.
Decisão: a «lista de três itens» é garantida pelo exigir x e y finitos; não há checagem de tamanho exato (nenhum teste a distingue). Complexidade (antes → depois): `validateLevel` 9 → 9 (checagens em funções novas: `waveProblems` 1, `outOfOrder` 4, `singleObjectProblems` 7, `hasCoordinates` 3, `objectProblems` 2, `objectsOf` 2).

### T06 — O painel 3D mostra o total da campanha
**Depende de:** T05 · **Escopo de escrita:** `src/sim/screen.js`, `test/panel.test.js`, `src/scene.js`, `src/main.js`, `src/mission.js`, `src/sim/levels.js`

Correção do bloqueante 3 da revisão cruzada (o painel visível na cabine e no modo imersivo mostrava só os pontos da fase) e da sugestão sobre a identidade da fase inicial.

`src/sim/screen.js` ganha `panelModel(campaign, mission, mode)` (função pura; `mode` é `screen`, `vr` ou `ar`): `{ title, line, hint, score, countdown }`.
- `title`: `'PATRULHA ORBITAL ◆ '` + nome de `mission.level` em maiúsculas.
- `score`: `campaign.total(mission)`.
- `countdown`: segundos restantes arredondados para cima, nunca negativo.
- `line` e `hint`: conforme a tabela.

Ligação (build na entrega e QA no fechamento): `createScene` recebe a campanha e o painel 3D usa `panelModel`; `src/main.js` passa a campanha. A fase padrão de `Mission` passa a ser o **mesmo objeto** de `LEVELS[0]` (definida num lugar só; `mission.js` continua sem importar `levels.js`).

**Aceite**
- [ ] **Dado** a fase 2 em jogo com 300 pontos guardados e 100 na fase **quando** leio o painel **então** os pontos valem 400
- [ ] **Dado** cada situação da campanha e cada modo **quando** leio o painel **então** recebo a linha e a dica da tabela
- [ ] **Dado** uma missão nova **quando** leio a fase **então** é o mesmo objeto de `LEVELS[0]`
- [ ] **Dado** a cabine ou o modo imersivo na fase 2 **quando** olho o painel 3D **então** os pontos são os mesmos da telemetria da página (QA)

**Entradas e saídas** (um teste por linha)
| Entrada | Saída esperada |
|---|---|
| jogando a fase 1, `score` 150, `elapsed` 0, modo `screen` | `title` `'PATRULHA ORBITAL ◆ CINTURÃO DE CÉRBERO'`, `line` `'Atravesse o setor'`, `hint` `'C · alternar cabine / externa'`, `score` 150, `countdown` 45 |
| jogando a fase 2, `banked` 300, `score` 100, `elapsed` 12.3, modo `vr` | `title` `'PATRULHA ORBITAL ◆ MARÉ DE TÁRTARO'`, `score` 400, `countdown` 48, `hint` `'Analógico · mover   Gatilho · atirar   A · câmera'` |
| jogando, modo `ar` | `hint` `'Analógico · mover   Gatilho · atirar'` |
| missão `paused` | `line` `'Pausado'` |
| missão `ready`, campanha nova | `line` `'Treino de voo'`, `score` 0 |
| `status` `next` (venceu a fase 1 com 300), modo `vr` | `line` `'Setor livre'`, `hint` `'Gatilho para a próxima fase'`, `score` 300, `title` ainda com `CINTURÃO DE CÉRBERO` |
| `status` `next`, modo `screen` | `hint` `'Volte ao menu para continuar'` |
| `status` `retry` na fase 2 com `banked` 300, modo `vr` | `line` `'Escudo esgotado'`, `hint` `'Gatilho para repetir a fase'`, `score` 300 |
| `status` `complete` com `banked` 1200, modo `ar` | `line` `'Campanha concluída'`, `hint` `'Gatilho para jogar de novo'`, `score` 1200 |
| `elapsed` maior que `duration` | `countdown` 0 |
| `new Mission().level` | `strictEqual` a `LEVELS[0]` |
| `new Mission().level.id` e `.name` | `'cerbero'` e `'Cinturão de Cérbero'` |

#### Documentação
<!-- preenchida por green/refactor: o que mudou, como usar, decisões. Não existe doc fora daqui. -->
**O que mudou:** `panelModel(campaign, mission, mode)` em `src/sim/screen.js` devolve `{ title, line, hint, score, countdown }` (título com o nome da fase, pontos = `campaign.total`, contagem arredondada para cima e nunca negativa; linha e dica por situação da campanha e modo). `FIRST_LEVEL` agora é exportada por `src/mission.js` (id `'cerbero'`, `bodies: []`) e é o `LEVELS[0]` de `src/sim/levels.js`: a fase inicial existe num lugar só e `mission.js` não importa `levels.js`. `createScene(container, mission, campaign, models)` recebe a campanha; o painel 3D usa `panelModel` e mantém o texto da gravidade à direita da linha de status. `src/main.js` passa a campanha.
**Como usar:** `panelModel(campaign, mission, 'screen' | 'vr' | 'ar')`.
**Decisões:** sem teste de unidade para a ligação (conferida por build e QA). Dica de `retry`/`complete`/`next` na tela (modo `screen`) é a mesma, 'Volte ao menu para continuar'; nos modos imersivos vem do gatilho. As linhas 'Missão concluída' e a dica antiga 'Volte ao menu para jogar de novo' deixaram de existir no painel, pois a campanha assume (Setor livre / Escudo esgotado / Campanha concluída).

### T07 — Recusa do modo imersivo preserva a campanha
**Depende de:** T06 · **Escopo de escrita:** `src/sim/immersive.js`, `test/immersive.test.js`, `src/main.js`

Correção do bloqueante 2 da revisão cruzada (se o navegador recusava a sessão depois de uma vitória, a campanha voltava à fase 1) e da sugestão sobre `innerHTML`.

`src/sim/immersive.js` exporta `async function enterImmersive({ request, prepare, start, onEnd })`, sem DOM nem Three.js:
1. `session = await request()`. Se rejeitar: devolve `{ entered: false, error }` e não chama mais nada.
2. `await prepare(session)`. Se lançar: chama `session.end()` (ignorando falha dele), não registra o `onEnd`, não chama `start` e devolve `{ entered: false, error, session }`.
3. Deu certo: registra `session.addEventListener('end', onEnd, { once: true })`, chama `start(session)` e devolve `{ entered: true, session }`.
A função nunca lança.

Ligação (build na entrega e QA no fechamento), em `src/main.js`:
- `enterXR` usa `enterImmersive`. Quando `entered` é falso, limpa só o estado imersivo (sessão ativa, modo da cena de volta para tela), mostra a mensagem de erro e **não** mexe na campanha nem na missão. Encerrar uma sessão que chegou a começar continua reiniciando a campanha.
- Os textos que vêm do modelo de tela entram como texto (`textContent`); só a abertura reaproveita o HTML original da página. A leitura sem uso de `initialEyebrow` sai.

**Aceite**
- [ ] **Dado** o pedido de sessão recusado **quando** tento entrar no modo imersivo **então** nada mais é chamado e o resultado diz que não entrou
- [ ] **Dado** a preparação da sessão falhando **quando** tento entrar **então** a sessão é encerrada, o reinício não é registrado e a missão não começa
- [ ] **Dado** tudo certo **quando** entro **então** o reinício fica registrado para o fim da sessão e a missão começa
- [ ] **Dado** a fase 1 vencida no navegador **quando** o modo imersivo é recusado **então** «Próxima fase» ainda abre a fase 2 com os pontos guardados (QA)

**Entradas e saídas** (um teste por linha; `request`, `prepare`, `start`, `onEnd` e a sessão são dublês que registram as chamadas)
| Entrada | Saída esperada |
|---|---|
| `request` rejeita com erro `E` | `{ entered: false, error: E }`; `prepare`, `start` e `onEnd` não chamados |
| `prepare` lança `E` | `entered` false, `error` `E`, `session` é a sessão; `session.end` chamado 1 vez; `start` não chamado; nenhum ouvinte de `end` registrado |
| `prepare` lança e `session.end()` rejeita | não lança; `entered` false |
| tudo certo | `{ entered: true, session }`; ordem das chamadas: `request`, `prepare`, registro do ouvinte de `end`, `start` |
| tudo certo | o ouvinte é registrado para `'end'`, com `onEnd` e a opção `{ once: true }` |
| tudo certo | `prepare` e `start` recebem a sessão |
| tudo certo e depois o evento `end` dispara | `onEnd` chamado 1 vez |
| `request` rejeita | `onEnd` nunca é chamado |

#### Documentação
**O que mudou.** `src/sim/immersive.js` agora tem `enterImmersive({ request, prepare, start, onEnd })`: pede a sessão (recusa devolve `{ entered: false, error }`), prepara (falha encerra a sessão ignorando erro do `end` e devolve `{ entered: false, error, session }`), registra `end` com `{ once: true }`, chama `start(session)` e devolve `{ entered: true, session }`. Nunca lança.
Em `src/main.js`, `enterXR` usa `enterImmersive`: `request` abre a sessão; `prepare` (`prepareSession`) marca sessão ativa, modo da cena e `setSession`, e lança se a sessão não estiver apresentando; `start` (`startSession`) registra `visibilitychange`, limpa `keys` e chama `startMission`; `onEnd` é `restoreScreen`. Quando não entra, `clearImmersive()` zera só o estado imersivo (sessão ativa, relógio do quadro, gatilhos, `xrMode`, cena para `screen`) e mostra a mensagem de erro, sem tocar na campanha nem na missão. `restoreScreen` = `clearImmersive` + `campaign.restart` + `updateScreen`, só no fim de uma sessão que começou.
`showOverlay`: eyebrow montado com nós de texto (o losango continua em `<span>`); título, descrição e ação entram com `textContent`; só a abertura reaproveita o HTML original (`initialTitle`, `initialDescription`, seta). Removida a leitura sem uso `initialEyebrow`.
**Decisões.** Sem ramos além do exigido pelos testes em `immersive.js`. Complexidade em `main.js`: `enterXR` 9 -> 5, `showOverlay` 6 -> 3, `restoreScreen` 1 -> 1; funções novas todas <= 3.


### T08 — Mutação em 100% em tudo que a sprint mudou
**Depende de:** T07 · **Escopo de escrita:** `test/reforco-mutacao.test.js`, `src/mission.js`, `src/sim/levels.js`, `src/sim/campaign.js`, `src/sim/screen.js`, `src/sim/gravity.js`, `src/sim/instruments.js`, `src/sim/immersive.js`

Pedido do dono durante a execução: o piso de mutação passou de 80% para 100% (`piso_mutacao` em `.spec/tdd/config.json`). As tasks seguintes já são cobradas em 100% nas linhas que alteram. Esta task cobre o que foi entregue antes da mudança: T01 a T04 desta story e T01 a T06 da story 02, que passaram com notas entre 80% e 98,5%.

**Como esta task anda na esteira (difere de uma task comum):**
- **red** trabalha como no "Modo reforço" da skill `tdd-red`: roda a mutação completa (`node tools/qualidade/mut.mjs`, sem `--diff`), lista os mutantes vivos nas linhas que a sprint mudou (`python3 .opennjord/tools/tdd/mutacao_diff.py --base e265093`) e escreve em `test/reforco-mutacao.test.js` um teste que **passa no código atual** e falha com a troca de cada mutante (conferido aplicando a troca à mão e desfazendo). Testes já existentes não são editados.
- **green** só age sobre o mutante que nenhum teste consegue matar porque a troca não muda o comportamento (equivalente): reescreve o trecho sem a redundância ou, quando a reescrita piora a leitura, marca a linha com `// Stryker disable next-line <Mutador>: <motivo>`. Cada marcação entra na Documentação com o motivo.
- **mutacao** mede a sprint inteira, não só o diff da task: `node tools/qualidade/mut.mjs` e depois `python3 .opennjord/tools/tdd/mutacao_diff.py --base e265093`.

**Aceite**
- [ ] **Dado** o código ao fim da T07 **quando** rodo a mutação completa e julgo as linhas mudadas desde `e265093` **então** a nota é 100% (nenhum sobrevivente, nenhum sem cobertura)
- [ ] **Dado** um mutante marcado como equivalente **quando** leio a Documentação **então** encontro o arquivo, a linha, o mutador e o motivo
- [ ] **Dado** a suíte inteira **quando** rodo os testes **então** todos passam, e os testes travados das outras tasks seguem intactos

**Entradas e saídas**
| Entrada | Saída esperada |
|---|---|
| `node tools/qualidade/mut.mjs` e `mutacao_diff.py --base e265093` | `MUTACAO: PASS — nota 100.0%`, sobreviventes 0, sem cobertura 0 |
| cada mutante vivo antes desta task | morto por um teste de `test/reforco-mutacao.test.js` ou registrado como equivalente na Documentação |
| `node --test "test/**/*.test.js"` | 0 falhando |

#### Documentação
Os 45 mutantes vivos do red foram tratados: 39 morrem nos testes de `test/reforco-mutacao.test.js` e seis são equivalentes (nenhum teste distingue a troca do original). Tratamento dos seis:

| Arquivo:linha | Mutador | Decisão | Motivo |
|---|---|---|---|
| `src/mission.js:32` (`createPool`) | BooleanLiteral (#23) | `// Stryker disable next-line BooleanLiteral` | `reset()` desativa todo o pool antes de ele ser exposto; o `active` inicial não é observável. Remover o campo mudaria o formato dos itens do pool. |
| `src/sim/instruments.js:29` (`gravityReadout`) | MethodExpression (#574) | Reescrito: removido o `.filter(body => body.active !== false)` | `pullAt` e `strongest` (via `pullAt`) já ignoram corpos inativos; o filtro era redundante. |
| `src/sim/instruments.js:29` | ConditionalExpression (#578) | Idem (mesma linha removida) | Mesma redundância do filtro. |
| `src/sim/instruments.js:34` (`gravityReadout`) | OptionalChaining (#592) | Reescrito: `strongest(...)?.name` virou `strongest(...).name` | Com `active` verdadeiro a força é positiva, logo há um corpo; `strongest` nunca devolve `null` nesse ramo. |
| `src/sim/levels.js:20` (`HECATE_MOONS`) | ArithmeticOperator (#616) | `// Stryker disable next-line ArithmeticOperator` | `side` vale só +1 ou -1; `8.5 * side` e `8.5 / side` coincidem. A alternativa (ternário com dois literais) piora a leitura. |
| `src/sim/levels.js:134` (`validateLevel`) | EqualityOperator (#863) | `// Stryker disable next-line EqualityOperator` | A iteração extra (`from === waves.length`) tem janela vazia, contagem 0 e nenhum problema; o resultado não muda. |

Conferência: 224 testes passando; mutação completa + `mutacao_diff.py --base e265093` deu `MUTACAO: PASS — nota 100.0%` (707 mortos, 0 sobreviventes, 0 sem cobertura).

### T09 — Validador recusa objeto e onda malformados sem lançar
**Depende de:** T08 · **Escopo de escrita:** `src/sim/levels.js`, `test/levels-shape.test.js`

Correção do bloqueante 1 da revisão cruzada (rodada 2). A T05 pedia "lista de três itens" e "nunca lança", mas um objeto com quatro itens passava, um objeto que não é lista lançava `TypeError` e uma onda nula também.

- Objeto que não é lista de exatamente três itens (tipo, x, y), ou com x ou y que não são números finitos → um problema com `coordenada` (como na T05).
- Onda que não é objeto (`null`, número, texto) → um problema com `onda`; a validação continua nas ondas seguintes.
- `validateLevel` nunca lança.

**Aceite**
- [ ] **Dado** um objeto que não é lista de três itens **quando** valido a fase **então** recebo um problema que cita a coordenada, sem exceção
- [ ] **Dado** uma onda nula ou que não é objeto **quando** valido **então** recebo um problema que cita a onda e as ondas seguintes continuam sendo validadas
- [ ] **Dado** as três fases do jogo **quando** valido **então** a lista continua vazia

**Entradas e saídas** (um teste por linha; fase base `{ duration: 30, formations: [...] }`)
| Entrada | Saída esperada |
|---|---|
| objeto `['rock', 0, 0, 9]` | 1 problema; o texto contém `coordenada` |
| objeto `{ 0: 'rock', 1: 0, 2: 0 }` | não lança; 1 problema; o texto contém `coordenada` |
| objeto `null` | não lança; 1 problema; o texto contém `coordenada` |
| `formations: [null]` | não lança; 1 problema; o texto contém `onda` |
| `formations: [7]` | não lança; 1 problema; o texto contém `onda` |
| `formations: [null, { at: 1, objects: [['asteroide', 0, 0]] }]` | 2 problemas: um com `onda`, outro com `tipo` |
| `validateLevel(LEVELS[i])`, i = 0, 1, 2 | `[]` |

#### Documentação
**O que mudou** (`src/sim/levels.js`): `hasCoordinates` agora exige lista (`Array.isArray`) de exatamente três itens com x e y finitos; objeto nulo, objeto com índices numéricos ou lista de quatro itens geram o problema de `coordenada`. Nova `isWave`: onda que não é objeto (`null`, número, texto) gera «onda N inválida: não é um objeto» e `waveProblems` segue para as ondas seguintes. `outOfOrder` lê a onda anterior com `?.` e `validateLevel` usa só as ondas-objeto (`shaped`) para a última onda e a janela de reservatório, então nunca lança.
**Como usar:** `validateLevel(fase)` devolve a lista de problemas; as três fases do jogo continuam com `[]`.
**Decisões:** só o que os testes exigem; complexidade máxima 9 (`validateLevel`).

### T10 — Falha ao iniciar a missão no modo imersivo é tratada
**Depende de:** T09 · **Escopo de escrita:** `src/sim/immersive.js`, `test/immersive-start.test.js`, `src/main.js`

Correção do bloqueante 2 da revisão cruzada (rodada 2). A T07 pedia que `enterImmersive` nunca lançasse, mas uma falha em `start(session)` rejeitava a promessa depois de registrar o ouvinte de `end`: os botões ficavam desabilitados e o fim da sessão ainda reiniciava a campanha.

`enterImmersive`: se `start(session)` lançar `E`, remove o ouvinte (`session.removeEventListener('end', onEnd)`), encerra a sessão ignorando falha do `end()` e devolve `{ entered: false, error: E, session }`. Nunca lança.

Ligação (build na entrega e QA no fechamento), em `src/main.js`: a falha ao iniciar segue o mesmo caminho da recusa (limpa só o estado imersivo, reativa os botões, mostra a mensagem, não mexe na campanha). Sugestão da revisão: o rótulo do botão na abertura passa a ser montado como texto, reaproveitando o conteúdo original do botão (como já se faz para o título).

**Aceite**
- [ ] **Dado** a missão falhando ao começar dentro da sessão imersiva **quando** tento entrar **então** a sessão é encerrada, o ouvinte de fim é removido e o resultado diz que não entrou, sem exceção
- [ ] **Dado** essa falha depois de vencer a fase 1 no navegador **quando** volto à tela **então** os botões estão ativos e «Próxima fase» abre a fase 2 com os pontos guardados (QA)

**Entradas e saídas** (um teste por linha; dublês que registram as chamadas)
| Entrada | Saída esperada |
|---|---|
| `start` lança `E` | `{ entered: false, error: E, session }`; não lança |
| `start` lança | `session.end` chamado 1 vez |
| `start` lança | `removeEventListener` chamado com `'end'` e `onEnd` |
| `start` lança e depois o evento `end` dispara | `onEnd` não é chamado |
| `start` lança e `session.end()` rejeita | não lança; `entered` false |

#### Documentação
- `enterImmersive` (src/sim/immersive.js): se `start(session)` lançar, remove o ouvinte `end`, encerra a sessão ignorando falha do `end()` (`endQuietly`) e devolve `{ entered: false, error, session }`; nunca lança.
- `src/main.js`: `enterXR` já trata `entered: false` para qualquer erro (`clearImmersive` desfaz `scene.setMode`, estado e `dataset.xrMode`; reativa os botões; mostra a mensagem; não toca campanha nem missão). O rótulo do botão na abertura agora é montado com `replaceChildren` (texto + clone da seta original guardada), sem concatenar HTML.
- Decisão: só o try/catch em torno de `start`; sem teste de unidade para a ligação (conferida pelo build).

### T11 — Reservatório cheio com onda malformada antes não lança
**Depende de:** T10 · **Escopo de escrita:** `src/sim/levels.js`, `test/levels-pool.test.js`

Correção do bloqueante 1 da revisão cruzada (rodada 3). A janela do reservatório percorre só as ondas-objeto, mas a mensagem lê o instante na lista original: com uma onda nula antes, o validador lança `TypeError` e perde os dois diagnósticos; com o número 7 antes, a mensagem diz `undefineds`.

**Aceite**
- [ ] **Dado** uma onda nula seguida de ondas que estouram o reservatório **quando** valido **então** recebo os dois problemas (onda e reservatório), sem exceção, e o reservatório cita o instante certo
- [ ] **Dado** as três fases do jogo **quando** valido **então** a lista continua vazia

**Entradas e saídas** (um teste por linha; fase base `{ duration: 30, formations: [...] }`; "17 objetos em 1 s" = ondas válidas com `at` entre 1 e 1,9 somando 17 objetos `['rock', 0, 0]`)
| Entrada | Saída esperada |
|---|---|
| `[null, …17 objetos em 1 s]` | não lança; 2 problemas: um com `onda`, outro com `reservatório` e `a partir de 1s` |
| `[7, …17 objetos em 1 s]` | 2 problemas; o do reservatório contém `a partir de 1s` e não contém `undefined` |
| `[…17 objetos em 1 s]` (sem onda malformada) | 1 problema com `reservatório` e `a partir de 1s` |
| `validateLevel(LEVELS[i])`, i = 0, 1, 2 | `[]` |

#### Documentação
<!-- preenchida por green/refactor: o que mudou, como usar, decisões. Não existe doc fora daqui. -->
Em `validateLevel` (`src/sim/levels.js`), a mensagem de reservatório estourado passou a ler o instante em `shaped[from].at` (a lista filtrada que o laço percorre) em vez de `waves[from].at`. Com onda nula ou número antes, o validador não lança mais `TypeError` nem escreve `undefineds`: devolve os dois problemas e cita o instante certo. Nenhuma API mudou; as fases reais seguem sem problemas. Decisão: troca de uma referência só, sem tocar nas linhas `Stryker disable`.

### T12 — Falha depois de começar a fase devolve a campanha ao estado anterior
**Depende de:** T11 · **Escopo de escrita:** `src/sim/campaign.js`, `src/sim/immersive.js`, `test/campaign-rewind.test.js`, `src/main.js`

Correção do bloqueante 2 da revisão cruzada (rodada 3). Ao entrar em XR, `startMission` chama `campaign.begin(mission)` e só depois atualiza a tela. Se a atualização lança, a entrada volta `entered: false`, mas a fase 2 já está em andamento sem o piloto acionar «Próxima fase».

- `Campaign.snapshot()` devolve `{ index, banked, status }`. `Campaign.rewind(mission, saved)` restaura esses três campos e põe a missão em `'ready'` na fase restaurada (`mission.reset('ready', this.level)`).
- `enterImmersive` aceita `undo` opcional: se `start(session)` lançar, chama `undo()` antes de encerrar a sessão (a remoção do ouvinte e o retorno `{ entered: false, error, session }` continuam como na T10).
- Ligação em `src/main.js` (build na entrega e QA no fechamento): `enterXR` tira `campaign.snapshot()` antes de pedir a sessão e passa `undo: () => campaign.rewind(mission, saved)`, seguido de atualizar a tela.

**Aceite**
- [ ] **Dado** a fase 1 vencida com 300 pontos **quando** a entrada em XR falha depois de começar a fase 2 **então** a campanha volta a «Próxima fase» com os 300 pontos e a missão não está em andamento
- [ ] **Dado** uma falha em `start` **quando** tento entrar **então** `undo` é chamado uma vez, antes de `session.end`

**Entradas e saídas** (um teste por linha; `Campaign` e `Mission` reais; dublês de sessão que registram a ordem das chamadas)
| Entrada | Saída esperada |
|---|---|
| campanha nova; `snapshot()` | `{ index: 0, banked: 0, status: 'ready' }` |
| fase 1 vencida com 300 (`settle`); `s = snapshot()`; `begin(mission)`; `rewind(mission, s)` | `status` `'next'`, `index` 1, `banked` 300, `total(mission)` 300 |
| o mesmo caso | `mission.state` `'ready'` e `mission.level` igual a `campaign.level` |
| `start` lança e `undo` registrado | ordem das chamadas: `undo`, depois `session.end` |
| `start` lança sem `undo` | não lança; `{ entered: false }` como na T10 |
| `start` não lança | `undo` não é chamado |

#### Documentação
- `Campaign.snapshot()` devolve `{ index, banked, status }`; `Campaign.rewind(mission, saved)` restaura os três campos e põe a missão em `'ready'` na fase restaurada.
- `enterImmersive` aceita `undo` opcional, chamado uma vez quando `start` lança, antes de `session.end`.
- `enterXR` (`src/main.js`) tira o snapshot antes de pedir a sessão, passa `undo: () => { campaign.rewind(mission, saved); }` e, no caminho de falha, chama `updateScreen()` depois de `clearImmersive()`, mostrando de novo «Próxima fase» com os pontos guardados.
- Decisão: `undo?.()` roda antes de `endQuietly`, após remover o ouvinte de `end`; sem refatoração além disso.

## Fechamento

### Revisão cruzada — rodada 1

Codex revisou os quatro commits de T01 a T04. Os 77 testes passaram, incluindo os 22 de caracterização da missão original. Os testes exercitam a entrada e o tempo das ondas (`test/mission-level.test.js:48`), a repetição da fase com pontos guardados (`test/campaign.test.js:71`) e a apresentação do total final no modelo de tela (`test/screen.test.js:79`).

- **Bloqueante — T01, contrato do validador.** Para uma fase de 30 s com uma onda `{at: 1}`, `validateLevel` lança `TypeError` ao iterar sobre `objects` em `src/sim/levels.js:18`. Com `objects: [['rock']]`, devolve `[]` porque a comparação de limites aceita coordenadas ausentes em `src/sim/levels.js:22`. Reproduzido em Node. Os casos inválidos de `test/levels.test.js:65` precisam cobrir estruturas incompletas e exigir a lista de problemas.
- **Bloqueante — T04, perda de progresso ao tentar entrar em XR.** Se o piloto vencer a fase 1 e o navegador recusar o pedido de sessão em `src/main.js:192`, o tratamento de erro chama `restoreScreen()` em `src/main.js:209`. Esse caminho executa `campaign.restart(mission)` em `src/main.js:182`, apagando os pontos e a fase alcançada mesmo sem ter entrado em XR. O aceite de reinício se aplica à saída de uma sessão. Verificação esperada após a recusa: «Próxima fase» ainda abre a fase 2 com os pontos guardados.
- **Bloqueante — T04, placar no painel 3D.** O painel visível em XR e na cabine imprime «PONTOS» em `src/scene.js:172` com `mission.score` em `src/scene.js:407`. Ao iniciar a fase 2 depois de guardar 300 pontos, o HUD HTML exibe 300 e o painel 3D exibe 0. O teste de `test/campaign.test.js:105` cobre o cálculo do total. A ligação do painel também precisa consumir esse valor.
- **Sugestão — T02, identidade da fase inicial.** Alinhar o identificador de `FIRST_LEVEL` em `src/mission.js:15` com `cerbero` em `src/sim/levels.js:11`. Hoje `new Mission().level.id` muda de 1 para `cerbero` ao começar a mesma fase.
- **Sugestão — T04, simplicidade e segurança estática.** Em `src/main.js:98`, renderizar os nomes e textos do modelo com nós de texto. Os nomes vêm dos dados locais em `src/sim/levels.js:10`, mas o uso de `innerHTML` interpreta marcação como parte do nome. A abertura pode preservar o HTML original. Remover também a leitura sem uso de `initialEyebrow` em `src/main.js:25`.

### Revisão cruzada — rodada 2

Codex revisou T01–T08 após as correções. Os 224 testes passaram. O painel 3D agora consome o total da campanha (`src/scene.js:434`, `src/sim/screen.js:101`), e a recusa do pedido XR preserva o progresso (`src/main.js:236`). A fase inicial é compartilhada (`src/sim/levels.js:25`). A T08 registra 707 mutantes mortos nas linhas alteradas, zero sobreviventes e zero sem cobertura.

- **Bloqueante — T05.** O validador exige coordenadas finitas em `src/sim/levels.js:31`, mas também precisa exigir uma lista de exatamente três itens. Em Node, uma onda com `objects: [['rock', 0, 0, 9]]` devolveu `[]`; com `objects: [{'0':'rock','1':0,'2':0}]`, a desestruturação em `src/sim/levels.js:36` lançou `TypeError`. Uma onda nula em `formations: [null]` também lançou ao ler `wave.at` em `src/sim/levels.js:57`. Os casos em `test/levels-incomplete.test.js:28` precisam abranger essas formas e verificar que a validação continua na onda seguinte.
- **Bloqueante — T07.** Se `start(session)` lança em `src/sim/immersive.js:15`, a promessa de entrada rejeita depois de instalar o ouvinte de encerramento. Reproduzido com uma sessão de teste: após a rejeição, o evento `end` chamou `onEnd` uma vez. Na integração, isso pula a reativação dos botões em `src/main.js:241` e permite que `restoreScreen` reinicie a campanha em `src/main.js:206`. O dublê em `test/immersive.test.js:20` precisa cobrir falha nessa etapa e verificar retorno de erro, limpeza da sessão e preservação da campanha.
- **Sugestão — T07, simplicidade e segurança estática.** A abertura ainda concatena `model.action` com HTML em `src/main.js:116`. O rótulo atual é fixo. Guardar o conteúdo original do botão, como já se faz para o título, ou montar a seta com um nó permite tratar também esse rótulo como texto.

### Revisão cruzada — rodada 3

Codex revisou o fechamento de T01–T10 após as correções da rodada 2. Os 235 testes passaram. A T09 passou a verificar a forma da tupla em `src/sim/levels.js:31`. A T10 remove o ouvinte antes de encerrar a sessão em `src/sim/immersive.js:18`, e o teste em `test/immersive-start.test.js:44` confirma que o encerramento deixa de chamar o reinício. O botão de abertura usa texto e reaproveita a seta em `src/main.js:117`, atendendo à sugestão de simplicidade e segurança estática.

- **Bloqueante — T09.** A janela do reservatório percorre a lista filtrada em `src/sim/levels.js:145`, mas o diagnóstico lê a lista original em `src/sim/levels.js:151`. Reproduzido em Node com uma onda nula seguida de 17 objetos válidos em 1 s. O acesso a `null.at` lança `TypeError` e descarta ambos os diagnósticos. Com o número 7 no lugar de nulo, o diagnóstico informa `undefineds`. O teste em `test/levels-shape.test.js:32` cobre a continuação após uma onda nula para tipo desconhecido. O caso de reservatório precisa exigir os dois problemas e o instante de 1 s.
- **Bloqueante — T10.** Em `src/main.js:70`, a campanha começa a fase antes da atualização de tela em `src/main.js:72`. Se essa atualização lançar, o caminho de erro em `src/main.js:237` limpa a sessão e deixa a missão em andamento. Simulei essa sequência em Node com `Campaign`, `Mission` e `enterImmersive`: após vencer a fase 1 com 300 pontos, a tentativa retornou `entered: false`, mas a campanha passou de `next` para `playing` e a missão de `won` para `running`. O saldo foi preservado, porém a fase 2 começou sem o piloto acionar «Próxima fase». O dublê em `test/immersive-start.test.js:18` lança antes de qualquer alteração. O caso de regressão precisa simular a falha após a alteração e verificar o estado anterior da missão e da campanha.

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
    },
    {
      "por": "Victor Persike, no chat: \"Pode seguir com os testes\" (T05 a T07, correções da revisão) e \"e vamos deixar em 100%\" (T08, piso de mutação 100%)",
      "quando": "2026-12-13T17:08:23Z",
      "de": "correcao",
      "tasks": [
        "T01",
        "T02",
        "T03",
        "T04",
        "T05",
        "T06",
        "T07",
        "T08"
      ]
    },
    {
      "por": "Victor Persike, no chat: \"Aprovar todas\" (T09 e T10, correções da revisão rodada 2; aprovação permanente desta sprint para correções que não mudam o aceite)",
      "quando": "2026-12-13T17:39:30Z",
      "de": "correcao",
      "tasks": [
        "T01",
        "T02",
        "T03",
        "T04",
        "T05",
        "T06",
        "T07",
        "T08",
        "T09",
        "T10"
      ]
    },
    {
      "por": "Victor Persike, no chat: \"Aprovar todas\" (aprovação permanente desta sprint para correções da revisão que não mudam o aceite; T11 e T12, revisão rodada 3)",
      "quando": "2026-12-13T17:51:26Z",
      "de": "correcao",
      "tasks": [
        "T01",
        "T02",
        "T03",
        "T04",
        "T05",
        "T06",
        "T07",
        "T08",
        "T09",
        "T10",
        "T11",
        "T12"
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
        },
        "entrega": {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "77 testes verdes, build de conferência ok (exit 0), testes travados intactos; sem comando de lint no projeto",
          "quando": "2026-12-13T04:55:10Z",
          "rodada": 0
        }
      },
      "testes_travados": {
        "test/screen.test.js": "668ebecbe889ff0c80459e886fa956c254a7eb584f4564d8b3f5875852aca231"
      },
      "commit": "05e75a1378b9f1b166140aaf4770d7b2bcc9e16d",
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
        },
        {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "77 testes verdes, build de conferência ok (exit 0), testes travados intactos; sem comando de lint no projeto",
          "quando": "2026-12-13T04:55:10Z",
          "rodada": 0
        }
      ]
    },
    "T05": {
      "titulo": "Validador recusa fase incompleta sem lançar",
      "depende_de": [
        "T04"
      ],
      "escopo": [
        "src/sim/levels.js",
        "test/levels-incomplete.test.js"
      ],
      "status": "entregue",
      "rodada": 1,
      "pendentes": [],
      "voltas": {
        "red": 1
      },
      "reforco": false,
      "nos": {
        "red": {
          "no": "red",
          "resultado": "pass",
          "executor": "codex",
          "modelo": "gpt-6.2-astra",
          "fornecedor": "openai",
          "evidencia": "Reforço: node --test test/levels-incomplete.test.js passou 15/15. Em cópia temporária, cada troca isolada gerou exatamente uma ERR_ASSERTION no teste correspondente: 34 objeto nulo, 77 onda sem objects com reservatório cheio, 90 instante zero, 98 ondas simultâneas. node --test \"test/**/*.test.js\" passou 182/182. Arquivo de testes travado.",
          "quando": "2026-12-13T17:14:28Z",
          "rodada": 1
        },
        "green": {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "rtk proxy node --test 'test/**/*.test.js' → 178 passando, 0 falhando; cc.mjs src/sim/levels.js: maior complexidade 9 (validateLevel), novas funções <=7",
          "quando": "2026-12-13T17:11:56Z",
          "rodada": 0
        },
        "refactor": {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "refactor: hasCoordinates sem Array.isArray redundante (Number.isFinite(object?.[1]) && Number.isFinite(object[2])); 178 testes verdes (node --test test/**/*.test.js); cc.mjs src/sim/levels.js: maior complexidade tocada = 7 (singleObjectProblems); validateLevel 9 (antes 9)",
          "quando": "2026-12-13T17:12:35Z",
          "rodada": 0
        },
        "complexidade": {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 9 função(ões) tocada(s), maior=9, teto=10",
          "quando": "2026-12-13T17:15:10Z",
          "rodada": 1
        },
        "mutacao": {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 100.0% ≥ piso 100.0% | mortos=84 sobreviventes=0 sem_cobertura=0 outros=0 (rodada 2, rodado do zero com rtk proxy node tools/qualidade/mut.mjs --diff; relatorio reports/mutation/mutation.json desta rodada). Obs.: o Stryker imprimiu 90.29% para levels.js inteiro com 27 sobreviventes, fora das linhas do diff, por isso nao contam.",
          "quando": "2026-12-13T17:15:26Z",
          "rodada": 1
        },
        "entrega": {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "182 testes verdes; build de conferencia ok (reports/build); lint inexistente no projeto; diff dentro do escopo; testes travados intactos; documentacao preenchida",
          "quando": "2026-12-13T17:15:58Z",
          "rodada": 1
        }
      },
      "testes_travados": {
        "test/levels-incomplete.test.js": "5b9e0f61fb569c5f47ad2b151284678f349835e9ffffd68c95e5693dc1e78e93"
      },
      "commit": "53814a1b1f8edd2d2274267d6b275a6df1452c75",
      "historico": [
        {
          "no": "red",
          "resultado": "pass",
          "executor": "codex",
          "modelo": "gpt-6.2-astra",
          "fornecedor": "openai",
          "evidencia": "node --test test/levels-incomplete.test.js → 11 falhas por ERR_ASSERTION. Fase sem formations retornou [\"formações ausentes\"], esperado um problema contendo \"ondas\". O teste de at cobre campo ausente e texto numérico. node --test \"test/**/*.test.js\" → 167 anteriores passaram, incluindo a validação das três fases em test/levels.test.js, e os 11 novos falharam. test/levels-incomplete.test.js travado.",
          "quando": "2026-12-13T17:10:52Z",
          "rodada": 0
        },
        {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "rtk proxy node --test 'test/**/*.test.js' → 178 passando, 0 falhando; cc.mjs src/sim/levels.js: maior complexidade 9 (validateLevel), novas funções <=7",
          "quando": "2026-12-13T17:11:56Z",
          "rodada": 0
        },
        {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "refactor: hasCoordinates sem Array.isArray redundante (Number.isFinite(object?.[1]) && Number.isFinite(object[2])); 178 testes verdes (node --test test/**/*.test.js); cc.mjs src/sim/levels.js: maior complexidade tocada = 7 (singleObjectProblems); validateLevel 9 (antes 9)",
          "quando": "2026-12-13T17:12:35Z",
          "rodada": 0
        },
        {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 9 função(ões) tocada(s), maior=9, teto=10",
          "quando": "2026-12-13T17:13:08Z",
          "rodada": 0
        },
        {
          "no": "mutacao",
          "resultado": "fail",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: FAIL — nota 95.24% < piso 100.0% | mortos=80 sobreviventes=4 sem_cobertura=0 outros=0 | sobreviventes: src/sim/levels.js:31 OptionalChaining object?.[1] → object[1] (falta teste com objeto nulo/undefined em hasCoordinates); src/sim/levels.js:53 ArrayDeclaration [] → [\"Stryker was here\"] (falta teste de objectsOf com wave sem objects); src/sim/levels.js:57 EqualityOperator wave.at >= 0 → wave.at > 0 (falta teste de onda em at=0); src/sim/levels.js:57 EqualityOperator wave.at <= waves[index-1].at → wave.at < waves[index-1].at (falta teste de onda com mesmo at da anterior). Relatório: reports/mutation/mutation.json (rodada atual)",
          "quando": "2026-12-13T17:13:36Z",
          "rodada": 0,
          "dono": "red"
        },
        {
          "no": "red",
          "resultado": "pass",
          "executor": "codex",
          "modelo": "gpt-6.2-astra",
          "fornecedor": "openai",
          "evidencia": "Reforço: node --test test/levels-incomplete.test.js passou 15/15. Em cópia temporária, cada troca isolada gerou exatamente uma ERR_ASSERTION no teste correspondente: 34 objeto nulo, 77 onda sem objects com reservatório cheio, 90 instante zero, 98 ondas simultâneas. node --test \"test/**/*.test.js\" passou 182/182. Arquivo de testes travado.",
          "quando": "2026-12-13T17:14:28Z",
          "rodada": 1
        },
        {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 9 função(ões) tocada(s), maior=9, teto=10",
          "quando": "2026-12-13T17:15:10Z",
          "rodada": 1
        },
        {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 100.0% ≥ piso 100.0% | mortos=84 sobreviventes=0 sem_cobertura=0 outros=0 (rodada 2, rodado do zero com rtk proxy node tools/qualidade/mut.mjs --diff; relatorio reports/mutation/mutation.json desta rodada). Obs.: o Stryker imprimiu 90.29% para levels.js inteiro com 27 sobreviventes, fora das linhas do diff, por isso nao contam.",
          "quando": "2026-12-13T17:15:26Z",
          "rodada": 1
        },
        {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "182 testes verdes; build de conferencia ok (reports/build); lint inexistente no projeto; diff dentro do escopo; testes travados intactos; documentacao preenchida",
          "quando": "2026-12-13T17:15:58Z",
          "rodada": 1
        }
      ]
    },
    "T06": {
      "titulo": "O painel 3D mostra o total da campanha",
      "depende_de": [
        "T05"
      ],
      "escopo": [
        "src/sim/screen.js",
        "test/panel.test.js",
        "src/scene.js",
        "src/main.js",
        "src/mission.js",
        "src/sim/levels.js"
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
          "evidencia": "node --test test/panel.test.js → 12 falhas por ERR_ASSERTION, uma por linha da tabela. Na fase 2 em VR, esperava-se um painel com 400 pontos e 48 segundos restantes e obteve-se undefined. A missão nova também falhou na identidade com LEVELS[0]. node --test \"test/**/*.test.js\" → 182 anteriores passaram, somente os 12 novos falharam. test/panel.test.js travado.",
          "quando": "2026-12-13T17:17:00Z",
          "rodada": 0
        },
        "green": {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "rtk proxy node --test 'test/**/*.test.js' -> 194 passando, 0 falhando (12 de panel.test.js); npm run build -- --outDir reports/build --emptyOutDir -> built OK; cc paint 57->51, controllers 14, render 15 inalterados",
          "quando": "2026-12-13T17:18:38Z",
          "rodada": 0
        },
        "refactor": {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Nada a refatorar: diff da T06 ja limpo (tabelas PANEL_LINES/TRIGGER_HINTS/FLIGHT_HINTS + panelLine/panelHint pequenas). node --test: 194 pass, 0 fail. Build de conferencia (reports/build) verde. Complexidade: panelModel 1, panelLine 3, panelHint 3; paint (scene) 51, render 15, controllers 14, step 15, advanceTarget 17 sem piorar; levels.js max 9 (validateLevel). Maior funcao nova/tocada nova = 3.",
          "quando": "2026-12-13T17:19:38Z",
          "rodada": 0
        },
        "complexidade": {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 5 função(ões) tocada(s), maior=51, teto=10 | DÉBITO src/scene.js:360 Function 'paint' cc=51 (antes 57, não piorou)",
          "quando": "2026-12-13T17:20:34Z",
          "rodada": 0
        },
        "mutacao": {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 100.0% ≥ piso 100.0% | mortos=39 sobreviventes=0 sem_cobertura=0 outros=0 | rtk proxy node tools/qualidade/mut.mjs --diff (Stryker geral 87.16%, sobreviventes fora do diff em mission.js:271-300 e sim/levels.js)",
          "quando": "2026-12-13T17:21:13Z",
          "rodada": 0
        },
        "entrega": {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "194 testes verdes, build de conferencia ok (reports/build), sem comando de lint no projeto; testes travados intactos",
          "quando": "2026-12-13T17:21:45Z",
          "rodada": 0
        }
      },
      "testes_travados": {
        "test/panel.test.js": "35793d4bbbe952a675a79fbf9be8388e11e1d0a81f8ff734190ac8d8f447adac"
      },
      "commit": "a85322b9afa3a8bd966f902e01638177ad01199c",
      "historico": [
        {
          "no": "red",
          "resultado": "pass",
          "executor": "codex",
          "modelo": "gpt-6.2-astra",
          "fornecedor": "openai",
          "evidencia": "node --test test/panel.test.js → 12 falhas por ERR_ASSERTION, uma por linha da tabela. Na fase 2 em VR, esperava-se um painel com 400 pontos e 48 segundos restantes e obteve-se undefined. A missão nova também falhou na identidade com LEVELS[0]. node --test \"test/**/*.test.js\" → 182 anteriores passaram, somente os 12 novos falharam. test/panel.test.js travado.",
          "quando": "2026-12-13T17:17:00Z",
          "rodada": 0
        },
        {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "rtk proxy node --test 'test/**/*.test.js' -> 194 passando, 0 falhando (12 de panel.test.js); npm run build -- --outDir reports/build --emptyOutDir -> built OK; cc paint 57->51, controllers 14, render 15 inalterados",
          "quando": "2026-12-13T17:18:38Z",
          "rodada": 0
        },
        {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Nada a refatorar: diff da T06 ja limpo (tabelas PANEL_LINES/TRIGGER_HINTS/FLIGHT_HINTS + panelLine/panelHint pequenas). node --test: 194 pass, 0 fail. Build de conferencia (reports/build) verde. Complexidade: panelModel 1, panelLine 3, panelHint 3; paint (scene) 51, render 15, controllers 14, step 15, advanceTarget 17 sem piorar; levels.js max 9 (validateLevel). Maior funcao nova/tocada nova = 3.",
          "quando": "2026-12-13T17:19:38Z",
          "rodada": 0
        },
        {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 5 função(ões) tocada(s), maior=51, teto=10 | DÉBITO src/scene.js:360 Function 'paint' cc=51 (antes 57, não piorou)",
          "quando": "2026-12-13T17:20:34Z",
          "rodada": 0
        },
        {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 100.0% ≥ piso 100.0% | mortos=39 sobreviventes=0 sem_cobertura=0 outros=0 | rtk proxy node tools/qualidade/mut.mjs --diff (Stryker geral 87.16%, sobreviventes fora do diff em mission.js:271-300 e sim/levels.js)",
          "quando": "2026-12-13T17:21:13Z",
          "rodada": 0
        },
        {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "194 testes verdes, build de conferencia ok (reports/build), sem comando de lint no projeto; testes travados intactos",
          "quando": "2026-12-13T17:21:45Z",
          "rodada": 0
        }
      ]
    },
    "T07": {
      "titulo": "Recusa do modo imersivo preserva a campanha",
      "depende_de": [
        "T06"
      ],
      "escopo": [
        "src/sim/immersive.js",
        "test/immersive.test.js",
        "src/main.js"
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
          "evidencia": "node --test test/immersive.test.js gerou 8 falhas por ERR_ASSERTION, uma por linha da tabela. No pedido recusado, esperava-se { entered: false, error: E } e recebeu-se undefined. node --test \"test/**/*.test.js\" confirmou 194 testes anteriores passando e apenas os 8 novos falhando. Arquivo de testes travado.",
          "quando": "2026-12-13T17:22:47Z",
          "rodada": 0
        },
        "green": {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "rtk proxy node --test \"test/**/*.test.js\" -> 202 passando, 0 falhando (8 de immersive.test.js); npm run build -- --outDir reports/build --emptyOutDir -> built OK; cc.mjs: enterXR 9->5, showOverlay 6->3, render 15 e controllers 14 e arrow 12 inalterados; kanban verificar-testes T07: alterados []",
          "quando": "2026-12-13T17:24:14Z",
          "rodada": 0
        },
        "refactor": {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Testes: 202 pass, 0 fail (node --test). Build de conferencia verde (vite build --outDir reports/build). Refatoracao: em src/sim/immersive.js a limpeza 'await Promise.resolve(session.end()).catch(() => {})' virou a funcao endQuietly (try/await/catch), que tambem cobre end() lancando de forma sincrona (garante 'nunca lanca'). Complexidade: enterImmersive 3, endQuietly 2; main.js: enterXR 5 (antes 9), showOverlay 3 (antes 6), setEyebrow 2, prepareSession 3, clearImmersive/restoreScreen/startSession 1; antigas inalteradas: render 15, controllers 14, arrow 12. Maior complexidade nas funcoes novas/tocadas = 5.",
          "quando": "2026-12-13T17:24:57Z",
          "rodada": 0
        },
        "complexidade": {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 12 função(ões) tocada(s), maior=5, teto=10",
          "quando": "2026-12-13T17:25:34Z",
          "rodada": 0
        },
        "mutacao": {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 100.0% ≥ piso 100.0%; mortos=17 sobreviventes=0 sem_cobertura=0 outros=0 (rtk proxy node tools/qualidade/mut.mjs --diff; mutacao_diff.py)",
          "quando": "2026-12-13T17:25:36Z",
          "rodada": 0
        },
        "entrega": {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "verificar-testes T07 sem alterados; 202 testes verdes; build ok (reports/build); sem lint no projeto; diff dentro do escopo; documentação preenchida",
          "quando": "2026-12-13T17:26:11Z",
          "rodada": 0
        }
      },
      "testes_travados": {
        "test/immersive.test.js": "8e95d3fca130ba6d15e258ffd552f17a9f83db303df7be54d84e0249dfd07265"
      },
      "commit": "b5a8afcab18e055653a45cdb93103378c840992e",
      "historico": [
        {
          "no": "red",
          "resultado": "pass",
          "executor": "codex",
          "modelo": "gpt-6.2-astra",
          "fornecedor": "openai",
          "evidencia": "node --test test/immersive.test.js gerou 8 falhas por ERR_ASSERTION, uma por linha da tabela. No pedido recusado, esperava-se { entered: false, error: E } e recebeu-se undefined. node --test \"test/**/*.test.js\" confirmou 194 testes anteriores passando e apenas os 8 novos falhando. Arquivo de testes travado.",
          "quando": "2026-12-13T17:22:47Z",
          "rodada": 0
        },
        {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "rtk proxy node --test \"test/**/*.test.js\" -> 202 passando, 0 falhando (8 de immersive.test.js); npm run build -- --outDir reports/build --emptyOutDir -> built OK; cc.mjs: enterXR 9->5, showOverlay 6->3, render 15 e controllers 14 e arrow 12 inalterados; kanban verificar-testes T07: alterados []",
          "quando": "2026-12-13T17:24:14Z",
          "rodada": 0
        },
        {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Testes: 202 pass, 0 fail (node --test). Build de conferencia verde (vite build --outDir reports/build). Refatoracao: em src/sim/immersive.js a limpeza 'await Promise.resolve(session.end()).catch(() => {})' virou a funcao endQuietly (try/await/catch), que tambem cobre end() lancando de forma sincrona (garante 'nunca lanca'). Complexidade: enterImmersive 3, endQuietly 2; main.js: enterXR 5 (antes 9), showOverlay 3 (antes 6), setEyebrow 2, prepareSession 3, clearImmersive/restoreScreen/startSession 1; antigas inalteradas: render 15, controllers 14, arrow 12. Maior complexidade nas funcoes novas/tocadas = 5.",
          "quando": "2026-12-13T17:24:57Z",
          "rodada": 0
        },
        {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 12 função(ões) tocada(s), maior=5, teto=10",
          "quando": "2026-12-13T17:25:34Z",
          "rodada": 0
        },
        {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 100.0% ≥ piso 100.0%; mortos=17 sobreviventes=0 sem_cobertura=0 outros=0 (rtk proxy node tools/qualidade/mut.mjs --diff; mutacao_diff.py)",
          "quando": "2026-12-13T17:25:36Z",
          "rodada": 0
        },
        {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "verificar-testes T07 sem alterados; 202 testes verdes; build ok (reports/build); sem lint no projeto; diff dentro do escopo; documentação preenchida",
          "quando": "2026-12-13T17:26:11Z",
          "rodada": 0
        }
      ]
    },
    "T08": {
      "titulo": "Mutação em 100% em tudo que a sprint mudou",
      "depende_de": [
        "T07"
      ],
      "escopo": [
        "test/reforco-mutacao.test.js",
        "src/mission.js",
        "src/sim/levels.js",
        "src/sim/campaign.js",
        "src/sim/screen.js",
        "src/sim/gravity.js",
        "src/sim/instruments.js",
        "src/sim/immersive.js"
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
          "evidencia": "Modo reforço T08. node tools/qualidade/mut.mjs completo (adaptador temporário apenas para logs sem TCP) e mutacao_diff.py --base e265093: base 93,74%, 674 mortos, 45 sobreviventes, 0 sem cobertura. Aplicação individual das 45 trocas do relatório em cópia temporária: 39 provocaram ERR_ASSERTION nos 22 novos testes. Seis equivalentes para o green: src/mission.js:32 BooleanLiteral #23, reset desativa o pool antes de expô-lo. src/sim/instruments.js:29 MethodExpression #574 e ConditionalExpression #578, pullAt já ignora inativos e força zero não vence a seleção. instruments.js:34 OptionalChaining #592, leitura ativa exige fonte de força positiva. src/sim/levels.js:20 ArithmeticOperator #616, multiplicar e dividir por ±1 coincidem. levels.js:134 EqualityOperator #863, a iteração adicional tem zero objetos e nenhum diagnóstico. node --test test/reforco-mutacao.test.js: 22/22; suíte completa: 224/224; 13 travas anteriores íntegras; arquivo novo travado.",
          "quando": "2026-12-13T17:29:14Z",
          "rodada": 0
        },
        "green": {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Seis equivalentes tratados: mission.js:32 BooleanLiteral e levels.js:20 ArithmeticOperator e levels.js:134 EqualityOperator com Stryker disable; instruments.js:29 (filter removido, mata MethodExpression e ConditionalExpression) e :34 (?. removido) reescritos. node --test test/**/*.test.js -> 224 passando, 0 falhando. mut.mjs completo + mutacao_diff.py --base e265093 -> MUTACAO: PASS nota 100.0% (707 mortos, 0 sobreviventes, 0 sem cobertura). Documentação da T08 preenchida.",
          "quando": "2026-12-13T17:31:37Z",
          "rodada": 0
        },
        "refactor": {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Sem refatoração adicional: o diff da T08 (mission.js, instruments.js, levels.js) já é mínimo. Testes: 224 passando, 0 falhando. Complexidade (cc.mjs nos 3 arquivos do diff, atual e --base HEAD): [] nos dois, nenhuma função acima do teto 10 e nenhuma piorou. Mutação completa + mutacao_diff.py --base e265093: MUTACAO PASS nota 100.0% (707 mortos, 0 sobreviventes, 0 sem cobertura). strongest(...).name é seguro: strongest só é chamado com active=true, o que exige strength>=0.05, logo soma da atração não nula, logo algum corpo ativo tem atração >0 e strongest não devolve null; sem corpo ativo pullAt já pula active===false, a soma é 0 e active=false, então strongest nem é chamado. Três Stryker disable estão documentados na T08.",
          "quando": "2026-12-13T17:33:49Z",
          "rodada": 0
        },
        "complexidade": {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 4 função(ões) tocada(s), maior=9, teto=10",
          "quando": "2026-12-13T17:34:24Z",
          "rodada": 0
        },
        "mutacao": {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "Medição da SPRINT INTEIRA (--base e265093), não só o diff da task. Comando: rtk proxy node tools/qualidade/mut.mjs (sem --diff; 1m13s; grava reports/mutation/mutation.json) → score total 92.72% (865 mortos, 68 sobreviventes, todos em src/mission.js, nenhum em src/sim/*). Comando: python3 .opennjord/tools/tdd/mutacao_diff.py --base e265093 → 'MUTACAO: PASS — nota 100.0% ≥ piso 100.0%' (mortos=707 sobreviventes=0 sem_cobertura=0 outros=5). Os 68 sobreviventes de src/mission.js (ex.: 292:59, 295:7, 301:9) caem fora das linhas alteradas desde e265093 (hunks de mission.js: 3, 13-21, 32-63, 71-153, 183-200, 222-260).",
          "quando": "2026-12-13T17:35:46Z",
          "rodada": 0
        },
        "entrega": {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "verificar-testes ok (1 travado, 0 alterados); 224 testes passando; build ok (reports/build); lint vazio no projeto; diff dentro do escopo; Documentação da T08 preenchida",
          "quando": "2026-12-13T17:36:26Z",
          "rodada": 0
        }
      },
      "testes_travados": {
        "test/reforco-mutacao.test.js": "29c4723e426a999f1aac3ad4fcc833b787ce96799f55d261dd143ea4f21a3dbb"
      },
      "commit": "3ff4e7d09eb4e48e23b96b92afa90d3fe84b22fb",
      "historico": [
        {
          "no": "red",
          "resultado": "pass",
          "executor": "codex",
          "modelo": "gpt-6.2-astra",
          "fornecedor": "openai",
          "evidencia": "Modo reforço T08. node tools/qualidade/mut.mjs completo (adaptador temporário apenas para logs sem TCP) e mutacao_diff.py --base e265093: base 93,74%, 674 mortos, 45 sobreviventes, 0 sem cobertura. Aplicação individual das 45 trocas do relatório em cópia temporária: 39 provocaram ERR_ASSERTION nos 22 novos testes. Seis equivalentes para o green: src/mission.js:32 BooleanLiteral #23, reset desativa o pool antes de expô-lo. src/sim/instruments.js:29 MethodExpression #574 e ConditionalExpression #578, pullAt já ignora inativos e força zero não vence a seleção. instruments.js:34 OptionalChaining #592, leitura ativa exige fonte de força positiva. src/sim/levels.js:20 ArithmeticOperator #616, multiplicar e dividir por ±1 coincidem. levels.js:134 EqualityOperator #863, a iteração adicional tem zero objetos e nenhum diagnóstico. node --test test/reforco-mutacao.test.js: 22/22; suíte completa: 224/224; 13 travas anteriores íntegras; arquivo novo travado.",
          "quando": "2026-12-13T17:29:14Z",
          "rodada": 0
        },
        {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Seis equivalentes tratados: mission.js:32 BooleanLiteral e levels.js:20 ArithmeticOperator e levels.js:134 EqualityOperator com Stryker disable; instruments.js:29 (filter removido, mata MethodExpression e ConditionalExpression) e :34 (?. removido) reescritos. node --test test/**/*.test.js -> 224 passando, 0 falhando. mut.mjs completo + mutacao_diff.py --base e265093 -> MUTACAO: PASS nota 100.0% (707 mortos, 0 sobreviventes, 0 sem cobertura). Documentação da T08 preenchida.",
          "quando": "2026-12-13T17:31:37Z",
          "rodada": 0
        },
        {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Sem refatoração adicional: o diff da T08 (mission.js, instruments.js, levels.js) já é mínimo. Testes: 224 passando, 0 falhando. Complexidade (cc.mjs nos 3 arquivos do diff, atual e --base HEAD): [] nos dois, nenhuma função acima do teto 10 e nenhuma piorou. Mutação completa + mutacao_diff.py --base e265093: MUTACAO PASS nota 100.0% (707 mortos, 0 sobreviventes, 0 sem cobertura). strongest(...).name é seguro: strongest só é chamado com active=true, o que exige strength>=0.05, logo soma da atração não nula, logo algum corpo ativo tem atração >0 e strongest não devolve null; sem corpo ativo pullAt já pula active===false, a soma é 0 e active=false, então strongest nem é chamado. Três Stryker disable estão documentados na T08.",
          "quando": "2026-12-13T17:33:49Z",
          "rodada": 0
        },
        {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 4 função(ões) tocada(s), maior=9, teto=10",
          "quando": "2026-12-13T17:34:24Z",
          "rodada": 0
        },
        {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "Medição da SPRINT INTEIRA (--base e265093), não só o diff da task. Comando: rtk proxy node tools/qualidade/mut.mjs (sem --diff; 1m13s; grava reports/mutation/mutation.json) → score total 92.72% (865 mortos, 68 sobreviventes, todos em src/mission.js, nenhum em src/sim/*). Comando: python3 .opennjord/tools/tdd/mutacao_diff.py --base e265093 → 'MUTACAO: PASS — nota 100.0% ≥ piso 100.0%' (mortos=707 sobreviventes=0 sem_cobertura=0 outros=5). Os 68 sobreviventes de src/mission.js (ex.: 292:59, 295:7, 301:9) caem fora das linhas alteradas desde e265093 (hunks de mission.js: 3, 13-21, 32-63, 71-153, 183-200, 222-260).",
          "quando": "2026-12-13T17:35:46Z",
          "rodada": 0
        },
        {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "verificar-testes ok (1 travado, 0 alterados); 224 testes passando; build ok (reports/build); lint vazio no projeto; diff dentro do escopo; Documentação da T08 preenchida",
          "quando": "2026-12-13T17:36:26Z",
          "rodada": 0
        }
      ]
    },
    "T09": {
      "titulo": "Validador recusa objeto e onda malformados sem lançar",
      "depende_de": [
        "T08"
      ],
      "escopo": [
        "src/sim/levels.js",
        "test/levels-shape.test.js"
      ],
      "status": "entregue",
      "rodada": 1,
      "pendentes": [],
      "voltas": {
        "refactor": 1
      },
      "reforco": false,
      "nos": {
        "red": {
          "no": "red",
          "resultado": "pass",
          "executor": "codex",
          "modelo": "gpt-6.2-astra",
          "fornecedor": "openai",
          "evidencia": "node --test test/levels-shape.test.js: 6 falhas por ERR_ASSERTION. A tupla de quatro itens gerou zero problemas em vez de um. A suíte completa executou 230 testes: os 224 anteriores passaram, incluindo objeto nulo e as três fases válidas. Arquivo novo travado.",
          "quando": "2026-12-13T17:40:12Z",
          "rodada": 0
        },
        "green": {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "rtk proxy node --test \"test/**/*.test.js\" → 230 passando, 0 falhando (inclui os 6 de test/levels-shape.test.js); testes travados inalterados; cc máx. 9 (validateLevel)",
          "quando": "2026-12-13T17:41:03Z",
          "rodada": 0
        },
        "refactor": {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "testes verdes (230/230); removida guarda redundante index > 0 em outOfOrder (waves[-1]?.at é undefined, comparação já dá false); mutação diff MUTACAO: PASS — nota 100.0% (63 mortos, 0 sobreviventes); maior complexidade em levels.js = 9",
          "quando": "2026-12-13T17:43:51Z",
          "rodada": 1
        },
        "complexidade": {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 6 função(ões) tocada(s), maior=9, teto=10",
          "quando": "2026-12-13T17:44:25Z",
          "rodada": 1
        },
        "mutacao": {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 100.0% ≥ piso 100.0%; mortos=63 sobreviventes=0 sem_cobertura=0 outros=2 (levels.js, 286 mutantes no stryker, 100% killed)",
          "quando": "2026-12-13T17:44:42Z",
          "rodada": 1
        },
        "entrega": {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "230 testes verdes; build ok; sem lint no projeto; verificar-testes intactos",
          "quando": "2026-12-13T17:45:10Z",
          "rodada": 1
        }
      },
      "testes_travados": {
        "test/levels-shape.test.js": "4d17ed3c1fece130acaf3f337aa01f25750dbd32002054ed95f4e14d820c557a"
      },
      "commit": "ea814598a6af6c98bd8e9e605aac39f352e1a0a7",
      "historico": [
        {
          "no": "red",
          "resultado": "pass",
          "executor": "codex",
          "modelo": "gpt-6.2-astra",
          "fornecedor": "openai",
          "evidencia": "node --test test/levels-shape.test.js: 6 falhas por ERR_ASSERTION. A tupla de quatro itens gerou zero problemas em vez de um. A suíte completa executou 230 testes: os 224 anteriores passaram, incluindo objeto nulo e as três fases válidas. Arquivo novo travado.",
          "quando": "2026-12-13T17:40:12Z",
          "rodada": 0
        },
        {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "rtk proxy node --test \"test/**/*.test.js\" → 230 passando, 0 falhando (inclui os 6 de test/levels-shape.test.js); testes travados inalterados; cc máx. 9 (validateLevel)",
          "quando": "2026-12-13T17:41:03Z",
          "rodada": 0
        },
        {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Nada a refatorar: funcoes tocadas ja enxutas e sem redundancia (isWave, outOfOrder com ?. coberto por teste de onda nula, hasCoordinates). Testes verdes: 230 pass, 0 fail. Maior complexidade tocada = 9 (validateLevel, igual ao base HEAD); hasCoordinates 4, outOfOrder 5, isWave 2, waveProblems 1. Teto 10 respeitado. Stryker disable preservados (motivo atualizado para shaped.length continua valido). Observacao: linha 151 usa waves[from].at na mensagem do reservatorio, enquanto o laco itera shaped (indices podem divergir com onda nao-objeto antes); mudanca seria comportamento, fora do refactor.",
          "quando": "2026-12-13T17:41:43Z",
          "rodada": 0
        },
        {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 6 função(ões) tocada(s), maior=9, teto=10",
          "quando": "2026-12-13T17:42:30Z",
          "rodada": 0
        },
        {
          "no": "mutacao",
          "resultado": "fail",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: FAIL — nota 97.06% < piso 100.0% | mortos=66 sobreviventes=2 sem_cobertura=0 outros=2 | sobreviventes: src/sim/levels.js:61 ConditionalExpression → (true && wave.at < waves[index - 1]?.at) ; src/sim/levels.js:61 EqualityOperator → (index >= 0 && ...). Causa provavel: guarda index > 0 redundante (index 0 ja da false por waves[-1]?.at undefined), mutantes equivalentes => dono refactor",
          "quando": "2026-12-13T17:42:54Z",
          "rodada": 0,
          "dono": "refactor"
        },
        {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "testes verdes (230/230); removida guarda redundante index > 0 em outOfOrder (waves[-1]?.at é undefined, comparação já dá false); mutação diff MUTACAO: PASS — nota 100.0% (63 mortos, 0 sobreviventes); maior complexidade em levels.js = 9",
          "quando": "2026-12-13T17:43:51Z",
          "rodada": 1
        },
        {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 6 função(ões) tocada(s), maior=9, teto=10",
          "quando": "2026-12-13T17:44:25Z",
          "rodada": 1
        },
        {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 100.0% ≥ piso 100.0%; mortos=63 sobreviventes=0 sem_cobertura=0 outros=2 (levels.js, 286 mutantes no stryker, 100% killed)",
          "quando": "2026-12-13T17:44:42Z",
          "rodada": 1
        },
        {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "230 testes verdes; build ok; sem lint no projeto; verificar-testes intactos",
          "quando": "2026-12-13T17:45:10Z",
          "rodada": 1
        }
      ]
    },
    "T10": {
      "titulo": "Falha ao iniciar a missão no modo imersivo é tratada",
      "depende_de": [
        "T09"
      ],
      "escopo": [
        "src/sim/immersive.js",
        "test/immersive-start.test.js",
        "src/main.js"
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
          "evidencia": "node --test test/immersive-start.test.js produziu 5 falhas por ERR_ASSERTION. Quando start lançou, session.end recebeu 0 chamadas (esperado 1) e o evento end acionou onEnd 1 vez (esperado 0). A suíte completa confirmou que os 230 testes anteriores passam. Arquivo novo travado.",
          "quando": "2026-12-13T17:45:59Z",
          "rodada": 0
        },
        "green": {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "rtk proxy node --test test/**/*.test.js → 235 passando, 0 falhando; npm run build -- --outDir reports/build --emptyOutDir → built OK",
          "quando": "2026-12-13T17:47:12Z",
          "rodada": 0
        },
        "refactor": {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Nada a refatorar: diff minimo (try/catch em start reutilizando endQuietly; replaceChildren com seta clonada), sem duplicacao nova nem codigo redundante. node --test: 235 passando, 0 falhando; build de conferencia (--outDir reports/build) verde. Maior complexidade tocada = 4 (enterImmersive, era 3); showOverlay 3; render 15, controllers 14 e arrow 12 inalterados.",
          "quando": "2026-12-13T17:47:49Z",
          "rodada": 0
        },
        "complexidade": {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 2 função(ões) tocada(s), maior=4, teto=10",
          "quando": "2026-12-13T17:48:19Z",
          "rodada": 0
        },
        "mutacao": {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 100.0% ≥ piso 100.0% | mortos=7 sobreviventes=0 sem_cobertura=0 outros=0 | mut.mjs --diff: src/sim/immersive.js 22 mutantes, 22 mortos, 0 sobreviventes",
          "quando": "2026-12-13T17:48:30Z",
          "rodada": 0
        },
        "entrega": {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "verificar-testes ok; 235 testes verdes; build em reports/build ok; sem lint no projeto",
          "quando": "2026-12-13T17:49:05Z",
          "rodada": 0
        }
      },
      "testes_travados": {
        "test/immersive-start.test.js": "9d04f40183f5c2ab5c330e2e5a3036990d34f4b7688988e1c2eadc6bda5b5428"
      },
      "commit": "64485ab88c4a309cb739f8d598b5af52af768305",
      "historico": [
        {
          "no": "red",
          "resultado": "pass",
          "executor": "codex",
          "modelo": "gpt-6.2-astra",
          "fornecedor": "openai",
          "evidencia": "node --test test/immersive-start.test.js produziu 5 falhas por ERR_ASSERTION. Quando start lançou, session.end recebeu 0 chamadas (esperado 1) e o evento end acionou onEnd 1 vez (esperado 0). A suíte completa confirmou que os 230 testes anteriores passam. Arquivo novo travado.",
          "quando": "2026-12-13T17:45:59Z",
          "rodada": 0
        },
        {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "rtk proxy node --test test/**/*.test.js → 235 passando, 0 falhando; npm run build -- --outDir reports/build --emptyOutDir → built OK",
          "quando": "2026-12-13T17:47:12Z",
          "rodada": 0
        },
        {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Nada a refatorar: diff minimo (try/catch em start reutilizando endQuietly; replaceChildren com seta clonada), sem duplicacao nova nem codigo redundante. node --test: 235 passando, 0 falhando; build de conferencia (--outDir reports/build) verde. Maior complexidade tocada = 4 (enterImmersive, era 3); showOverlay 3; render 15, controllers 14 e arrow 12 inalterados.",
          "quando": "2026-12-13T17:47:49Z",
          "rodada": 0
        },
        {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 2 função(ões) tocada(s), maior=4, teto=10",
          "quando": "2026-12-13T17:48:19Z",
          "rodada": 0
        },
        {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 100.0% ≥ piso 100.0% | mortos=7 sobreviventes=0 sem_cobertura=0 outros=0 | mut.mjs --diff: src/sim/immersive.js 22 mutantes, 22 mortos, 0 sobreviventes",
          "quando": "2026-12-13T17:48:30Z",
          "rodada": 0
        },
        {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "verificar-testes ok; 235 testes verdes; build em reports/build ok; sem lint no projeto",
          "quando": "2026-12-13T17:49:05Z",
          "rodada": 0
        }
      ]
    },
    "T11": {
      "titulo": "Reservatório cheio com onda malformada antes não lança",
      "depende_de": [
        "T10"
      ],
      "escopo": [
        "src/sim/levels.js",
        "test/levels-pool.test.js"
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
          "evidencia": "node --test test/levels-pool.test.js produziu 2 falhas por ERR_ASSERTION. Com null, doesNotThrow capturou TypeError ao ler at. Com 7, o diagnóstico trouxe undefineds em vez de 1s. O controle com 17 objetos sem onda malformada passou. Na suíte completa, os 235 testes anteriores passaram, incluindo a validação das três fases. Arquivo de teste travado.",
          "quando": "2026-12-13T17:52:16Z",
          "rodada": 0
        },
        "green": {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "rtk proxy node --test test/**/*.test.js → 237 passando, 0 falhando; mut.mjs --diff 100% (286 mortos, 0 sobreviventes)",
          "quando": "2026-12-13T18:10:19Z",
          "rodada": 0
        },
        "refactor": {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "nada a refatorar: a task trocou uma única expressão (waves[from].at -> shaped[from].at) em validateLevel; 237 testes verdes (node --test); maior complexidade tocada = 9 (validateLevel, teto 10); linhas Stryker disable preservadas",
          "quando": "2026-12-13T18:10:50Z",
          "rodada": 0
        },
        "complexidade": {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 1 função(ões) tocada(s), maior=9, teto=10",
          "quando": "2026-12-13T18:11:40Z",
          "rodada": 0
        },
        "mutacao": {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 100.0% ≥ piso 100.0% (mortos=4 sobreviventes=0 sem_cobertura=0 outros=0; levels.js 286/286 mortos no run do mut.mjs --diff)",
          "quando": "2026-12-13T18:12:00Z",
          "rodada": 0
        },
        "entrega": {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "testes 237 verdes, build de conferência ok, lint vazio (projeto não tem), travados intactos",
          "quando": "2026-12-13T18:12:38Z",
          "rodada": 0
        }
      },
      "testes_travados": {
        "test/levels-pool.test.js": "03f32216d30267df75d0981974545e898eb24e1f7df2d1d1a84052319badf672"
      },
      "commit": "9ce1269e11e30f5b0bc654bf5311e68ff585727a",
      "historico": [
        {
          "no": "red",
          "resultado": "pass",
          "executor": "codex",
          "modelo": "gpt-6.2-astra",
          "fornecedor": "openai",
          "evidencia": "node --test test/levels-pool.test.js produziu 2 falhas por ERR_ASSERTION. Com null, doesNotThrow capturou TypeError ao ler at. Com 7, o diagnóstico trouxe undefineds em vez de 1s. O controle com 17 objetos sem onda malformada passou. Na suíte completa, os 235 testes anteriores passaram, incluindo a validação das três fases. Arquivo de teste travado.",
          "quando": "2026-12-13T17:52:16Z",
          "rodada": 0
        },
        {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "rtk proxy node --test test/**/*.test.js → 237 passando, 0 falhando; mut.mjs --diff 100% (286 mortos, 0 sobreviventes)",
          "quando": "2026-12-13T18:10:19Z",
          "rodada": 0
        },
        {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "nada a refatorar: a task trocou uma única expressão (waves[from].at -> shaped[from].at) em validateLevel; 237 testes verdes (node --test); maior complexidade tocada = 9 (validateLevel, teto 10); linhas Stryker disable preservadas",
          "quando": "2026-12-13T18:10:50Z",
          "rodada": 0
        },
        {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 1 função(ões) tocada(s), maior=9, teto=10",
          "quando": "2026-12-13T18:11:40Z",
          "rodada": 0
        },
        {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 100.0% ≥ piso 100.0% (mortos=4 sobreviventes=0 sem_cobertura=0 outros=0; levels.js 286/286 mortos no run do mut.mjs --diff)",
          "quando": "2026-12-13T18:12:00Z",
          "rodada": 0
        },
        {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "testes 237 verdes, build de conferência ok, lint vazio (projeto não tem), travados intactos",
          "quando": "2026-12-13T18:12:38Z",
          "rodada": 0
        }
      ]
    },
    "T12": {
      "titulo": "Falha depois de começar a fase devolve a campanha ao estado anterior",
      "depende_de": [
        "T11"
      ],
      "escopo": [
        "src/sim/campaign.js",
        "src/sim/immersive.js",
        "test/campaign-rewind.test.js",
        "src/main.js"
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
          "evidencia": "node --test test/campaign-rewind.test.js produziu 6 falhas por ERR_ASSERTION. Após falha em XR, campanha e missão ficaram em playing/running (esperado next/ready), e session.end foi chamado sem undo. Passaram os 2 controles da tabela e os 237 testes anteriores. Arquivo de teste travado.",
          "quando": "2026-12-13T18:13:38Z",
          "rodada": 0
        },
        "green": {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "node --test test/**/*.test.js → 245 passando, 0 falhando; build reports/build ok; MUTACAO: PASS 100.0%",
          "quando": "2026-12-13T18:14:49Z",
          "rodada": 0
        },
        "refactor": {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Sem o que refatorar (diff minimo: snapshot/rewind/undo?.()/ligacao em enterXR, ja simples); codigo inalterado. 245 testes verdes; maior complexidade tocada = 5 (enterXR, enterImmersive); render 15, controllers 14, arrow 12 intactos.",
          "quando": "2026-12-13T18:15:21Z",
          "rodada": 0
        },
        "complexidade": {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 5 função(ões) tocada(s), maior=5, teto=10",
          "quando": "2026-12-13T18:15:54Z",
          "rodada": 0
        },
        "mutacao": {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 100.0% ≥ piso 100.0% (mortos=7 sobreviventes=0 sem_cobertura=0 outros=0); mut.mjs --diff: 74 mutantes em campaign.js e immersive.js, 74 killed, 0 survived",
          "quando": "2026-12-13T18:15:58Z",
          "rodada": 0
        }
      },
      "testes_travados": {
        "test/campaign-rewind.test.js": "fcf501f074a0e473cce4d35871ce3b4605a0664d6b44fb8f4a1d213cb93b1236"
      },
      "commit": null,
      "historico": [
        {
          "no": "red",
          "resultado": "pass",
          "executor": "codex",
          "modelo": "gpt-6.2-astra",
          "fornecedor": "openai",
          "evidencia": "node --test test/campaign-rewind.test.js produziu 6 falhas por ERR_ASSERTION. Após falha em XR, campanha e missão ficaram em playing/running (esperado next/ready), e session.end foi chamado sem undo. Passaram os 2 controles da tabela e os 237 testes anteriores. Arquivo de teste travado.",
          "quando": "2026-12-13T18:13:38Z",
          "rodada": 0
        },
        {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "node --test test/**/*.test.js → 245 passando, 0 falhando; build reports/build ok; MUTACAO: PASS 100.0%",
          "quando": "2026-12-13T18:14:49Z",
          "rodada": 0
        },
        {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Sem o que refatorar (diff minimo: snapshot/rewind/undo?.()/ligacao em enterXR, ja simples); codigo inalterado. 245 testes verdes; maior complexidade tocada = 5 (enterXR, enterImmersive); render 15, controllers 14, arrow 12 intactos.",
          "quando": "2026-12-13T18:15:21Z",
          "rodada": 0
        },
        {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 5 função(ões) tocada(s), maior=5, teto=10",
          "quando": "2026-12-13T18:15:54Z",
          "rodada": 0
        },
        {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 100.0% ≥ piso 100.0% (mortos=7 sobreviventes=0 sem_cobertura=0 outros=0); mut.mjs --diff: 74 mutantes em campaign.js e immersive.js, 74 killed, 0 survived",
          "quando": "2026-12-13T18:15:58Z",
          "rodada": 0
        }
      ]
    }
  },
  "fechamento": {
    "rodada": 3,
    "pendentes": [],
    "voltas": {
      "revisao": 3
    },
    "nos": {
      "revisao": {
        "no": "revisao",
        "resultado": "fail",
        "executor": "codex",
        "modelo": "gpt-6.2-astra",
        "fornecedor": "openai",
        "evidencia": "2 bloqueantes reproduzidos em Node. T09 lança TypeError ao diagnosticar reservatório cheio após onda nula. T10 deixa a fase 2 em andamento se a atualização de tela falhar após campaign.begin na entrada XR. Os 235 testes passaram. Evidências em Fechamento, rodada 3.",
        "quando": "2026-12-13T17:50:01Z",
        "rodada": 3
      }
    },
    "historico": [
      {
        "no": "revisao",
        "resultado": "fail",
        "executor": "codex",
        "modelo": "gpt-6.2-astra",
        "fornecedor": "openai",
        "evidencia": "3 bloqueantes: validateLevel lança ou aceita estruturas incompletas; recusa de sessão XR apaga o progresso; painel 3D omite os pontos acumulados. 2 sugestões em Fechamento. 77 testes passaram.",
        "quando": "2026-12-13T04:56:14Z",
        "rodada": 1
      },
      {
        "no": "revisao",
        "resultado": "fail",
        "executor": "codex",
        "modelo": "gpt-6.2-astra",
        "fornecedor": "openai",
        "evidencia": "2 bloqueantes reproduzidos em Node: validateLevel aceita tupla longa e lança com objeto indexado ou onda nula; falha em start rejeita a entrada XR e mantém o ouvinte que reinicia a campanha. 224 testes passaram. 1 sugestão sobre o botão de abertura.",
        "quando": "2026-12-13T17:37:25Z",
        "rodada": 2
      },
      {
        "no": "revisao",
        "resultado": "fail",
        "executor": "codex",
        "modelo": "gpt-6.2-astra",
        "fornecedor": "openai",
        "evidencia": "2 bloqueantes reproduzidos em Node. T09 lança TypeError ao diagnosticar reservatório cheio após onda nula. T10 deixa a fase 2 em andamento se a atualização de tela falhar após campaign.begin na entrada XR. Os 235 testes passaram. Evidências em Fechamento, rodada 3.",
        "quando": "2026-12-13T17:50:01Z",
        "rodada": 3
      }
    ]
  },
  "parada": null
}
```
<!-- tdd:estado:fim -->
