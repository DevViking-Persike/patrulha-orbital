# Looping da Interceptora

> **Story:** `story-03-looping` · **Sprint:** `sprint-02-campanha-tres-fases`
> Um arquivo por story: a story, as tasks (com a documentação de cada uma) e o
> estado. O bloco de estado no fim é escrito só pelo `kanban.py`.

## Story
**Como** piloto da Interceptora **quero** executar um looping **para** passar por cima de barreiras que a esquiva não atravessa e ganhar pontos pelo rasante.

**Fora do escopo:** tonneau direcional, voo de faca e impulso; mudar a esquiva atual; girar a visão dentro da cabine em VR ou em realidade mista (conforto); barreiras na fase 1; edição Godot/APK.

## Refinamento
### Perguntas e respostas
| # | Pergunta | Resposta | Quem respondeu |
|---|---|---|---|
| 1 | Quais acrobacias entram? | Só o looping: a nave sobe, sai do plano por cerca de 1 s passando por cima do obstáculo e volta ao corredor; gasta energia de manobra. | dono |
| 2 | O que a esquiva faz hoje? | 0,55 s imune com recarga de 2 s (`src/mission.js:117-120`); o giro é desenhado em `src/scene.js:347`. Não muda. | código |
| 3 | Que tecla e que botão? | Teclado: **Q** (WASD, setas, Espaço, Shift, C e Esc já estão ocupados — `src/main.js:25-28` e `238-250`). Touch direito: **B** (`buttons[5]`; o A, `buttons[4]`, já troca a câmera — `src/main.js:154`). | proposta do refinamento |
| 4 | Quanto custa? | Cargas: 2 no máximo, cheias no início de cada fase; cada uma volta em 6 s. Segurar a tecla não emenda um segundo looping. | proposta do refinamento |
| 5 | O que vale durante o looping? | Dura 1 s. A nave não leva dano, não pega cápsula, não atira e não esquiva. O comando de direção continua valendo. | proposta do refinamento |
| 6 | O que é o rasante? | Cada drone, destroço ou barreira que atingiria a nave e passa por baixo dela durante o looping vale 50 pontos. | proposta do refinamento |
| 7 | O que é a barreira? | Um obstáculo novo que fecha o corredor inteiro: não dá para desviar, a esquiva não atravessa e nenhum tiro quebra. Só o looping passa. Fase 2 tem pelo menos 2, fase 3 pelo menos 4, com 6,5 s ou mais entre uma e outra (uma carga sempre volta a tempo). | proposta do refinamento |
| 8 | E na cabine em VR? | A visão não gira (evita enjoo): a nave externa faz o looping; na cabine em tela plana o céu gira; na cabine em VR e na mesa em realidade mista, só os instrumentos avisam. | proposta do refinamento |
| 9 | Como o dono confere? | Fase 2: apertar Q na frente da barreira passa sem dano e soma 50; sem looping perde escudo mesmo esquivando; o indicador de cargas esvazia e recarrega. QA no fechamento. | dono |

### Dúvidas em aberto
- —

### Riscos
- Fase sem saída (barreira sem carga disponível) → T03 valida o intervalo mínimo de 6,5 s entre barreiras nas três fases.
- Looping virar invencibilidade permanente → T01 limita a 2 cargas com recarga de 6 s e exige soltar a tecla.
- Enjoo em VR → T04 não gira a visão da cabine em modo imersivo (fora do escopo, por decisão).
- Fase 1 mudar → T01, T02 e T03 exigem os 22 testes de caracterização intactos; a fase 1 não ganha barreira.
- Desenho do looping e da barreira sem teste de unidade → T04 e T05 testam pose e textos em funções puras; o resto é QA.

### Toca
- [x] tela · [ ] auth · [ ] dados

## Tasks
<!-- 1 task = 1 commit. Uma seção `### TNN — título` por task, na ordem. -->

