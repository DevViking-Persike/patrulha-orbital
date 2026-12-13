# Gravidade de planetas e luas no voo

> **Story:** `story-02-gravidade` · **Sprint:** `sprint-02-campanha-tres-fases`
> Um arquivo por story: a story, as tasks (com a documentação de cada uma) e o
> estado. O bloco de estado no fim é escrito só pelo `kanban.py`.

## Story
**Como** piloto da Interceptora **quero** sentir a atração de planetas e luas, na nave e nos destroços, **para** que os setores 2 e 3 peçam compensar a rota em vez de só desviar em linha reta.

**Fora do escopo:** inércia do comando (o manche continua de resposta direta); vento solar; deriva própria dos destroços; tiros e cápsulas sofrendo gravidade; colisão com planeta ou lua (ficam fora do corredor); mudar a fase 1; edição Godot/APK.

## Refinamento
### Perguntas e respostas
| # | Pergunta | Resposta | Quem respondeu |
|---|---|---|---|
| 1 | Quais efeitos de física entram? | Só gravidade: um planeta ou lua ao lado do corredor puxa a nave e os destroços, mais forte quanto mais perto. | dono |
| 2 | Como a nave se move hoje? | Velocidade direta: comando × `MOVE_SPEED` (5,25 e 3,25 u/s), sem velocidade guardada (`src/mission.js:106-110`). | código |
| 3 | Como os objetos se movem hoje? | Só em z, a 13 u/s (`src/mission.js:157`); x e y não mudam. | código |
| 4 | O sonar considera o quê? | Linha reta: posição da nave projetada pelo comando atual e objeto parado em x e y (`src/mission.js:58-78`). Com gravidade ele erraria. | código |
| 5 | Onde ficam os corpos? | Fase 2: o planeta Tártaro, fixo à direita e abaixo do corredor. Fase 3: luas que passam pelo corredor, alternando o lado. Fase 1: nenhum. | proposta do refinamento |
| 6 | O jogador consegue vencer a atração? | Sempre: o validador reprova a fase em que a deriva de equilíbrio passa de 60% da velocidade da nave em algum ponto do corredor. | proposta do refinamento |
| 7 | Tiros e cápsulas são puxados? | Não. Tiros são pulsos de energia e as cápsulas têm estabilizador. Destroços e drones são. | proposta do refinamento |
| 8 | Regra que não pode quebrar? | Sem corpos (fase 1) tudo se comporta como hoje: os 22 testes de `test/mission.test.js` passam sem edição. | código + refinamento |
| 9 | Como o dono confere? | Na fase 2, soltando o comando a nave escorrega para o planeta e os destroços fazem curva; o sonar da cabine continua acertando o aviso; na fase 3 cada lua puxa para o seu lado ao passar. QA no fechamento. | dono |

Modelo (vale para todas as tasks):
- **Atração** de um corpo `{ x, y, z, mu, soft }` num ponto `p`: com `r = corpo − p` em três dimensões, `a = mu × r / (|r|² + soft²)^1,5`. Só as componentes x e y são usadas (o voo é sobre trilho em z). Vários corpos se somam.
- **Nave:** guarda uma deriva `(driftX, driftY)`. A cada passo: `deriva += (atração − STABILIZER × deriva) × dt`, com `STABILIZER = 1,5`; a posição anda `(comando + deriva) × dt` e continua presa aos limites. Em campo constante a deriva tende a `atração / 1,5`.
- **Destroços e drones:** guardam `(vx, vy)`, que começam em 0 e somam `atração × dt` a cada passo, sem amortecimento.

### Dúvidas em aberto
- —

### Riscos
- Fase impossível por atração forte demais → T02 põe o limite de 60% no validador e o aplica às três fases.
- O sonar avisar errado com rota curva → T05 exige que a previsão coincida com o que a simulação faz, cenário a cenário.
- A fase 1 mudar → T03, T04 e T05 exigem resultado idêntico ao de hoje quando não há corpos.
- `step` (20) e `advanceTarget` (17) acima do teto de complexidade → catraca; a gravidade entra em métodos próprios.
- Desenho de planeta e luas sem teste de unidade → T06 testa a leitura do instrumento em função pura; o resto é QA.

### Toca
- [x] tela · [ ] auth · [ ] dados

## Tasks
<!-- 1 task = 1 commit. Uma seção `### TNN — título` por task, na ordem. -->

### T01 — Campo gravitacional
**Depende de:** — · **Escopo de escrita:** `src/sim/gravity.js`, `test/gravity.test.js`

`src/sim/gravity.js` exporta `pullAt(bodies, point)`: devolve `{ x, y }` com a soma das atrações dos corpos no ponto `{ x, y, z }`, pela fórmula do modelo. Ignora corpo com `active === false`. `soft` ausente vale 0. Corpo exatamente em cima do ponto com `soft` 0 contribui com zero (nunca `NaN` nem infinito).

**Aceite**
- [ ] **Dado** nenhum corpo **quando** calculo a atração **então** recebo `{ x: 0, y: 0 }`
- [ ] **Dado** um corpo ao lado do ponto **quando** calculo **então** a atração aponta para o corpo e vale `mu / d²` (com `soft` 0)
- [ ] **Dado** o mesmo corpo **quando** o ponto chega mais perto **então** a atração aumenta
- [ ] **Dado** dois corpos **quando** calculo **então** as atrações se somam
- [ ] **Dado** um corpo em cima do ponto **quando** calculo **então** o resultado é finito

**Entradas e saídas** (um teste por linha; comparar com tolerância de 1e-9)
| Entrada | Saída esperada |
|---|---|
| `pullAt([], { x: 0, y: 0, z: -5 })` | `{ x: 0, y: 0 }` |
| corpo `{ x: 10, y: 0, z: -5, mu: 100 }`, ponto `(0, 0, -5)` | `{ x: 1, y: 0 }` |
| mesmo corpo, ponto `(5, 0, -5)` | `{ x: 4, y: 0 }` |
| corpo `{ x: 0, y: -10, z: -5, mu: 100 }`, ponto `(0, 0, -5)` | `{ x: 0, y: -1 }` |
| corpo `{ x: -10, y: 0, z: -5, mu: 100 }`, ponto `(0, 0, -5)` | `{ x: -1, y: 0 }` |
| corpo `{ x: 10, y: 0, z: 5, mu: 100 }`, ponto `(0, 0, -5)` (afastado 10 em z) | `x` = `100 × 10 / 200^1,5` ≈ 0,35355; `y` 0 |
| corpo `{ x: 3, y: 4, z: -5, mu: 250 }`, ponto `(0, 0, -5)` | `{ x: 6, y: 8 }` |
| corpos em `x: 10` e `x: -10`, mesma `mu` | `{ x: 0, y: 0 }` |
| corpos em `(10, 0)` e `(0, 10)`, `mu` 100 | `{ x: 1, y: 1 }` |
| corpo `{ x: 10, y: 0, z: -5, mu: 100, soft: 10 }`, ponto `(0, 0, -5)` | `x` = `1000 / 200^1,5` ≈ 0,35355 |
| corpo em cima do ponto, `soft: 2` | `{ x: 0, y: 0 }` |
| corpo em cima do ponto, sem `soft` | `{ x: 0, y: 0 }` |
| corpo com `active: false` | não conta |

#### Documentação
`src/sim/gravity.js` exporta `pullAt(bodies, point)`: soma, para cada corpo `{ x, y, z, mu, soft?, active? }`, a atração `mu × r / (|r|² + soft²)^1,5` (r em 3D) e devolve `{ x, y }`. Uso: `pullAt(mission.bodies, { x, y, z })`. Decisões: corpo com `active === false` é ignorado; `soft` ausente vale 0; denominador zero (corpo sobre o ponto, sem `soft`) contribui com zero, evitando NaN.

### T02 — Corpos celestes das fases
**Depende de:** T01 · **Escopo de escrita:** `src/sim/levels.js`, `src/mission.js`, `test/bodies.test.js`

Dados (`src/sim/levels.js`): cada fase ganha `bodies`, lista de `{ name, x, y, mu, soft, radius, at? }`. Sem `at` o corpo é **fixo** (fica ao lado da nave, em z = `PLAYER_Z`, a fase toda). Com `at` ele **passa**: entra em z = −59 quando o tempo chega a `at` e se aproxima a 13 u/s.
- Fase 1: `[]`. Fase 2: um corpo fixo `Tártaro` com x > 0 e y < 0. Fase 3: pelo menos 4 luas que passam, alternando o sinal de x.
- Valores de partida (ajuste até o validador aceitar): Tártaro `{ x: 11, y: -3, mu: 200, soft: 2, radius: 6 }`; luas `{ x: ±8.5, y: ±1, mu: 110, soft: 1.5, radius: 2.5 }` em `at` 8, 20, 32, 44 e 56.

Validador (`validateLevel` ganha regras; fase sem `bodies` continua válida):
(f) `mu > 0`, `radius > 0`, `soft ≥ 0`; (g) corpo fora do corredor: `|x| − radius ≥ LIMIT.x + 0,5` ou `|y| − radius ≥ LIMIT.y + 0,5`; (h) corpos que passam com `at` crescente, pelo menos 6 s entre um e outro e `at ≤ duration − 5`; (i) atração vencível: somando os corpos fixos com cada corpo que passa (um por vez, no ponto mais próximo, z = `PLAYER_Z`), em cada um dos 9 pontos da grade `x ∈ {−LIMIT.x, 0, LIMIT.x}` × `y ∈ {−LIMIT.y, 0, LIMIT.y}` vale `|atração.x| / STABILIZER ≤ 0,6 × MOVE_SPEED.x` e `|atração.y| / STABILIZER ≤ 0,6 × MOVE_SPEED.y`.