### T01 — Looping com cargas
**Depende de:** — · **Escopo de escrita:** `src/mission.js`, `test/loop.test.js`

`src/mission.js` exporta `LOOP_TIME = 1`, `LOOP_CHARGES = 2`, `LOOP_RECHARGE = 6`. A missão guarda `loopTime` (tempo restante), `loopCharges` e a contagem da recarga, e expõe `mission.looping` (booleano) e `mission.loopProgress` (0 fora do looping; de 0 a 1 durante).
- Começa quando `input.loop` é verdadeiro **e** não era no passo anterior, há carga, não há looping em curso e a esquiva não está ativa (`dodgeTime <= 0`). Gasta 1 carga. Como na esquiva, o tempo cheio vale ao fim do passo em que começa.
- Durante o looping, `input.fire` e `input.dodge` são ignorados (não atira, não inicia esquiva nem gasta a recarga dela). O comando de direção continua movendo a nave.
- Com menos de 2 cargas, a recarga conta o tempo (também durante o looping) e devolve 1 carga a cada 6 s.
- `reset` devolve as 2 cargas e encerra qualquer looping.

Nos exemplos: passos de 0,05 s numa missão iniciada, sem objetos por perto.

**Aceite**
- [ ] **Dado** uma carga disponível **quando** aperto o looping **então** ele começa, dura 1 s e gasta uma carga
- [ ] **Dado** a tecla segurada **quando** o looping termina **então** outro não começa até eu soltar e apertar de novo
- [ ] **Dado** nenhuma carga **quando** aperto o looping **então** nada acontece
- [ ] **Dado** uma carga gasta **quando** passam 6 s **então** ela volta, até o máximo de 2
- [ ] **Dado** o looping em curso **quando** aperto disparo ou esquiva **então** são ignorados
- [ ] **Dado** a esquiva ativa **quando** aperto o looping **então** ele não começa e a carga fica

**Entradas e saídas** (um teste por linha)
| Entrada | Saída esperada |
|---|---|
| missão iniciada | `loopCharges` 2, `looping` false, `loopProgress` 0 |
| 1 passo com `loop: true` | `looping` true, `loopCharges` 1, `loopTime` 1 |
| depois, 10 passos sem `loop` | `looping` true, `loopProgress` entre 0,45 e 0,55 |
| depois, mais 11 passos | `looping` false, `loopProgress` 0 |
| `loop: true` segurado por 60 passos (3 s) | um único looping: `loopCharges` 1 no fim |
| looping, 25 passos soltos, `loop: true` de novo | segundo looping, `loopCharges` 0 |
| com 0 cargas, soltar e apertar de novo | `looping` false, `loopCharges` 0 |
| gasta 1 carga e espera 6,1 s (122 passos) | `loopCharges` 2 |
| gasta 1 carga e espera 5,9 s (118 passos) | `loopCharges` 1 |
| gasta as 2 cargas (segunda 1,5 s depois da primeira): 6,1 s e 12,1 s depois da primeira | 1 carga e depois 2 |
| 30 s sem usar | `loopCharges` continua 2 |
| durante o looping, `fire: true` | nenhum tiro ativo |
| durante o looping, `dodge: true` | `dodgeTime <= 0` e `dodgeCooldown <= 0` |
| esquiva ativa e `loop: true` no passo seguinte | `looping` false, `loopCharges` 2 |
| durante o looping, comando `x: 1` por 2 passos | `x` = 0,525 (a nave continua obedecendo) |
| `reset()` no meio de um looping com 0 cargas | `looping` false, `loopCharges` 2 |
| missão `ready`, passo com `loop: true` | nada muda |
| `test/mission.test.js` | os 22 passam sem edição |

#### Documentação
<!-- preenchida por green/refactor: o que mudou, como usar, decisões. Não existe doc fora daqui. -->

### T02 — Fora do plano e rasante
**Depende de:** T01 · **Escopo de escrita:** `src/mission.js`, `test/flyby.test.js`

`src/mission.js` exporta `FLYBY_SCORE = 50`; a missão guarda `flybys` (quantos rasantes na fase; `reset` zera). Quando um objeto cruza o plano da nave **durante o looping**:
- drone ou destroço dentro do alcance de colisão: não tira escudo, não inicia o tempo de impacto, soma 50 pontos e 1 em `flybys`;
- drone ou destroço fora do alcance: nada;
- cápsula: não é coletada, mesmo dentro do alcance.
Fora do looping tudo continua como hoje.

Nos exemplos: objeto colocado em `z = PLAYER_Z − 0.5`, looping iniciado um passo antes; passos de 0,05 s.

**Aceite**
- [ ] **Dado** o looping em curso **quando** um destroço na rota cruza a nave **então** o escudo fica intacto e a pontuação sobe 50
- [ ] **Dado** o looping em curso **quando** um drone na rota cruza a nave **então** vale os 50 do rasante (não os 100 de derrubar)
- [ ] **Dado** o looping em curso **quando** uma cápsula cruza a nave **então** a arma não muda
- [ ] **Dado** o looping em curso **quando** um objeto passa longe **então** não há pontos
- [ ] **Dado** o looping terminado **quando** um destroço cruza a nave **então** o escudo cai como hoje

**Entradas e saídas** (um teste por linha)
| Entrada | Saída esperada |
|---|---|
| `rock` em `(0, 0)` cruza durante o looping | `shield` 3, `score` 50, `flybys` 1, `impactCooldown <= 0` |
| `drone` em `(0, 0)` cruza durante o looping | `shield` 3, `score` 50, `flybys` 1 |
| `rock` em `(0.9, 0)` (dentro do alcance de 0,92) | `score` 50 |
| `rock` em `(2, 0)` (fora do alcance) | `score` 0, `flybys` 0 |
| `leque` em `(0.5, 0)` cruza durante o looping | `weapon` `pulso`, `score` 0 |
| dois `rock` na rota cruzando no mesmo looping | `score` 100, `flybys` 2 |
| `rock` na rota cruza 0,1 s depois do fim do looping | `shield` 2, `score` 0 |
| `rock` na rota cruza sem looping | `shield` 2 (como hoje) |
| depois de um rasante, `reset()` | `flybys` 0, `score` 0 |
| `FLYBY_SCORE` | `50` |
| `test/mission.test.js` | os 22 passam sem edição |

#### Documentação
<!-- preenchida por green/refactor: o que mudou, como usar, decisões. Não existe doc fora daqui. -->

### T03 — Barreiras
**Depende de:** T02 · **Escopo de escrita:** `src/mission.js`, `src/sim/levels.js`, `src/levels/fase-2.json`, `src/levels/fase-3.json`, `test/barrier.test.js`

Novo tipo de objeto `barrier`, escrito nas formações como `['barrier', 0, 0]`.
- **Missão:** ao cruzar o plano da nave, a barreira atinge em qualquer posição do corredor, e a esquiva **não** protege. Tira 1 de escudo, a não ser que haja looping em curso (aí conta rasante: +50) ou que o tempo de impacto ainda esteja valendo. Tiros a atravessam: o tiro segue e a barreira fica (inclusive com o Íon). A gravidade não a move.
- **Sonar:** `collisionThreat()` trata a barreira ao alcance como estando sempre na rota, qualquer que seja o comando; continua devolvendo a ameaça mais próxima.
- **Validador:** `barrier` é tipo válido; duas barreiras precisam de pelo menos 6,5 s entre os `at`.
- **Dados:** fase 2 com pelo menos 2 barreiras, fase 3 com pelo menos 4; `src/formations.json` (fase 1) não muda.