Missão (`src/mission.js`): exporta `STABILIZER = 1.5` e `MOVE_SPEED`. `reset` monta `mission.bodies` a partir de `level.bodies` (fase sem `bodies` → `[]`), cada item `{ active, name, x, y, z, mu, soft, radius }`. Fixo: ativo desde o início, z = `PLAYER_Z`, não se move. Que passa: inativo até `elapsed ≥ at`; entra em z = −59 e avança `APPROACH_SPEED × dt` por passo (como as ondas, já avança no passo em que entra); sai (inativo) quando z > 49.

**Aceite**
- [ ] **Dado** as três fases **quando** leio `bodies` **então** a fase 1 não tem corpos, a fase 2 tem o Tártaro fixo à direita e abaixo, e a fase 3 tem pelo menos 4 luas alternando o lado
- [ ] **Dado** as três fases **quando** chamo `validateLevel` **então** recebo lista vazia
- [ ] **Dado** um corpo dentro do corredor, com massa inválida ou forte demais **quando** valido **então** recebo um problema que cita o defeito
- [ ] **Dado** uma fase com corpo fixo **quando** a missão roda **então** o corpo está ativo desde o início e não sai do lugar
- [ ] **Dado** uma fase com corpo que passa **quando** o tempo chega ao `at` **então** ele entra ao longe, se aproxima a 13 u/s e some depois de passar

**Entradas e saídas** (um teste por linha)
| Entrada | Saída esperada |
|---|---|
| `LEVELS[0].bodies` | `[]` |
| `LEVELS[1].bodies` | 1 corpo, `name` `'Tártaro'`, sem `at`, `x > 0`, `y < 0` |
| `LEVELS[2].bodies` | ≥ 4 corpos, todos com `at`, sinal de `x` alternando |
| `validateLevel(LEVELS[i])`, i = 0, 1, 2 | `[]` |
| fase válida com `bodies: [{ name: 'P', x: 11, y: -3, mu: 200, soft: 2, radius: 6 }]` | `[]` |
| corpo `{ x: 5, y: 0, mu: 5, soft: 1, radius: 2 }` (encosta no corredor) | 1 problema; o texto contém `corredor` |
| corpo `{ x: 0, y: 6, mu: 20, soft: 1, radius: 2 }` (acima do corredor) | `[]` |
| corpo com `mu: 0` | 1 problema; o texto contém `massa` |
| corpo com `radius: 0` | 1 problema; o texto contém `raio` |
| corpo `{ x: 11, y: 0, mu: 2000, soft: 2, radius: 6 }` | problema; o texto contém `atração` |
| corpos que passam em `at` 10 e 13 | 1 problema; o texto contém `intervalo` |
| corpo que passa em `at: 58` numa fase de 60 s | 1 problema; o texto contém `fim` |
| missão em fase sem `bodies` | `mission.bodies` é `[]` |
| missão com corpo fixo, depois de 2 s | `active` true, `z` = `PLAYER_Z`, `x` e `y` iguais aos do dado |
| missão com corpo `at: 2`, depois de 1 s | `active` false |
| mesmo corpo, depois de 3 s | `active` true, `z` ≈ −59 + 13 × 1 (tolerância 0,7) |
| mesmo corpo, depois de 12 s | `active` false |
| `reset()` depois disso | corpo volta inativo, à espera do `at` |
| `STABILIZER` e `MOVE_SPEED` | `1.5` e `{ x: 5.25, y: 3.25 }` |

#### Documentação
`src/sim/levels.js`: cada fase tem `bodies` (fase 1 `[]`; fase 2 Tártaro fixo; fase 3 cinco luas `at` 8/20/32/44/56 alternando o lado de x e y). `validateLevel` ganhou, em funções próprias (`bodiesProblems` e auxiliares), as regras: massa/raio positivos e suavizador ≥ 0, corpo fora do corredor (folga 0,5), passagens em ordem com ≥ 6 s de intervalo e `at ≤ duration − 5`, e atração vencível (grade 3×3, fixos + uma passagem por vez, ≤ 60% de `MOVE_SPEED`). Fase sem `bodies` continua válida. `src/mission.js`: exporta `STABILIZER = 1.5` e `MOVE_SPEED`; `reset` monta `mission.bodies` (`makeBody`); `advanceBodies(dt)` ativa a passagem quando `elapsed ≥ at` (já avançando no passo de entrada), anda a 13 u/s e desativa em z > 49 (flag `done` impede reentrada até o `reset`). Decisões: a checagem de atração só roda se não houver outro problema de corpo, para cada defeito gerar um único aviso; tolerância de 1e-9 na borda do corredor.

### T03 — A nave deriva com a gravidade
**Depende de:** T02 · **Escopo de escrita:** `src/mission.js`, `test/drift.test.js`

`mission.driftX` e `mission.driftY` começam em 0. A cada passo em voo: atração no ponto da nave (`x`, `y`, `PLAYER_Z`) pelos corpos ativos; `deriva += (atração − STABILIZER × deriva) × dt`; a nave anda `(comando + deriva) × dt` e fica dentro de `LIMIT`. `moveX`/`moveY` continuam sendo só a velocidade do comando.

Nos exemplos: `P` = `{ duration: 60, formations: [], bodies: [{ name: 'P', x: 11, y: 0, mu: 200, soft: 2, radius: 6 }] }`; passos de 0,05 s.

**Aceite**
- [ ] **Dado** um planeta à direita e o comando solto **quando** o tempo passa **então** a nave escorrega para a direita
- [ ] **Dado** o mesmo planeta **quando** seguro o comando todo para a esquerda **então** a nave vai para a esquerda (o piloto vence a atração)
- [ ] **Dado** um campo constante **quando** o tempo passa **então** a deriva tende a `atração / 1,5`
- [ ] **Dado** uma fase sem corpos **quando** voo **então** a nave se move exatamente como hoje e a deriva fica em 0
- [ ] **Dado** a nave encostada no limite **quando** a atração empurra para fora **então** ela não sai do corredor

**Entradas e saídas** (um teste por linha)
| Entrada | Saída esperada |
|---|---|
| fase `P`, sem comando, 40 passos | `x > 0.5`, `driftX > 0`, `y` 0 |
| fase com o corpo em `y: -11` (x 0), sem comando, 40 passos | `y < -0.3`, `driftY < 0`, `x` 0 |
| fase `P`, comando `x: -1`, 20 passos | `x < -2.5` |
| fase `P`, comando `x: 1`, 20 passos | `x` = `LIMIT.x` |
| corpo `{ x: 1000, y: 0, mu: 3000000, soft: 0, radius: 1 }` (≈ 3 u/s² em todo o corredor), sem comando, 200 passos | `driftX` entre 1,96 e 2,04 |
| fase sem corpos, sem comando, 40 passos | `x` 0, `y` 0, `driftX` 0, `driftY` 0 |
| fase sem corpos, comando `x: 1`, 2 passos | `x` = 0,525 (tolerância 1e-9), como hoje |
| fase `P`, depois de 40 passos, `reset()` | `driftX` 0, `driftY` 0, `x` 0 |
| fase `P`, `moveX` depois de um passo sem comando | `0` |
| `test/mission.test.js` | os 22 passam sem edição |

#### Documentação
`src/mission.js`: `reset` zera `driftX`/`driftY`; novo método `moveShip(dt)` (chamado por `step` no lugar do cálculo de posição) soma a atração de `pullAt(bodies, {x, y, z: PLAYER_Z})` à deriva (`deriva += (atração − STABILIZER × deriva) × dt`) e move a nave `(comando + deriva) × dt`, presa a `LIMIT`. `moveX`/`moveY` seguem só o comando; `projectedPosition` (sonar) ficou intacto. Decisões: deriva atualizada antes da posição; sem corpos a atração é 0 e o movimento é idêntico ao anterior; `step` não ganhou complexidade (15, mesma de antes).

### T04 — Destroços e drones fazem curva
**Depende de:** T03 · **Escopo de escrita:** `src/mission.js`, `test/curve.test.js`

Todo objeto entra com `vx` 0 e `vy` 0 (inclusive quando o item do reservatório é reaproveitado). A cada passo, `drone` e `rock` somam `atração × dt` em `(vx, vy)` e andam `(vx, vy) × dt` em x e y; a atração é calculada no ponto do objeto (`x`, `y`, `z`). Cápsulas e tiros não são puxados. Colisão, coleta e acerto de tiro usam a posição já curvada.

Nos exemplos: `P` como na T03, com `formations: [{ at: 0, objects: [...] }]`; passos de 0,05 s.

**Aceite**
- [ ] **Dado** um planeta à direita **quando** um destroço ou drone atravessa o setor **então** ele ganha velocidade para a direita e muda de x
- [ ] **Dado** o mesmo planeta **quando** uma cápsula ou um tiro atravessa **então** segue reto
- [ ] **Dado** uma fase sem corpos **quando** os objetos atravessam **então** x e y não mudam, como hoje
- [ ] **Dado** um item reaproveitado do reservatório **quando** entra de novo **então** começa sem velocidade lateral

**Entradas e saídas** (um teste por linha)
| Entrada | Saída esperada |
|---|---|
| `P` com `['rock', 0, 0]`, 40 passos | `rock.x > 0`, `rock.vx > 0`, `rock.y` 0 |
| `P` com `['drone', -2, 0]`, 40 passos | `drone.x > -2`, `drone.vx > 0` |
| corpo em `y: -11`, `['rock', 0, 0]`, 40 passos | `rock.y < 0`, `rock.vy < 0` |
| `P` com `['leque', 0, 0]`, 40 passos | `x` 0 e `y` 0 |
| `P`, tiro disparado no primeiro passo, 10 passos depois | `shot.x` igual ao do disparo |
| fase sem corpos com `['rock', 1, 0.5]`, 40 passos | `x` 1, `y` 0.5, `vx` 0, `vy` 0 |
| `P`: um `rock` cruza a nave e some; a onda seguinte reaproveita o item | entra com `vx` 0 e `vy` 0 |
| `P` com `['rock', 0, 0]`: quanto mais passos, maior `vx` (20 × 40 passos) | `vx` aos 40 > `vx` aos 20 |
| `test/mission.test.js` | os 22 passam sem edição |