**Aceite**
- [ ] **Dado** uma barreira **quando** ela cruza a nave em qualquer ponto do corredor **então** o escudo cai 1, mesmo com a esquiva ativa
- [ ] **Dado** o looping em curso **quando** a barreira cruza a nave **então** o escudo fica intacto e a pontuação sobe 50
- [ ] **Dado** uma barreira **quando** um tiro a alcança **então** o tiro segue e a barreira continua
- [ ] **Dado** uma barreira ao alcance do sonar **quando** consulto a ameaça **então** ela aparece, qualquer que seja o comando
- [ ] **Dado** as três fases **quando** valido e conto **então** não há problemas, a fase 1 não tem barreira, a 2 tem pelo menos 2 e a 3 pelo menos 4, todas com 6,5 s ou mais de intervalo

**Entradas e saídas** (um teste por linha)
| Entrada | Saída esperada |
|---|---|
| `barrier` cruza com a nave em `(0, 0)` | `shield` 2 |
| `barrier` cruza com a nave em `(3.4, -1.64)` | `shield` 2 |
| `barrier` cruza com a esquiva ativa | `shield` 2 |
| `barrier` cruza durante o looping | `shield` 3, `score` 50, `flybys` 1 |
| `barrier` cruza com `impactCooldown` valendo (acabou de bater) | `shield` não cai de novo |
| tiro de Pulso alinhado com a `barrier` | barreira ativa; o tiro continua ativo depois de passar por ela; `score` 0 |
| tiro de Íon alinhado com a `barrier` | barreira ativa |
| fase com planeta (story 02) e uma `barrier`, 40 passos | `x` 0 e `y` 0 |
| `barrier` a 26 de profundidade, `moveX = 5.25` | ameaça é a barreira, `seconds` 2 |
| `rock` na rota a 13 de profundidade e `barrier` a 26 | ameaça é o `rock` |
| `barrier` a 13 e `rock` na rota a 26 | ameaça é a barreira |
| validador: `['barrier', 0, 0]` numa fase mínima | `[]` |
| validador: barreiras em `at` 10 e 14 | 1 problema; o texto contém `barreira` |
| validador: barreiras em `at` 10 e 16.5 | `[]` |
| barreiras por fase em `LEVELS` | 0, ≥ 2, ≥ 4 |
| `validateLevel(LEVELS[i])`, i = 0, 1, 2 | `[]` |
| `test/mission.test.js` | os 22 passam sem edição |

#### Documentação
<!-- preenchida por green/refactor: o que mudou, como usar, decisões. Não existe doc fora daqui. -->

### T04 — Pose do looping, comandos e desenho
**Depende de:** T03 · **Escopo de escrita:** `src/sim/pose.js`, `test/pose.test.js`, `src/main.js`, `src/scene.js`

`src/sim/pose.js` exporta `loopPose(progress, radius = 0.9)` (função pura): `{ pitch, lift, depth }` de um círculo vertical.
- `pitch = 2π × progress` (nariz para cima), `lift = radius × (1 − cos(2π × progress))`, `depth = −radius × sin(2π × progress)` (negativo = à frente).
- Com `progress <= 0` ou `progress >= 1` devolve tudo em 0.

Ligação (build na entrega e QA no fechamento):
- `src/main.js`: a tecla **Q** entra nos comandos de voo e vira `loop` na leitura do teclado; no modo imersivo, `loop` é o botão B do controle direito (`buttons[5]`).
- `src/scene.js`: na visão externa a nave gira em x com o `pitch` e se desloca com `lift` e `depth`; na cabine em tela plana o céu gira com o `pitch`; na cabine em VR e na mesa em realidade mista nada gira. A barreira ganha desenho próprio: uma grade âmbar que cobre o corredor inteiro.

**Aceite**
- [ ] **Dado** o início e o fim do looping **quando** peço a pose **então** tudo vale 0
- [ ] **Dado** um quarto, a metade e três quartos do looping **quando** peço a pose **então** recebo os valores do círculo
- [ ] **Dado** progresso fora de 0 a 1 **quando** peço a pose **então** tudo vale 0
- [ ] **Dado** o jogo no navegador, visão externa **quando** aperto Q **então** a nave faz um círculo vertical completo e volta ao lugar (QA)
- [ ] **Dado** a fase 2 **quando** a barreira se aproxima **então** vejo a grade âmbar fechando o corredor (QA)