#### Documentação
`src/mission.js`: todo objeto entra com `vx`/`vy` 0 (`spawnDueWaves` zera ao reaproveitar; `createPool` já inicia as peças com 0). Novo método `curveTarget(target, dt)`, chamado no começo de `advanceTarget` (sem ramo novo ali): para `drone` e `rock`, soma `pullAt(bodies, objeto) × dt` em `(vx, vy)` e move `(vx, vy) × dt` em x e y, antes das checagens de tiro e de colisão (que usam a posição já curvada). Cápsulas e tiros não são puxados. Decisões: sem corpos a atração é 0 e nada muda; `advanceTarget` continua em 17 e `step` em 15 (não pioraram); `curveTarget` tem complexidade 2.

### T05 — O sonar prevê a rota curva
**Depende de:** T04 · **Escopo de escrita:** `src/mission.js`, `test/sonar-gravity.test.js`

- `mission.projectedPosition(seconds)`: onde a nave estará mantendo o comando atual, **incluindo** a deriva e o movimento dos corpos que passam.
- `mission.collisionThreat()`: prevê o caminho de cada destroço e drone com a gravidade e devolve o mais próximo que vai cruzar a nave; `seconds` continua sendo profundidade / 13.
- A previsão integra com o mesmo passo do voo (0,05 s), para coincidir com a simulação. Sem corpos ativos, o resultado é o de hoje (fórmula direta).

Nos exemplos: `P` como na T03.

**Aceite**
- [ ] **Dado** uma fase sem corpos **quando** consulto o sonar **então** a previsão é idêntica à de hoje
- [ ] **Dado** um planeta à direita e o comando solto **quando** peço a posição projetada **então** ela coincide com onde a nave realmente chega
- [ ] **Dado** um planeta à direita **quando** um destroço que passaria ao lado é puxado para a rota **então** o sonar o aponta como colisão
- [ ] **Dado** um planeta à direita **quando** um destroço em linha reta com a nave é levado para fora da rota **então** o sonar não o aponta
- [ ] **Dado** qualquer cenário da tabela **quando** comparo o aviso com o que acontece ao voar sem mudar o comando **então** os dois coincidem

**Entradas e saídas** (um teste por linha)
| Entrada | Saída esperada |
|---|---|
| fase sem corpos, `rock` em `(0, 0, PLAYER_Z − 26)` | ameaça é o `rock`, `seconds` 2 (tolerância 1e-9) |
| fase sem corpos, `moveX = 5.25`, `projectedPosition(0.4)` | `x` 2,1 (tolerância 1e-9) |
| fase sem corpos, `moveX = 5.25`, `projectedPosition(2)` | `x` = `LIMIT.x` |
| fase `P`, sem comando: `projectedPosition(2)` × posição real depois de 40 passos | diferença menor que 0,05 em x e em y |
| fase `P`, comando `x: -1` mantido: `projectedPosition(1)` × posição real depois de 20 passos | diferença menor que 0,05 |
| fase `P`, sem comando, um `rock` por vez em `z = PLAYER_Z − 26` e `x` ∈ {−3, −2, −1, −0,7, 0,4, 0,7, 1,4, 2, 3}: `collisionThreat()` aponta o `rock`? depois 45 passos sem comando: perdeu escudo? | as duas respostas são iguais nos 9 casos |
| os mesmos 9 casos | colisão em `x` 0,4, 0,7 e 1,4; sem colisão nos outros seis (todos com folga de pelo menos 0,25 sobre o alcance de 0,92) |
| fase `P`, `rock` em `x` 1,4 (em linha reta, com a nave parada, passaria a 1,4: fora do alcance) | é ameaça: a nave escorrega até a rota dele |
| fase `P`, `rock` em `x` −0,7 (em linha reta acertaria a nave parada) | não é ameaça: a nave sai da rota dele |
| fase `P`, `leque` na rota | cápsula nunca é ameaça |
| fase `P`, dois `rock` na rota a profundidades 13 e 26 | a ameaça é o mais próximo |
| `test/mission.test.js` | os 22 passam sem edição |

#### Documentação
`src/mission.js`: o sonar agora prevê a rota curva. `forecastFlight(durations)` simula a nave e cópias dos corpos em passos de 0,05 s, reusando `moveShip` e a nova função `moveBody` (extraída de `advanceBodies`, então a previsão e o voo usam a mesma regra). `projectedPosition(seconds)` usa essa simulação quando há gravidade (`hasGravity`: corpo ativo ou deriva ≠ 0) e a fórmula direta de antes quando não há. `collisionThreat()` calcula a trajetória da nave uma vez e, por destroço/drone, `crossingDistance` anda o objeto com `curveTarget` junto da nave até cruzar `PLAYER_Z`, comparando a distância com `radius + SHIP_RADIUS`; `seconds` segue sendo profundidade / 13. Decisões: sem gravidade o caminho antigo é preservado (resultado idêntico); corpo ainda inativo (à espera do `at`) não entra na previsão se nenhum outro estiver ativo; tiros, esquiva e abates não entram na previsão; o filtro do sonar foi extraído para `sonarDepth`, e `collisionThreat` ficou com complexidade 7 (era 10), `step` 15 e `advanceTarget` 17 (não pioraram).

### T06 — Gravidade na tela
**Depende de:** T05 · **Escopo de escrita:** `src/sim/instruments.js`, `test/instruments.test.js`, `src/scene.js`, `src/cabin-instruments.js`, `src/main.js`, `src/style.css`, `jogar/index.html`

`src/sim/instruments.js` exporta `gravityReadout(mission)` (função pura): `{ active, strength, arrow, name, text }`.
- Atração no ponto da nave pelos corpos ativos; `strength` = `min(1, |atração| / STABILIZER / (0,6 × MOVE_SPEED.x))`.
- `active` quando `strength ≥ 0,05`.
- `arrow`: uma de `→ ↗ ↑ ↖ ← ↙ ↓ ↘`, pelo setor de 45° da direção da atração (y positivo é para cima).
- `name`: nome, em maiúsculas, do corpo que mais puxa.
- `text`: `'TÁRTARO 62% →'` quando ativo; `'GRAVIDADE —'` quando não.

Ligação (build na entrega e QA no fechamento):
- `src/scene.js`: uma esfera por corpo ativo, do tamanho do `radius`, posicionada como os demais objetos nos modos tela, VR e mesa; o painel 3D mostra o `text`.
- `src/cabin-instruments.js`: a tela do sonar mostra a seta e o texto da atração (a rota tracejada já sai curva pela T05).
- `jogar/index.html`, `src/style.css`, `src/main.js`: a telemetria ganha o item `GRAVIDADE` com o `text`.

**Aceite**
- [ ] **Dado** nenhum corpo ativo **quando** leio o instrumento **então** ele está inativo e mostra `GRAVIDADE —`
- [ ] **Dado** um corpo puxando **quando** leio **então** recebo o nome do corpo, a força em porcentagem e a seta na direção da atração
- [ ] **Dado** dois corpos **quando** leio **então** o nome é o do que puxa mais
- [ ] **Dado** a fase 2 no navegador **quando** jogo **então** vejo o planeta à direita, o item GRAVIDADE com nome, porcentagem e seta, e os destroços fazendo curva (QA)
- [ ] **Dado** a fase 3 **quando** uma lua passa **então** ela aparece do lado certo e o item GRAVIDADE acompanha (QA)
- [ ] **Dado** a fase 1 **quando** jogo **então** o item mostra `GRAVIDADE —` e nada mais muda (QA)

**Entradas e saídas** (um teste por linha; nos exemplos o corpo fica a 1000 de distância, então a atração no ponto da nave é `mu / 1 000 000`)
| Entrada | Saída esperada |
|---|---|
| missão sem corpos | `active` false, `strength` 0, `text` `'GRAVIDADE —'` |
| corpo `Tártaro` em `x: 1000`, `mu: 2362500` (atração 2,3625 = metade do máximo) | `active` true, `strength` 0,5 (tolerância 0,01), `arrow` `'→'`, `name` `'TÁRTARO'`, `text` `'TÁRTARO 50% →'` |
| corpo em `x: -1000` | `arrow` `'←'` |
| corpo em `y: 1000` | `arrow` `'↑'` |
| corpo em `y: -1000` | `arrow` `'↓'` |
| corpo em `(1000, 1000)` | `arrow` `'↗'` |
| corpo em `(-1000, -1000)` | `arrow` `'↙'` |
| corpo em `(-1000, 1000)` e em `(1000, -1000)` | `'↖'` e `'↘'` |
| `mu: 9000000` (acima do máximo) | `strength` 1, `text` termina em `'100% →'` |
| `mu: 100000` (2% do máximo) | `active` false, `text` `'GRAVIDADE —'` |
| corpo `A` fraco à esquerda e `B` forte à direita | `name` `'B'`, `arrow` `'→'` |
| corpo com `active: false` | não conta |

#### Documentação
<!-- preenchida por green/refactor: o que mudou, como usar, decisões. Não existe doc fora daqui. -->
`src/sim/instruments.js`: `gravityReadout(mission)` (pura) soma a atração dos corpos ativos no ponto da nave (`pullAt`, z = `PLAYER_Z`) e devolve `{ active, strength, arrow, name, text }`; `strength = min(1, |atração| / STABILIZER / (0,6 × MOVE_SPEED.x))`, ativo a partir de 0,05; a seta vem do setor de 45° do ângulo da atração; `name` é o corpo que mais puxa sozinho, em maiúsculas. Ligação: `src/scene.js` ganhou `paintBodies` (8 esferas reutilizadas, uma por corpo ativo, raio = `radius`, via `place`, escala 0,22/0,78/1 em mesa/VR/tela; na cabine recuam 10 em z; azul para corpo fixo, cinza para lua; ocultas no menu) e o painel 3D mostra o `text` à direita; `src/cabin-instruments.js` desenha o `text` no canto inferior direito do sonar (`drawGravity`); `jogar/index.html` + `src/style.css` + `src/main.js` ganham o item de telemetria `ATRAÇÃO` com o `text` (inicial `GRAVIDADE —`), atualizado em `updateHud`. Decisões: a lógica nova ficou em funções próprias, então `paint` (59), `render` (15), `controllers` (14) e `drawSonar` (17) não pioraram; `strength` guarda o valor real mesmo abaixo de 0,05 (só `active` e `text` o mascaram); o planeta decorativo de fundo foi mantido.

### T07 — Voo e sonar integram no mesmo passo fixo
**Depende de:** T06 · **Escopo de escrita:** `src/mission.js`, `test/fixed-step.test.js`

Correção do bloqueante 1 da revisão cruzada (rodada 1): o voo recebia o intervalo real entre quadros (1/60, 1/72, 1/90 s no navegador e no headset), e o sonar integrava em 0,05 s; com Tártaro, o sonar dizia rota livre e o destroço acertava a nave.

`src/mission.js` exporta `PHYSICS_DT = 1 / 120`. `step(dt, input)` divide o `dt` recebido em `n = ceil(dt / PHYSICS_DT)` subpassos iguais (cada um ≤ `PHYSICS_DT`) para o movimento sob gravidade (deriva da nave, curva de destroços e drones, avanço dos corpos); o resto do passo (tempo, ondas, tiros, esquiva, colisão) segue como hoje, uma vez por `step`. A previsão do sonar (`forecastFlight`) integra em passos de `PHYSICS_DT`. O sonar avisa quando a distância prevista no cruzamento é menor que `radius + SHIP_RADIUS + SONAR_MARGIN`, com `SONAR_MARGIN = 0.1` exportado.

**Aceite**
- [ ] **Dado** Tártaro, nave na origem, comando solto e um destroço de raio 0,68 em (−0,17, 0, −31) **quando** leio o sonar e depois voo em passos de 1/60 s até o cruzamento **então** o sonar avisou e o escudo caiu
- [ ] **Dado** o mesmo voo em passos de 1/60, 1/72, 1/90 e 0,05 s **quando** comparo a posição da nave depois de 2 s **então** as quatro diferem entre si menos de 0,02 em x e em y
- [ ] **Dado** uma fase sem corpos **quando** voo em qualquer um desses passos **então** a nave e os objetos andam exatamente como antes da gravidade (testes de `test/mission.test.js` seguem verdes)

**Entradas e saídas** (um teste por linha; `T` = fase 2 de `LEVELS`, a partir de `elapsed = 0`; `P` = fase de teste da T03)
| Entrada | Saída esperada |
|---|---|
| `PHYSICS_DT` e `SONAR_MARGIN` | `1 / 120` e `0.1` |
| `T`, destroço `rock` raio 0,68 em (−0,17, 0, −31), `collisionThreat()` | ameaça presente (não `null`) |
| mesmo cenário, voo em passos de 1/60 s sem comando até o destroço cruzar `PLAYER_Z` | `shield` cai de 3 para 2 |
| `P`, sem comando, 2 s em passos de 1/60 × 2 s em passos de 0,05 | `|Δx| < 0.02` e `|Δy| < 0.02` |
| `P`, sem comando, 2 s em passos de 1/90 × 2 s em passos de 1/72 | `|Δx| < 0.02` e `|Δy| < 0.02` |
| `P`, sem comando: `projectedPosition(2)` × posição real depois de 2 s em passos de 1/60 | diferença menor que 0,02 em x e em y |
| `step(0.05)` com `P` | a deriva é integrada em 6 subpassos (posição igual à de 6 × `step(1/120)`, diferença < 1e-9) |

#### Documentação
<!-- preenchida por green/refactor: o que mudou, como usar, decisões. Não existe doc fora daqui. -->

### T08 — Sonar conta os corpos que entram durante a previsão
**Depende de:** T07 · **Escopo de escrita:** `src/mission.js`, `test/sonar-entering-body.test.js`

Correção do bloqueante 2 da revisão cruzada: a previsão só considerava os corpos já ativos. Em Hécate, um pouco antes de uma lua entrar, o sonar projetava em linha reta e anunciava uma colisão que a lua desviava.

A previsão do sonar simula também os corpos que passam e que entram (`at ≤ elapsed + horizonte`) durante o horizonte da previsão, a partir do instante em que entram, com a mesma regra de `advanceBodies`. A projeção em linha reta só vale quando não há corpo ativo, nenhum corpo entra no horizonte e a deriva é zero.

**Aceite**
- [ ] **Dado** Hécate aos 7,95 s, nave na origem, comando solto e destroço de raio 0,68 em (−0,92, 0, −58) **quando** leio o sonar **então** não há aviso para esse destroço, e o voo até o cruzamento mantém o escudo em 3
- [ ] **Dado** um corpo que entra durante a previsão e puxa um destroço para a rota da nave **quando** leio o sonar antes da entrada **então** há aviso, e o voo confirma a colisão
- [ ] **Dado** uma fase com corpos que só entram depois do horizonte **quando** leio o sonar **então** a previsão é a de linha reta

**Entradas e saídas** (um teste por linha; `H` = fase 3 de `LEVELS`)
| Entrada | Saída esperada |
|---|---|
| `H`, `elapsed = 7.95`, destroço `rock` raio 0,68 em (−0,92, 0, −58), `collisionThreat()` | `null` |
| mesmo cenário, voo em passos de 1/60 s sem comando até o destroço cruzar `PLAYER_Z` | `shield` continua 3 |
| `H`, `elapsed = 7.95`: `projectedPosition(1)` × posição real depois de 1 s em passos de 1/60 | diferença menor que 0,02 em x e em y |
| `H`, `elapsed = 0` (primeira lua só aos 8 s), `projectedPosition(2)` | igual à linha reta (`x + moveX × 2`, `y + moveY × 2`) |

Os cenários com colisão confirmada (segunda linha do aceite) ficam a cargo do red, que escolhe o destroço pela simulação e escreve o caso com os números encontrados.

#### Documentação
<!-- preenchida por green/refactor: o que mudou, como usar, decisões. Não existe doc fora daqui. -->

### T09 — Validador exige números finitos nos corpos
**Depende de:** T08 · **Escopo de escrita:** `src/sim/levels.js`, `test/bodies-numbers.test.js`

Correção do bloqueante 3 da revisão cruzada: um corpo sem `y` passava no validador (a atração virava `NaN` e as comparações deixavam passar), e a nave virava `NaN` no primeiro passo.

Antes das outras regras de corpo, cada corpo precisa ter `x`, `y`, `mu`, `soft` e `radius` como números finitos; corpo que passa precisa ter `at` finito. Faltando ou inválido: um problema com `coordenada` (x, y) ou `corpo` (os demais), e as regras que dependem desse corpo não rodam.

**Entradas e saídas** (um teste por linha; base = fase 2 de `LEVELS` com Tártaro modificado)
| Entrada | Saída esperada |
|---|---|
| Tártaro sem `y` | 1 problema; o texto contém `coordenada` |
| Tártaro com `x: NaN` | 1 problema; o texto contém `coordenada` |
| Tártaro com `y: '0'` (texto) | 1 problema; o texto contém `coordenada` |
| Tártaro com `x: Infinity` | 1 problema; o texto contém `coordenada` |
| Tártaro sem `mu` | 1 problema; o texto contém `corpo` |
| Tártaro com `soft: null` | 1 problema; o texto contém `corpo` |
| fase 3 com uma lua sem `at` | 1 problema; o texto contém `corpo` |
| `validateLevel(LEVELS[i])`, i = 0, 1, 2 | `[]` |

#### Documentação
<!-- preenchida por green/refactor: o que mudou, como usar, decisões. Não existe doc fora daqui. -->

### T10 — Rótulo GRAVIDADE na telemetria
**Depende de:** T09 · **Escopo de escrita:** `jogar/index.html`, `src/sim/instruments.js`, `test/gravity-label.test.js`

Correção do bloqueante 4 da revisão cruzada: o item da telemetria se chamava `ATRAÇÃO`; o aceite da T06 pede o rótulo visível `GRAVIDADE`.

`src/sim/instruments.js` exporta `GRAVITY_LABEL = GRAVIDADE`, e o item da telemetria em `jogar/index.html` usa esse rótulo. O valor continua sendo o `text` de `gravityReadout`, sem mudança (inativo `GRAVIDADE —`, ativo `TÁRTARO 62% →`), para não mexer nos testes travados da T06.

**Entradas e saídas** (um teste por linha)
| Entrada | Saída esperada |
|---|---|
| `GRAVITY_LABEL` | `GRAVIDADE` |
| `jogar/index.html` lido como texto: o `<span>` do item de telemetria que contém `id="gravity"` | `GRAVIDADE` |
| `jogar/index.html` lido como texto | não contém `ATRAÇÃO` |

#### Documentação
<!-- preenchida por green/refactor: o que mudou, como usar, decisões. Não existe doc fora daqui. -->

## Fechamento

### Revisão cruzada — rodada 1 — Codex

Revisados os seis commits de T01 a T06. Os 167 testes passaram, incluindo os 22 de `test/mission.test.js`, que permanece idêntico ao arquivo anterior à story. Os testes de campo, deriva, curvatura e leitura do instrumento exercitam as regras isoladas. Os seguintes casos escaparam à suíte.