**Entradas e saídas** (um teste por linha; tolerância 1e-9)
| Entrada | Saída esperada |
|---|---|
| `loopPose(0)` | `{ pitch: 0, lift: 0, depth: 0 }` |
| `loopPose(0.25)` | `pitch` π/2, `lift` 0,9, `depth` −0,9 |
| `loopPose(0.5)` | `pitch` π, `lift` 1,8, `depth` 0 |
| `loopPose(0.75)` | `pitch` 3π/2, `lift` 0,9, `depth` 0,9 |
| `loopPose(1)` | `{ pitch: 0, lift: 0, depth: 0 }` |
| `loopPose(-0.2)` e `loopPose(1.3)` | tudo 0 |
| `loopPose(0.5, 2)` | `lift` 4 |
| `loopPose(0.25, 2)` | `depth` −2 |
| `loopPose(0.1)` e `loopPose(0.9)` | mesmo `lift`; `depth` com sinais opostos |
| para `progress` de 0,05 a 0,95 | `lift` sempre maior que 0 |

#### Documentação
<!-- preenchida por green/refactor: o que mudou, como usar, decisões. Não existe doc fora daqui. -->

### T05 — Instrumentos do looping e da barreira
**Depende de:** T04 · **Escopo de escrita:** `src/sim/instruments.js`, `test/instruments-loop.test.js`, `src/cabin-instruments.js`, `src/scene.js`, `src/main.js`, `src/style.css`, `jogar/index.html`, `README.md`

`src/sim/instruments.js` ganha duas funções puras:
- `maneuverReadout(mission)`: `{ charges, max, text }`. `text`: `'LOOPING ●●'` com as duas cargas; `'LOOPING ●○ 4s'` com uma (segundos até a próxima, arredondados para cima); `'LOOPING ○○ 6s'` sem nenhuma; `'EM LOOPING'` durante a manobra.
- `threatReadout(threat)`: `{ title, hint }` a partir do retorno de `collisionThreat()`. Sem ameaça: `'ROTA LIVRE'` e `hint` `null`. Destroço ou drone: `'COLISÃO EM 2,0 s'` e `'MUDE O CURSO'`. Barreira: `'BARREIRA EM 2,0 s'` e `'FAÇA O LOOPING'`. Os segundos saem com uma casa e vírgula.

Ligação (build na entrega e QA no fechamento):
- `src/cabin-instruments.js`: a tela do sonar usa `threatReadout` no lugar dos textos montados à mão e desenha a barreira como uma faixa de lado a lado.
- `src/scene.js`: o painel 3D mostra o `text` do looping.
- `jogar/index.html`, `src/style.css`, `src/main.js`: a telemetria ganha o item `LOOPING` e o rodapé de comandos ganha `LOOPING` · `Q`.
- `README.md`: a lista de comandos (teclado e Touch) ganha o looping, e a descrição cita barreiras e rasante.

**Aceite**
- [ ] **Dado** as cargas em cada situação **quando** leio o instrumento **então** recebo o texto da tabela
- [ ] **Dado** uma ameaça comum, uma barreira ou nenhuma **quando** leio o aviso **então** recebo título e orientação da tabela
- [ ] **Dado** o jogo no navegador **quando** gasto um looping **então** o item LOOPING perde uma marca e mostra a contagem até ela voltar (QA)
- [ ] **Dado** a cabine na fase 2 **quando** uma barreira entra no sonar **então** ele mostra `BARREIRA EM … s` e `FAÇA O LOOPING` (QA)
- [ ] **Dado** o rodapé e o README **quando** leio os comandos **então** o looping aparece com a tecla Q e o botão B (QA)