- **Bloqueante (T05) — colisão sem aviso a 60 Hz.** O voo recebe o intervalo real entre quadros em `src/main.js:162`, enquanto o sonar integra em passos de 0,05 s em `src/mission.js:145`. O teste de comparação usa sempre 0,05 s em `test/sonar-gravity.test.js:23`. Com o planeta de Tártaro, nave na origem, comando solto e um destroço de raio 0,68 em (−0,17, 0, −31), o sonar indicou rota livre. Em passos de 1/60 s o escudo caiu de 3 para 2.
- **Bloqueante (T05) — aviso falso antes da entrada de uma lua.** Em `src/mission.js:105` e `src/mission.js:145`, a decisão de projetar em linha reta considera apenas o estado atual. Em Hécate, aos 7,95 s, com a nave na origem e um destroço de raio 0,68 em (−0,92, 0, −58), o sonar anunciou colisão. Mantendo o comando solto em passos de 0,05 s, a primeira lua entrou aos 8 s e o escudo permaneceu em 3 após o cruzamento. O teste de passagem em `test/sonar-gravity.test.js:71` começa a comparação depois de a lua entrar.
- **Bloqueante (T02) — fase aprovada com coordenada ausente.** Retirando apenas `y` do Tártaro, a distância horizontal satisfaz `src/sim/levels.js:52`. A atração vira NaN e as comparações em `src/sim/levels.js:72` deixam o dado passar. Na reprodução, `validateLevel` devolveu `[]` e ambas as coordenadas da nave viraram NaN no primeiro passo. A validação precisa exigir coordenadas numéricas finitas antes de calcular a atração.
- **Bloqueante (T06) — rótulo do instrumento.** A telemetria em `jogar/index.html:20` identifica o item como `ATRAÇÃO`. O aceite pede o rótulo visível `GRAVIDADE` também durante a leitura ativa, quando o valor mostra apenas nome, porcentagem e seta. O teste da função pura em `test/instruments.test.js:1` não cobre o rótulo HTML.
- **Sugestão (T05/T06) — reaproveitar a trajetória ao desenhar o sonar.** Em `src/cabin-instruments.js:82`, cada um dos 18 pontos reinicia a previsão a partir da nave. Em presença de gravidade, `src/mission.js:118` copia todos os corpos a cada passo de cada previsão. Uma trajetória compartilhada por atualização evitaria repetir os passos iniciais no desenho da cabine.

Na leitura estática, a nova telemetria escreve com `textContent` em `src/main.js:93`. O diff não introduz credenciais nem operações que exijam autorização.

## Estado
<!-- tdd:estado:inicio -->
```json
{
  "schema": 1,
  "sprint": "sprint-02-campanha-tres-fases",
  "story": "story-02-gravidade",
  "status": "correcao",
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
        "T04",
        "T05",
        "T06"
      ]
    }
  ],
  "tasks": {
    "T01": {
      "titulo": "Campo gravitacional",
      "depende_de": [],
      "escopo": [
        "src/sim/gravity.js",
        "test/gravity.test.js"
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
          "evidencia": "node --test test/gravity.test.js → 13 de 13 falharam por ERR_ASSERTION (ex.: x: esperado 4, obtido undefined). node --test \"test/**/*.test.js\" → 77 testes anteriores passaram, 13 novos falharam. test/gravity.test.js travado.",
          "quando": "2026-12-13T04:59:20Z",
          "rodada": 0
        },
        "green": {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "node --test \"test/**/*.test.js\" → 90 passando, 0 falhando (13 de test/gravity.test.js agora verdes, 77 anteriores sem regressão). cc.mjs src/sim/gravity.js → pullOf 3, pullAt 3.",
          "quando": "2026-12-13T05:00:06Z",
          "rodada": 0
        },
        "refactor": {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Nada a refatorar: gravity.js ja tem pullOf/pullAt pequenas, sem duplicacao. node --test: 90 testes, 90 pass, 0 fail. cc.mjs src/sim/gravity.js: pullOf=3, pullAt=3 (maior=3, teto 10). Documentacao da T01 ja correta.",
          "quando": "2026-12-13T05:00:42Z",
          "rodada": 0
        },
        "complexidade": {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 2 função(ões) tocada(s), maior=3, teto=10",
          "quando": "2026-12-13T05:01:12Z",
          "rodada": 0
        },
        "mutacao": {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 96.67% ≥ piso 80.0% | mortos=29 sobreviventes=1 sem_cobertura=0 outros=0 | sobrevivente (não reprova): src/sim/gravity.js:3 ArithmeticOperator → body.y + point.y",
          "quando": "2026-12-13T05:01:17Z",
          "rodada": 0
        },
        "entrega": {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "testes 90/90 verdes, build ok (reports/build), lint inexistente no projeto, verificar-testes intacto, diff dentro do escopo",
          "quando": "2026-12-13T05:02:36Z",
          "rodada": 0
        }
      },
      "testes_travados": {
        "test/gravity.test.js": "0875147c88efc29bc21299960e7158e34f1440e4bcd26971671cb2ab89567f43"
      },
      "commit": "c5452d7a1c3acd573637f4df8a43f21591371971",
      "historico": [
        {
          "no": "red",
          "resultado": "pass",
          "executor": "codex",
          "modelo": "gpt-6.2-astra",
          "fornecedor": "openai",
          "evidencia": "node --test test/gravity.test.js → 13 de 13 falharam por ERR_ASSERTION (ex.: x: esperado 4, obtido undefined). node --test \"test/**/*.test.js\" → 77 testes anteriores passaram, 13 novos falharam. test/gravity.test.js travado.",
          "quando": "2026-12-13T04:59:20Z",
          "rodada": 0
        },
        {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "node --test \"test/**/*.test.js\" → 90 passando, 0 falhando (13 de test/gravity.test.js agora verdes, 77 anteriores sem regressão). cc.mjs src/sim/gravity.js → pullOf 3, pullAt 3.",
          "quando": "2026-12-13T05:00:06Z",
          "rodada": 0
        },
        {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Nada a refatorar: gravity.js ja tem pullOf/pullAt pequenas, sem duplicacao. node --test: 90 testes, 90 pass, 0 fail. cc.mjs src/sim/gravity.js: pullOf=3, pullAt=3 (maior=3, teto 10). Documentacao da T01 ja correta.",
          "quando": "2026-12-13T05:00:42Z",
          "rodada": 0
        },
        {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 2 função(ões) tocada(s), maior=3, teto=10",
          "quando": "2026-12-13T05:01:12Z",
          "rodada": 0
        },
        {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 96.67% ≥ piso 80.0% | mortos=29 sobreviventes=1 sem_cobertura=0 outros=0 | sobrevivente (não reprova): src/sim/gravity.js:3 ArithmeticOperator → body.y + point.y",
          "quando": "2026-12-13T05:01:17Z",
          "rodada": 0
        },
        {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "testes 90/90 verdes, build ok (reports/build), lint inexistente no projeto, verificar-testes intacto, diff dentro do escopo",
          "quando": "2026-12-13T05:02:36Z",
          "rodada": 0
        }
      ]
    },
    "T02": {
      "titulo": "Corpos celestes das fases",
      "depende_de": [
        "T01"
      ],
      "escopo": [
        "src/sim/levels.js",
        "src/mission.js",
        "test/bodies.test.js"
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
          "evidencia": "node --test test/bodies.test.js → 23 de 23 testes novos falharam por ERR_ASSERTION. Exemplo: para mu = 0, esperado 1 problema, obtido 0. node --test \"test/**/*.test.js\" → 90 anteriores passaram e apenas os 23 novos falharam. test/bodies.test.js travado.",
          "quando": "2026-12-13T05:03:48Z",
          "rodada": 0
        },
        "green": {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "node --test test/**/*.test.js → 113 passando, 0 falhando; build vite ok; cc: validateLevel 9, step 15, advanceTarget 17 (inalteradas), novas funcoes <=8",
          "quando": "2026-12-13T05:05:37Z",
          "rodada": 0
        },
        "refactor": {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Nada a refatorar: diff de T02 ja em funcoes pequenas (bodiesProblems e auxiliares, makeBody, advanceBodies) e documentado. node --test: 113 pass, 0 fail. Complexidade atual: advanceBodies 8, bodiesProblems 7, passTimeProblems 7, validateLevel 9 (igual a base), reset 6; step 15 e advanceTarget 17 iguais a base (HEAD), nao pioraram. Maior complexidade em funcao nova/tocada nao antiga = 9.",
          "quando": "2026-12-13T05:06:13Z",
          "rodada": 0
        },
        "complexidade": {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 16 função(ões) tocada(s), maior=15, teto=10; DÉBITO src/mission.js:119 Method 'step' cc=15 (antes 15, não piorou)",
          "quando": "2026-12-13T05:06:54Z",
          "rodada": 0
        },
        "mutacao": {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 87.19% ≥ piso 80.0% (mortos=177 sobreviventes=26 sem_cobertura=0 outros=0; mut.mjs --diff, relatorio reports/mutation/mutation.json)",
          "quando": "2026-12-13T05:07:12Z",
          "rodada": 0
        },
        "entrega": {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "verificar-testes ok; 113 testes verdes; build ok (reports/build); sem comando de lint no projeto; diff dentro do escopo; doc da T02 preenchida",
          "quando": "2026-12-13T05:08:17Z",
          "rodada": 0
        }
      },
      "testes_travados": {
        "test/bodies.test.js": "6a482298157dab344090a62c170e06af7546d585ea275fb2b44b5ad3f6e7874c"
      },
      "commit": "1087f0219117957403834e0e3740c5c1964d670d",
      "historico": [
        {
          "no": "red",
          "resultado": "pass",
          "executor": "codex",
          "modelo": "gpt-6.2-astra",
          "fornecedor": "openai",
          "evidencia": "node --test test/bodies.test.js → 23 de 23 testes novos falharam por ERR_ASSERTION. Exemplo: para mu = 0, esperado 1 problema, obtido 0. node --test \"test/**/*.test.js\" → 90 anteriores passaram e apenas os 23 novos falharam. test/bodies.test.js travado.",
          "quando": "2026-12-13T05:03:48Z",
          "rodada": 0
        },
        {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "node --test test/**/*.test.js → 113 passando, 0 falhando; build vite ok; cc: validateLevel 9, step 15, advanceTarget 17 (inalteradas), novas funcoes <=8",
          "quando": "2026-12-13T05:05:37Z",
          "rodada": 0
        },
        {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Nada a refatorar: diff de T02 ja em funcoes pequenas (bodiesProblems e auxiliares, makeBody, advanceBodies) e documentado. node --test: 113 pass, 0 fail. Complexidade atual: advanceBodies 8, bodiesProblems 7, passTimeProblems 7, validateLevel 9 (igual a base), reset 6; step 15 e advanceTarget 17 iguais a base (HEAD), nao pioraram. Maior complexidade em funcao nova/tocada nao antiga = 9.",
          "quando": "2026-12-13T05:06:13Z",
          "rodada": 0
        },
        {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 16 função(ões) tocada(s), maior=15, teto=10; DÉBITO src/mission.js:119 Method 'step' cc=15 (antes 15, não piorou)",
          "quando": "2026-12-13T05:06:54Z",
          "rodada": 0
        },
        {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 87.19% ≥ piso 80.0% (mortos=177 sobreviventes=26 sem_cobertura=0 outros=0; mut.mjs --diff, relatorio reports/mutation/mutation.json)",
          "quando": "2026-12-13T05:07:12Z",
          "rodada": 0
        },
        {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "verificar-testes ok; 113 testes verdes; build ok (reports/build); sem comando de lint no projeto; diff dentro do escopo; doc da T02 preenchida",
          "quando": "2026-12-13T05:08:17Z",
          "rodada": 0
        }
      ]
    },
    "T03": {
      "titulo": "A nave deriva com a gravidade",
      "depende_de": [
        "T02"
      ],
      "escopo": [
        "src/mission.js",
        "test/drift.test.js"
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
          "evidencia": "node --test test/drift.test.js → 9 de 9 falharam por ERR_ASSERTION. Com o planeta à direita, após 40 passos sem comando, esperado x > 0.5, obtido 0. Suíte completa: 113 anteriores passaram, incluindo os 22 de test/mission.test.js. test/drift.test.js travado.",
          "quando": "2026-12-13T05:09:08Z",
          "rodada": 0
        },
        "green": {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "node --test test/**/*.test.js → 122 passando, 0 falhando (drift.test.js e mission.test.js verdes); cc.mjs: step 15→15, advanceTarget 17→17, moveShip 1",
          "quando": "2026-12-13T05:09:50Z",
          "rodada": 0
        },
        "refactor": {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Nada a refatorar: diff de src/mission.js e minimo (moveShip extraido, sem duplicacao). node --test: 122 pass, 0 fail. Complexidade atual vs base HEAD: step=15 (igual), advanceTarget=17 (igual), moveShip=1 (novo); maior funcao tocada nova = 1; antigas nao pioraram.",
          "quando": "2026-12-13T05:10:17Z",
          "rodada": 0
        },
        "complexidade": {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 3 função(ões) tocada(s), maior=15, teto=10; DÉBITO src/mission.js:122 Method 'step' cc=15 (antes 15, não piorou)",
          "quando": "2026-12-13T05:10:55Z",
          "rodada": 0
        },
        "mutacao": {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 94.74% ≥ piso 80.0%; mortos=18 sobreviventes=1 sem_cobertura=0 outros=0",
          "quando": "2026-12-13T05:11:05Z",
          "rodada": 0
        },
        "entrega": {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "verificar-testes ok; 122 testes verdes; build de conferencia ok; sem lint no projeto; diff dentro do escopo; documentacao preenchida",
          "quando": "2026-12-13T05:11:50Z",
          "rodada": 0
        }
      },
      "testes_travados": {
        "test/drift.test.js": "ef5a7205173d9745b2a547112ba29605f7bacbafe771d540fdd1a18575d8d9f3"
      },
      "commit": "c7299c19cf016b9f571371313ed17d5c6a3ef29d",
      "historico": [
        {
          "no": "red",
          "resultado": "pass",
          "executor": "codex",
          "modelo": "gpt-6.2-astra",
          "fornecedor": "openai",
          "evidencia": "node --test test/drift.test.js → 9 de 9 falharam por ERR_ASSERTION. Com o planeta à direita, após 40 passos sem comando, esperado x > 0.5, obtido 0. Suíte completa: 113 anteriores passaram, incluindo os 22 de test/mission.test.js. test/drift.test.js travado.",
          "quando": "2026-12-13T05:09:08Z",
          "rodada": 0
        },
        {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "node --test test/**/*.test.js → 122 passando, 0 falhando (drift.test.js e mission.test.js verdes); cc.mjs: step 15→15, advanceTarget 17→17, moveShip 1",
          "quando": "2026-12-13T05:09:50Z",
          "rodada": 0
        },
        {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Nada a refatorar: diff de src/mission.js e minimo (moveShip extraido, sem duplicacao). node --test: 122 pass, 0 fail. Complexidade atual vs base HEAD: step=15 (igual), advanceTarget=17 (igual), moveShip=1 (novo); maior funcao tocada nova = 1; antigas nao pioraram.",
          "quando": "2026-12-13T05:10:17Z",
          "rodada": 0
        },
        {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 3 função(ões) tocada(s), maior=15, teto=10; DÉBITO src/mission.js:122 Method 'step' cc=15 (antes 15, não piorou)",
          "quando": "2026-12-13T05:10:55Z",
          "rodada": 0
        },
        {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 94.74% ≥ piso 80.0%; mortos=18 sobreviventes=1 sem_cobertura=0 outros=0",
          "quando": "2026-12-13T05:11:05Z",
          "rodada": 0
        },
        {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "verificar-testes ok; 122 testes verdes; build de conferencia ok; sem lint no projeto; diff dentro do escopo; documentacao preenchida",
          "quando": "2026-12-13T05:11:50Z",
          "rodada": 0
        }
      ]
    },
    "T04": {
      "titulo": "Destroços e drones fazem curva",
      "depende_de": [
        "T03"
      ],
      "escopo": [
        "src/mission.js",
        "test/curve.test.js"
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
          "evidencia": "node --test test/curve.test.js → 8 de 8 falharam por ERR_ASSERTION. Após 40 passos com o planeta à direita, esperado rock.x > 0, obtido 0. O pulso já mantém o x do disparo, mas o drone no mesmo campo segue reto. node --test \"test/**/*.test.js\" → os 122 testes anteriores passaram, incluindo os 22 de missão. test/curve.test.js travado.",
          "quando": "2026-12-13T05:12:44Z",
          "rodada": 0
        },
        "green": {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "node --test \"test/**/*.test.js\" -> 130 passando, 0 falhando (inclui test/curve.test.js e os 22 de mission.test.js). cc.mjs src/mission.js: curveTarget 2, advanceTarget 17 (antes 17), step 15 (antes 15).",
          "quando": "2026-12-13T05:13:58Z",
          "rodada": 0
        },
        "refactor": {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Nada a refatorar: diff da task em src/mission.js e minimo (curveTarget novo, complexidade 2, sem ramo novo em advanceTarget; vx/vy zerados em createPool e spawnDueWaves). node --test test/**/*.test.js: 130 pass, 0 fail (22 de mission e curve.test.js intactos). cc.mjs src/mission.js: maior tocada = advanceTarget 17 (antiga, igual ao que a documentacao registra, nao piorou), step 15 inalterada, curveTarget 2, demais tocadas <=2. Documentacao da T04 ja descreve o uso.",
          "quando": "2026-12-13T05:14:36Z",
          "rodada": 0
        },
        "complexidade": {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 5 função(ões) tocada(s), maior=17, teto=10; DÉBITO src/mission.js:205 Method 'advanceTarget' cc=17 (antes 17, não piorou)",
          "quando": "2026-12-13T05:15:21Z",
          "rodada": 0
        },
        "mutacao": {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 82.14% ≥ piso 80.0% (mortos=23 sobreviventes=5 sem_cobertura=0 outros=0)",
          "quando": "2026-12-13T05:15:32Z",
          "rodada": 0
        },
        "entrega": {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "verificar-testes ok; 130 testes verdes; build de conferencia ok; sem lint no projeto; diff dentro do escopo; documentacao preenchida",
          "quando": "2026-12-13T05:16:02Z",
          "rodada": 0
        }
      },
      "testes_travados": {
        "test/curve.test.js": "c31451ddab2c0b247fca06ad9ee78f150b61097c0fcb59b597b8b795449f89d1"
      },
      "commit": "526c7fb38d7b8132d0516b66f150266df9b7bc55",
      "historico": [
        {
          "no": "red",
          "resultado": "pass",
          "executor": "codex",
          "modelo": "gpt-6.2-astra",
          "fornecedor": "openai",
          "evidencia": "node --test test/curve.test.js → 8 de 8 falharam por ERR_ASSERTION. Após 40 passos com o planeta à direita, esperado rock.x > 0, obtido 0. O pulso já mantém o x do disparo, mas o drone no mesmo campo segue reto. node --test \"test/**/*.test.js\" → os 122 testes anteriores passaram, incluindo os 22 de missão. test/curve.test.js travado.",
          "quando": "2026-12-13T05:12:44Z",
          "rodada": 0
        },
        {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "node --test \"test/**/*.test.js\" -> 130 passando, 0 falhando (inclui test/curve.test.js e os 22 de mission.test.js). cc.mjs src/mission.js: curveTarget 2, advanceTarget 17 (antes 17), step 15 (antes 15).",
          "quando": "2026-12-13T05:13:58Z",
          "rodada": 0
        },
        {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Nada a refatorar: diff da task em src/mission.js e minimo (curveTarget novo, complexidade 2, sem ramo novo em advanceTarget; vx/vy zerados em createPool e spawnDueWaves). node --test test/**/*.test.js: 130 pass, 0 fail (22 de mission e curve.test.js intactos). cc.mjs src/mission.js: maior tocada = advanceTarget 17 (antiga, igual ao que a documentacao registra, nao piorou), step 15 inalterada, curveTarget 2, demais tocadas <=2. Documentacao da T04 ja descreve o uso.",
          "quando": "2026-12-13T05:14:36Z",
          "rodada": 0
        },
        {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 5 função(ões) tocada(s), maior=17, teto=10; DÉBITO src/mission.js:205 Method 'advanceTarget' cc=17 (antes 17, não piorou)",
          "quando": "2026-12-13T05:15:21Z",
          "rodada": 0
        },
        {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 82.14% ≥ piso 80.0% (mortos=23 sobreviventes=5 sem_cobertura=0 outros=0)",
          "quando": "2026-12-13T05:15:32Z",
          "rodada": 0
        },
        {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "verificar-testes ok; 130 testes verdes; build de conferencia ok; sem lint no projeto; diff dentro do escopo; documentacao preenchida",
          "quando": "2026-12-13T05:16:02Z",
          "rodada": 0
        }
      ]
    },
    "T05": {
      "titulo": "O sonar prevê a rota curva",
      "depende_de": [
        "T04"
      ],
      "escopo": [
        "src/mission.js",
        "test/sonar-gravity.test.js"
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
          "evidencia": "Reforço: 12 testes novos em test/sonar-gravity.test.js, arquivo travado. node --test \"test/**/*.test.js\": 154/154 passam. Aplicadas isoladamente as 36 trocas sobreviventes da T05 em cópia temporária: 34 provocaram ERR_ASSERTION. IDs 82 e 83 equivalentes no fluxo público: o sonar só admite alvos à frente, z cresce a cada passo e a busca retorna no primeiro cruzamento, logo previousZ < PLAYER_Z é sempre verdadeiro até o retorno.",
          "quando": "2026-12-13T05:21:59Z",
          "rodada": 1
        },
        "green": {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "rtk proxy node --test \"test/**/*.test.js\" → 142 passando, 0 falhando (inclui os 7 de test/sonar-gravity.test.js e os 22 de mission.test.js); cc.mjs src/mission.js: máx 10 (collisionThreat), step 15 e advanceTarget 17 inalterados",
          "quando": "2026-12-13T05:18:39Z",
          "rodada": 0
        },
        "refactor": {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "142 testes verdes (node --test), mission.test.js intacto; extraida sonarDepth de collisionThreat (10->7); maior complexidade tocada = 7 (collisionThreat, moveBody); step 15 e advanceTarget 17 inalteradas (debito antigo)",
          "quando": "2026-12-13T05:19:33Z",
          "rodada": 0
        },
        "complexidade": {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 13 função(ões) tocada(s), maior=7, teto=10",
          "quando": "2026-12-13T05:22:39Z",
          "rodada": 1
        },
        "mutacao": {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 98.48% ≥ piso 80.0% | mortos=130 sobreviventes=2 sem_cobertura=0 outros=0 | sobreviventes (nao reprovam): src/mission.js:60 ConditionalExpression → true; src/mission.js:60 EqualityOperator → previousZ <= PLAYER_Z",
          "quando": "2026-12-13T05:23:00Z",
          "rodada": 1
        },
        "entrega": {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "testes 154/154 verdes, build ok (reports/build), testes travados intactos, sem lint no projeto",
          "quando": "2026-12-13T05:23:34Z",
          "rodada": 1
        }
      },
      "testes_travados": {
        "test/sonar-gravity.test.js": "0209f48390de410d6ab00ca021ca341c20b55cceea7fd356819828623e0e4cb7"
      },
      "commit": "85daff066138db52f74d44d213a31c60072901e6",
      "historico": [
        {
          "no": "red",
          "resultado": "pass",
          "executor": "codex",
          "modelo": "gpt-6.2-astra",
          "fornecedor": "openai",
          "evidencia": "node --test test/sonar-gravity.test.js → 12 de 12 falharam por ERR_ASSERTION. Junto a P, após 2 s sem comando, o sonar prevê x = 0 e o voo chega a x = 1,607747 (tolerância 0,05). node --test \"test/**/*.test.js\" → 130 anteriores passaram e apenas os 12 novos falharam. test/sonar-gravity.test.js travado.",
          "quando": "2026-12-13T05:17:14Z",
          "rodada": 0
        },
        {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "rtk proxy node --test \"test/**/*.test.js\" → 142 passando, 0 falhando (inclui os 7 de test/sonar-gravity.test.js e os 22 de mission.test.js); cc.mjs src/mission.js: máx 10 (collisionThreat), step 15 e advanceTarget 17 inalterados",
          "quando": "2026-12-13T05:18:39Z",
          "rodada": 0
        },
        {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "142 testes verdes (node --test), mission.test.js intacto; extraida sonarDepth de collisionThreat (10->7); maior complexidade tocada = 7 (collisionThreat, moveBody); step 15 e advanceTarget 17 inalteradas (debito antigo)",
          "quando": "2026-12-13T05:19:33Z",
          "rodada": 0
        },
        {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 13 função(ões) tocada(s), maior=7, teto=10",
          "quando": "2026-12-13T05:20:09Z",
          "rodada": 0
        },
        {
          "no": "mutacao",
          "resultado": "fail",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: FAIL — nota 72.73% < piso 80.0%\nVIVO src/mission.js:37 ConditionalExpression [Survived] → true\nVIVO src/mission.js:37 LogicalOperator [Survived] → !body.active || !body.done\nVIVO src/mission.js:40 EqualityOperator [Survived] → body.z >= BODY_EXIT_Z\nVIVO src/mission.js:40 BooleanLiteral [Survived] → false\nVIVO src/mission.js:50 EqualityOperator [Survived] → depth >= 0\nVIVO src/mission.js:50 ConditionalExpression [Survived] → true\nVIVO src/mission.js:50 ConditionalExpression [Survived] → true\nVIVO src/mission.js:50 EqualityOperator [Survived] → depth < SONAR_RANGE\nVIVO src/mission.js:60 ConditionalExpression [Survived] → true\nVIVO src/mission.js:60 EqualityOperator [Survived] → path.z > PLAYER_Z\nVIVO src/mission.js:60 EqualityOperator [Survived] → previousZ <= PLAYER_Z\nVIVO src/mission.js:60 ArithmeticOperator [Survived] → path.y + frame.y\nVIVO src/mission.js:105 ConditionalExpression [Survived] → true\nVIVO src/mission.js:105 EqualityOperator [Survived] → this.driftX === 0\nVIVO src/mission.js:105 ConditionalExpression [Survived] → false\nVIVO src/mission.js:105 MethodExpression [Survived] → this.bodies.every(body => body.active)\nVIVO src/mission.js:105 ConditionalExpression [Survived] → false\nVIVO src/mission.js:105 EqualityOperator [Survived] → this.driftY === 0\nVIVO src/mission.js:115 ArithmeticOperator [Survived] → elapsed - dt\nVIVO src/mission.js:115 MethodExpression [Survived] → Math.max(this.duration, elapsed + dt)\nVIVO src/mission.js:123 ConditionalExpression [Survived] → false\nVIVO src/mission.js:123 BlockStatement [Survived] → {}\nVIVO src/mission.js:126 ArithmeticOperator [Survived] → this.moveY / seconds\nVIVO src/mission.js:126 ArithmeticOperator [Survived] → this.y - this.moveY * seconds\nVIVO src/mission.js:129 ArithmeticOperator [Survived] → seconds / FLIGHT_DT - 1e-9\nVIVO src/mission.js:131 ArithmeticOperator [Survived] → whole / FLIGHT_DT\nVIVO src/mission.js:132 ConditionalExpression [Survived] → true\nVIVO src/mission.js:132 EqualityOperator [Survived] → rest >= 1e-9\nVIVO src/mission.js:132 ConditionalExpression [Survived] → false\nVIVO src/mission.js:132 CallExpression [Survived] → ;\nVIVO src/mission.js:132 EqualityOperator [Survived] → rest <= 1e-9\nVIVO src/mission.js:134 ObjectLiteral [Survived] → {}\nVIVO src/mission.js:139 EqualityOperator [Survived] → crossingDistance(this, target, frames) < reach\nVIVO src/mission.js:141 EqualityOperator [Survived] → Math.hypot(target.x - pilot.x, target.y - pilot.y) < reach\nVIVO src/mission.js:141 ArithmeticOperator [Survived] → target.y + pilot.y\nVIVO src/mission.js:141 ArithmeticOperator [Survived] → target.x + pilot.x",
          "quando": "2026-12-13T05:20:32Z",
          "rodada": 0,
          "dono": "red"
        },
        {
          "no": "red",
          "resultado": "pass",
          "executor": "codex",
          "modelo": "gpt-6.2-astra",
          "fornecedor": "openai",
          "evidencia": "Reforço: 12 testes novos em test/sonar-gravity.test.js, arquivo travado. node --test \"test/**/*.test.js\": 154/154 passam. Aplicadas isoladamente as 36 trocas sobreviventes da T05 em cópia temporária: 34 provocaram ERR_ASSERTION. IDs 82 e 83 equivalentes no fluxo público: o sonar só admite alvos à frente, z cresce a cada passo e a busca retorna no primeiro cruzamento, logo previousZ < PLAYER_Z é sempre verdadeiro até o retorno.",
          "quando": "2026-12-13T05:21:59Z",
          "rodada": 1
        },
        {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 13 função(ões) tocada(s), maior=7, teto=10",
          "quando": "2026-12-13T05:22:39Z",
          "rodada": 1
        },
        {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 98.48% ≥ piso 80.0% | mortos=130 sobreviventes=2 sem_cobertura=0 outros=0 | sobreviventes (nao reprovam): src/mission.js:60 ConditionalExpression → true; src/mission.js:60 EqualityOperator → previousZ <= PLAYER_Z",
          "quando": "2026-12-13T05:23:00Z",
          "rodada": 1
        },
        {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "testes 154/154 verdes, build ok (reports/build), testes travados intactos, sem lint no projeto",
          "quando": "2026-12-13T05:23:34Z",
          "rodada": 1
        }
      ]
    },
    "T06": {
      "titulo": "Gravidade na tela",
      "depende_de": [
        "T05"
      ],
      "escopo": [
        "src/sim/instruments.js",
        "test/instruments.test.js",
        "src/scene.js",
        "src/cabin-instruments.js",
        "src/main.js",
        "src/style.css",
        "jogar/index.html"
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
          "evidencia": "node --test test/instruments.test.js → 13 falhas por ERR_ASSERTION: esperava uma leitura do instrumento, obtido undefined pelo esqueleto de gravityReadout. node --test \"test/**/*.test.js\" → 154 anteriores passaram, apenas os 13 novos falharam. test/instruments.test.js travado.",
          "quando": "2026-12-13T05:24:19Z",
          "rodada": 0
        },
        "green": {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "rtk proxy node --test 'test/**/*.test.js' -> 167 passando, 0 falhando (test/instruments.test.js 13/13); npm run build -- --outDir reports/build --emptyOutDir -> built OK; CC: paint 59, render 15, controllers 14, drawSonar 17 inalterados; ligação scene/cabine/telemetria implementada, QA no navegador pendente",
          "quando": "2026-12-13T05:26:19Z",
          "rodada": 0
        },
        "refactor": {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Refatorado em src/scene.js: removida linha duplicada ctx.fillStyle no HUD, removido wrapper bodyMaterial, extraido viewScale() (usado em paintBodies e paint). node --test: 167 pass 0 fail. npm run build -- --outDir reports/build: built OK. cc.mjs: paintBodies 9->7, paint 59->57, gravityReadout 7, drawGravity/viewScale <=3; antigas (drawSonar 17, render 15, controllers 14) inalteradas; maior funcao nova/tocada nao-legada = 7.",
          "quando": "2026-12-13T05:27:05Z",
          "rodada": 0
        },
        "mutacao": {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 80.0% ≥ piso 80.0% | mortos=40 sobreviventes=10 sem_cobertura=0 outros=0 | sobreviventes (não reprovam, piso atingido): src/sim/instruments.js:19 EqualityOperator, :19 ConditionalExpression, :29 ArrayDeclaration, :29 MethodExpression, :29 ConditionalExpression, :32 EqualityOperator, :33 StringLiteral, :34 StringLiteral, :34 OptionalChaining, :34 StringLiteral",
          "quando": "2026-12-13T05:27:42Z",
          "rodada": 0
        },
        "complexidade": {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 14 função(ões) tocada(s), maior=57, teto=10 | DÉBITO src/cabin-instruments.js:49 Function 'drawSonar' cc=17 (antes 17, não piorou) | DÉBITO src/scene.js:359 Function 'paint' cc=57 (antes 59, não piorou)",
          "quando": "2026-12-13T05:27:44Z",
          "rodada": 0
        },
        "entrega": {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "verificar-testes ok (1 travado, 0 alterados); 167 testes verdes; build de conferencia ok; projeto sem lint; diff dentro do escopo; doc preenchida",
          "quando": "2026-12-13T17:06:56Z",
          "rodada": 0
        }
      },
      "testes_travados": {
        "test/instruments.test.js": "bc870b6d6d31e404c3abea286b2c26d1c33b66e85a5bd41faf6c9660e9f1047b"
      },
      "commit": "496d4ab13d46642921e20f682070bea5a137c5cc",
      "historico": [
        {
          "no": "red",
          "resultado": "pass",
          "executor": "codex",
          "modelo": "gpt-6.2-astra",
          "fornecedor": "openai",
          "evidencia": "node --test test/instruments.test.js → 13 falhas por ERR_ASSERTION: esperava uma leitura do instrumento, obtido undefined pelo esqueleto de gravityReadout. node --test \"test/**/*.test.js\" → 154 anteriores passaram, apenas os 13 novos falharam. test/instruments.test.js travado.",
          "quando": "2026-12-13T05:24:19Z",
          "rodada": 0
        },
        {
          "no": "green",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "rtk proxy node --test 'test/**/*.test.js' -> 167 passando, 0 falhando (test/instruments.test.js 13/13); npm run build -- --outDir reports/build --emptyOutDir -> built OK; CC: paint 59, render 15, controllers 14, drawSonar 17 inalterados; ligação scene/cabine/telemetria implementada, QA no navegador pendente",
          "quando": "2026-12-13T05:26:19Z",
          "rodada": 0
        },
        {
          "no": "refactor",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "Refatorado em src/scene.js: removida linha duplicada ctx.fillStyle no HUD, removido wrapper bodyMaterial, extraido viewScale() (usado em paintBodies e paint). node --test: 167 pass 0 fail. npm run build -- --outDir reports/build: built OK. cc.mjs: paintBodies 9->7, paint 59->57, gravityReadout 7, drawGravity/viewScale <=3; antigas (drawSonar 17, render 15, controllers 14) inalteradas; maior funcao nova/tocada nao-legada = 7.",
          "quando": "2026-12-13T05:27:05Z",
          "rodada": 0
        },
        {
          "no": "mutacao",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "MUTACAO: PASS — nota 80.0% ≥ piso 80.0% | mortos=40 sobreviventes=10 sem_cobertura=0 outros=0 | sobreviventes (não reprovam, piso atingido): src/sim/instruments.js:19 EqualityOperator, :19 ConditionalExpression, :29 ArrayDeclaration, :29 MethodExpression, :29 ConditionalExpression, :32 EqualityOperator, :33 StringLiteral, :34 StringLiteral, :34 OptionalChaining, :34 StringLiteral",
          "quando": "2026-12-13T05:27:42Z",
          "rodada": 0
        },
        {
          "no": "complexidade",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "haiku",
          "fornecedor": "anthropic",
          "evidencia": "COMPLEXIDADE: PASS — 14 função(ões) tocada(s), maior=57, teto=10 | DÉBITO src/cabin-instruments.js:49 Function 'drawSonar' cc=17 (antes 17, não piorou) | DÉBITO src/scene.js:359 Function 'paint' cc=57 (antes 59, não piorou)",
          "quando": "2026-12-13T05:27:44Z",
          "rodada": 0
        },
        {
          "no": "entrega",
          "resultado": "pass",
          "executor": "claude",
          "modelo": "sonnet",
          "fornecedor": "anthropic",
          "evidencia": "verificar-testes ok (1 travado, 0 alterados); 167 testes verdes; build de conferencia ok; projeto sem lint; diff dentro do escopo; doc preenchida",
          "quando": "2026-12-13T17:06:56Z",
          "rodada": 0
        }
      ]
    },
    "T07": {
      "titulo": "Voo e sonar integram no mesmo passo fixo",
      "depende_de": [
        "T06"
      ],
      "escopo": [
        "src/mission.js",
        "test/fixed-step.test.js"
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
    "T08": {
      "titulo": "Sonar conta os corpos que entram durante a previsão",
      "depende_de": [
        "T07"
      ],
      "escopo": [
        "src/mission.js",
        "test/sonar-entering-body.test.js"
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
    "T09": {
      "titulo": "Validador exige números finitos nos corpos",
      "depende_de": [
        "T08"
      ],
      "escopo": [
        "src/sim/levels.js",
        "test/bodies-numbers.test.js"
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
    "T10": {
      "titulo": "Rótulo GRAVIDADE na telemetria",
      "depende_de": [
        "T09"
      ],
      "escopo": [
        "jogar/index.html",
        "src/sim/instruments.js",
        "test/gravity-label.test.js"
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
    "rodada": 1,
    "pendentes": [],
    "voltas": {
      "revisao": 1
    },
    "nos": {
      "revisao": {
        "no": "revisao",
        "resultado": "fail",
        "executor": "codex",
        "modelo": "gpt-6.2-astra",
        "fornecedor": "openai",
        "evidencia": "4 bloqueantes: sonar omite colisão a 60 Hz em Tártaro, anuncia colisão falsa antes da primeira lua, validador aprova coordenada ausente que torna a nave NaN, telemetria exibe ATRAÇÃO em vez do rótulo GRAVIDADE. 1 sugestão de reaproveitar a previsão. 167/167 testes passaram. Reproduções em Fechamento.",
        "quando": "2026-12-13T17:08:42Z",
        "rodada": 1
      }
    },
    "historico": [
      {
        "no": "revisao",
        "resultado": "fail",
        "executor": "codex",
        "modelo": "gpt-6.2-astra",
        "fornecedor": "openai",
        "evidencia": "4 bloqueantes: sonar omite colisão a 60 Hz em Tártaro, anuncia colisão falsa antes da primeira lua, validador aprova coordenada ausente que torna a nave NaN, telemetria exibe ATRAÇÃO em vez do rótulo GRAVIDADE. 1 sugestão de reaproveitar a previsão. 167/167 testes passaram. Reproduções em Fechamento.",
        "quando": "2026-12-13T17:08:42Z",
        "rodada": 1
      }
    ]
  },
  "parada": null
}
```
<!-- tdd:estado:fim -->