**Entradas e saídas** (um teste por linha)
| Entrada | Saída esperada |
|---|---|
| missão iniciada | `{ charges: 2, max: 2, text: 'LOOPING ●●' }` |
| 1 carga, faltando 3,2 s para a próxima | `text` `'LOOPING ●○ 4s'` |
| 1 carga, faltando 0,4 s | `text` `'LOOPING ●○ 1s'` |
| 0 cargas, faltando 6 s | `text` `'LOOPING ○○ 6s'` |
| durante o looping | `text` `'EM LOOPING'` |
| `threatReadout(null)` | `{ title: 'ROTA LIVRE', hint: null }` |
| ameaça `rock` a 2 s | `{ title: 'COLISÃO EM 2,0 s', hint: 'MUDE O CURSO' }` |
| ameaça `drone` a 0,84 s | `title` `'COLISÃO EM 0,8 s'` |
| ameaça `barrier` a 2 s | `{ title: 'BARREIRA EM 2,0 s', hint: 'FAÇA O LOOPING' }` |
| ameaça `barrier` a 3,46 s | `title` `'BARREIRA EM 3,5 s'` |

#### Documentação
<!-- preenchida por green/refactor: o que mudou, como usar, decisões. Não existe doc fora daqui. -->

## Estado
<!-- tdd:estado:inicio -->
```json
{
  "schema": 1,
  "sprint": "sprint-02-campanha-tres-fases",
  "story": "story-03-looping",
  "status": "aprovada",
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
  "publicada": false,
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
        "T04",
        "T05"
      ]
    }
  ],
  "tasks": {
    "T01": {
      "titulo": "Looping com cargas",
      "depende_de": [],
      "escopo": [
        "src/mission.js",
        "test/loop.test.js"
      ],
      "status": "pendente",
      "rodada": 0,
      "pendentes": [],
      "voltas": {},
      "reforco": false,
      "nos": {},
      "testes_travados": {},
      "commit": null,
      "historico": []
    },
    "T02": {
      "titulo": "Fora do plano e rasante",
      "depende_de": [
        "T01"
      ],
      "escopo": [
        "src/mission.js",
        "test/flyby.test.js"
      ],
      "status": "pendente",
      "rodada": 0,
      "pendentes": [],
      "voltas": {},
      "reforco": false,
      "nos": {},
      "testes_travados": {},
      "commit": null,
      "historico": []
    },
    "T03": {
      "titulo": "Barreiras",
      "depende_de": [
        "T02"
      ],
      "escopo": [
        "src/mission.js",
        "src/sim/levels.js",
        "src/levels/fase-2.json",
        "src/levels/fase-3.json",
        "test/barrier.test.js"
      ],
      "status": "pendente",
      "rodada": 0,
      "pendentes": [],
      "voltas": {},
      "reforco": false,
      "nos": {},
      "testes_travados": {},
      "commit": null,
      "historico": []
    },
    "T04": {
      "titulo": "Pose do looping, comandos e desenho",
      "depende_de": [
        "T03"
      ],
      "escopo": [
        "src/sim/pose.js",
        "test/pose.test.js",
        "src/main.js",
        "src/scene.js"
      ],
      "status": "pendente",
      "rodada": 0,
      "pendentes": [],
      "voltas": {},
      "reforco": false,
      "nos": {},
      "testes_travados": {},
      "commit": null,
      "historico": []
    },
    "T05": {
      "titulo": "Instrumentos do looping e da barreira",
      "depende_de": [
        "T04"
      ],
      "escopo": [
        "src/sim/instruments.js",
        "test/instruments-loop.test.js",
        "src/cabin-instruments.js",
        "src/scene.js",
        "src/main.js",
        "src/style.css",
        "jogar/index.html",
        "README.md"
      ],
      "status": "pendente",
      "rodada": 0,
      "pendentes": [],
      "voltas": {},
      "reforco": false,
      "nos": {},
      "testes_travados": {},
      "commit": null,
      "historico": []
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
