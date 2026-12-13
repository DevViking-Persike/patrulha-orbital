# Jogo de nave para Meta Quest 2

Pesquisa e proposta técnica — 8 de dezembro de 2026.

**A missão existe em duas edições.** A versão web usa Three.js e WebXR. O APK nativo usa Godot e OpenXR. Os modelos originais de nave e cabine foram feitos no Blender e são usados nas duas edições.

O alvo desta pesquisa é **Quest 2**, conforme solicitado, embora a pasta se chame `games-quest-3 `. A compatibilidade futura com Quest 3/3S é desejável, mas precisa de testes próprios. A versão web jogável está na raiz. O APK de teste está em `releases/`. O teste no headset físico está pendente.

## 1. O que este computador já tem

Inventário obtido diretamente do sistema e das instalações locais. Nenhum número de série, credencial ou identificador de conta foi incluído.

| Recurso | Encontrado | Uso no projeto |
| --- | --- | --- |
| Computador | MacBook Pro, Apple M5 Pro, CPU de 15 núcleos, GPU de 16 núcleos | Edição, código, modelagem e compilação |
| Memória | 24 GB | Suficiente como ponto de partida para este escopo; consumo real depende do projeto |
| Sistema | macOS 27.2.1, Apple Silicon | Usar ferramentas arm64 |
| Espaço disponível | Aproximadamente 583 GiB no volume interno e 348 GiB no HDX | Há espaço para os módulos e caches de compilação |
| Unity Editor | **6000.3.25f1**, executável arm64 | Reaproveitar esta versão inicialmente |
| Unity Hub | 3.22.2 | Gerenciar módulos do Editor existente |
| Unity Android Build Support | **Instalado** em `6000.3.25f1/PlaybackEngines/AndroidPlayer` | Disponível para gerar APK pelo Unity |
| Blender | **5.2.3** | Naves, cabine, asteroides e obstáculos |
| Android Studio | 2026.1 | Já oferece ferramentas Android; não precisa ser reinstalado |
| SDK Android | Plataforma Android 35; Build Tools 34.0.0 e 35.0.0 | Reaproveitar, complementando apenas componentes necessários |
| ADB | 37.0.0 | Instalar APK, consultar logs e conectar ao headset |
| Java | OpenJDK 21.0.11 no ambiente geral. Unity incluiu Temurin **17.0.18+8** | Usar o JDK 17 do próprio Unity para compilar APK |
| Android NDK | **r27c, 27.2.12479018**, dentro do AndroidPlayer do Unity | Já corresponde à versão exigida por este Editor |
| Node, npm, pnpm e Bun | Instalados; Node 24.16.0 | Alternativa WebXR e ferramentas auxiliares |
| VS Code, Git, .NET e Xcode | Instalados | Código, versionamento e ferramentas de desenvolvimento |
| Rosetta | Recibo de instalação presente | Atende à dependência de compatibilidade listada pelo Unity para Apple Silicon |
| Godot | Não encontrado em PATH nem nos diretórios de aplicações inspecionados | Exigiria instalar outra engine |
| Meta Quest Virtual Display | Instalado | Não substitui o runtime de PC VR do Quest Link |
| Dispositivo ADB | **Nenhum conectado** no momento da consulta | Ainda não foi possível verificar modelo, versão do sistema ou modo desenvolvedor |

A instalação do Unity foi confirmada pelos arquivos e pelo executável. Ativação da licença e compilação de projeto ainda precisam ser verificadas na primeira execução. O comando `unity` no PATH aponta para o Unity CLI, não diretamente para o executável do Editor.

O Xcode está selecionado em `/Applications/Xcode.app/Contents/Developer`. A documentação do Unity 6.3 lista Rosetta como requisito no Apple Silicon; seu recibo já está presente no sistema. Isso elimina outra instalação potencial, embora a cadeia de compilação ainda dependa do teste inicial. [Requisitos do Unity 6.3](https://docs.unity.com/en-us/engine/6000.3/manual/get-started/install-and-upgrade/getting-started-installing-unity/system-requirements).

A pasta raiz tem um espaço no final do nome. Cite o caminho inteiro em comandos de terminal.

## 2. Uma mudança recente que afeta o Quest 2

Em anúncio de **2 de novembro de 2026**, a Meta informou que o Quest 2 e o Quest Pro chegam ao fim do desenvolvimento de novos recursos. O cronograma publicado prevê o último sistema, Horizon OS **v2.13**, distribuído até março de 2027, e o SDK **v213** como último suportado nesses aparelhos. Correções críticas e de segurança seguem até o fim de 2027; novas submissões de aplicativos para esses modelos permanecem abertas até dezembro de 2027. Aplicativos existentes continuam funcionando e podem receber atualizações. [Anúncio oficial da Meta](https://developers.meta.com/vr/blog/meta-quest-2-quest-pro-end-of-feature-development-what-to-know/).

Isso permite desenvolver o protótipo agora. A decisão técnica é manter um conjunto de dependências testado no Quest 2 e usar recursos básicos de VR e controles. Depois, se houver diferenças de requisitos entre aparelhos, podemos manter builds distintos. Não confundir a numeração do SDK Meta com o nível da API Android. [Orientação de suporte ao Quest 2 após v2.13](https://developers.meta.com/vr/resources/quest-2-quest-pro-legacy-support/).

## 3. Comparação das alternativas

| Caminho | O que reaproveita | O que acrescenta | Quando escolher |
| --- | --- | --- | --- |
| **Unity + OpenXR, APK nativo** | Unity, Hub, Blender, Android Build Support, JDK, NDK, SDK e ADB | Pacotes Unity do projeto | Opção para uma versão APK com o ambiente atual |
| **WebXR + Three.js ou IWSDK** | Node, editor, Chrome, Blender e ADB | Dependências JavaScript; hospedagem HTTPS quando necessário | Melhor opção para iniciar sem outra instalação de ferramentas e compartilhar por link |
| **Godot + OpenXR** | Blender, SDK e ADB | Engine, templates de exportação, JDK e dependências Android compatíveis | Alternativa válida se houver preferência por Godot ou software livre |
| Unreal | Blender e parte das ferramentas Android | Engine e cadeia de desenvolvimento a conferir | Não oferece uma vantagem identificada para este protótipo pequeno |

Unity documenta OpenXR para os recursos centrais e OpenXR: Meta para extensões específicas. Um jogo de nave com controles não exige, por princípio, todos os SDKs Meta. [Pacotes para Quest no Unity 6.3](https://docs.unity.com/en-us/engine/6000.3/manual/xr/configuring-project-for/meta-quest-develop/packages).

WebXR roda dentro do navegador do headset e pode oferecer VR imersiva. A orientação atual da Meta apresenta o IWSDK como caminho principal; Three.js direto também é uma opção para um jogo pequeno. A validação precisa ocorrer no navegador efetivamente disponível no Quest 2. Um site e um APK são entregas distintas; não devemos presumir que trocar de tecnologia depois será automático. [WebXR na Meta](https://developers.meta.com/vr/documentation/web/webxr-overview/).

Godot possui exportação OpenXR para Android. A documentação atual informa que, desde 4.6, o plugin de vendors é opcional para muitos casos, embora recomendado e potencialmente necessário para lojas. Há orientações divergentes entre páginas sobre renderizadores Mobile e Compatibility; a escolha exigiria fixar uma versão e testar no aparelho. [Exportação XR Android](https://docs.godotengine.org/en/stable/tutorials/xr/deploying_to_android.html), [configuração XR](https://docs.godotengine.org/en/stable/tutorials/xr/setting_up_xr.html).

**Escolha para a primeira entrega:** WebXR. Permite validar a mecânica da nave e experimentar os dois modos imersivos pelo mesmo endereço.

## 4. Cadeia Android do Unity já instalada

O Unity Hub guarda os módulos Android em `/Applications/Unity/Hub/Editor/6000.3.25f1/PlaybackEngines/AndroidPlayer`. A primeira inspeção olhou somente em `Unity.app/Contents/PlaybackEngines`, que neste Mac contém apenas o suporte macOS.

| Componente | Verificação local |
| --- | --- |
| Android Build Support | Arquivos de build, Gradle e variações Android presentes |
| JDK | Temurin 17.0.18+8 confirmado com `java -version` |
| NDK | r27c, revisão 27.2.12479018. Executável `clang` respondeu |
| SDK Android do Unity | API 34, 35, 36 e 37.0, Build Tools 36.0.0 e Platform Tools/ADB 36.0.0 |

Essas versões correspondem às [dependências Android do Unity 6.3](https://docs.unity.com/en-us/engine/6000.3/manual/platform-specific/android/getting-started/sdksetup/supported-dependency-versions). Não é preciso baixar novamente os módulos, ajustar o Java global ou reaproveitar o SDK compartilhado para iniciar uma versão nativa. Configurar os pacotes do projeto e fazer a primeira compilação ainda são etapas futuras.

## 5. Conjunto técnico para uma futura versão nativa

| Camada | Escolha inicial |
| --- | --- |
| Engine | Unity 6000.3.25f1, já instalado |
| Renderização | URP, Forward, materiais simples, sem pós-processamento inicial |
| XR | Unity OpenXR com suporte Meta Quest no alvo Android |
| Entrada | Input System, perfil Oculus Touch/OpenXR e ações próprias do jogo |
| Organização do jogador | XR Origin e câmera controlada pelo tracking |
| Linguagem | C# |
| Arte | Blender; exportar modelos explicitamente, por exemplo em FBX |
| Plataforma | Android, ARM64, IL2CPP |
| API gráfica | Vulkan como candidata inicial; comparar OpenGLES3 apenas se um problema justificar |
| Dados de fase | ScriptableObjects para ondas, armas e percurso |
| Salvamento | Preferências e recorde local |

Instalar apenas os pacotes necessários e suas dependências: URP, Input System, XR Plug-in Management, OpenXR e XR Core Utilities. XR Interaction Toolkit pode ser acrescentado se economizar trabalho de interface e simulação; não é obrigatório para implementar a lógica de um rail shooter. OpenXR: Meta entra quando uma extensão necessária justificar suas dependências. Meta XR All-in-One, avatares, voz, multiplayer e MR não fazem parte do primeiro protótipo.

Um detalhe encontrado na consulta ao registry: a tag `latest` de OpenXR e OpenXR: Meta aponta para **7.0.0-pre.1**, com requisito Unity 7000.0. Portanto, não usar `latest` indiscriminadamente. OpenXR **1.19.0** apareceu como candidato estável com requisito mínimo Unity 6000.0; isso não comprova sozinho compatibilidade de toda a combinação nem funcionamento no Quest 2. Resolver as versões no Editor, testar uma cena XR e então fixar `manifest.json` e `packages-lock.json`. [Metadados oficiais OpenXR](https://packages.unity.com/com.unity.xr.openxr), [metadados OpenXR Meta](https://packages.unity.com/com.unity.xr.meta-openxr).

O template URP local já traz Input System e outros pacotes. Parte deles não será necessária ao jogo. A versão do pipeline deve ser a validada pelo Editor, sem inferir a versão adequada a partir da tag pública de um registry.

Para um novo aplicativo imersivo, a página de manifesto consultada recomenda **minSdkVersion 32** e **targetSdkVersion 34**; `compileSdkVersion` deve ser pelo menos o target. Esses valores são diferentes da versão do Build Tools. Conferir o manifesto final gerado e as regras vigentes antes de publicar; não deixar o target mudar automaticamente para a maior API instalada. [Manifesto Android da Meta, atualizado em 30/11/2026](https://developers.meta.com/vr/documentation/native/android/mobile-native-manifest/).

## 6. O primeiro jogo

Nome de trabalho: **Patrulha Orbital**. A referência a Star Fox é de ritmo e mecânica: avanço contínuo por uma rota, desvio de obstáculos, tiros, ondas de inimigos, pontuação e chefe. Naves, personagens, cenário, sons e identidade visual serão próprios.

Escopo proposto da primeira fase:

- Uma missão de aproximadamente três minutos, com início, vitória, derrota e reinício.
- Avanço automático; jogador desloca a nave dentro de uma área lateral e vertical limitada.
- Um tiro principal, uma ação defensiva e uma habilidade especial simples.
- Dois tipos de inimigos, obstáculos/asteroides, itens de escudo e um chefe com poucos padrões.
- Escudo, pontuação e recorde local.
- Arte low poly, cores legíveis e áudio curto.

A construção deve começar com formas primitivas. O chefe e a arte final entram depois que a movimentação e o disparo estiverem funcionando no headset. A primeira versão não precisa de mundo aberto, voo livre em seis eixos, multiplayer, campanha longa ou economia de itens.

### Câmera e conforto

As duas edições oferecem visão externa e visão de cabine. O giro visual da nave preserva o tracking da cabeça. A edição APK acrescenta um modo de cabine na sala, com alinhamento pelo assento cadastrado ou pela pose confirmada pelo jogador.

O jogo nunca deve congelar nem suavizar artificialmente a pose da cabeça para produzir a sensação de estabilidade. A estabilidade vem do desenho do percurso e das referências visuais. Evitar rotação automática de câmera, tremor por impacto e mudanças bruscas de perspectiva. No modo inicial, manter a rota reta e a velocidade frontal constante; curvaturas e boost visual entram após teste.

A manobra de giro pode animar a nave externa e ativar proteção por um breve intervalo. A câmera não executa um giro de 360°. Na cabine, comunicar a ação com som, efeito e escudo. Uma vinheta opcional, ajuste de intensidade e pausa acessível permitem testar tolerância. Cabine e vinheta não garantem conforto para todos. [Locomoção e conforto](https://developers.meta.com/vr/design/locomotion-comfort-usability/), [preferências de locomoção](https://developers.meta.com/vr/design/locomotion-user-preferences/).

### Controles propostos

| Controle | Ação |
| --- | --- |
| Analógico esquerdo | Deslocar a nave no corredor |
| Gatilho direito | Disparar |
| A | Habilidade especial |
| B ou grip | Manobra defensiva |
| Menu esquerdo | Pausar |
| Movimento da cabeça | Olhar livremente, sem comandar a nave |
| Recentralização do sistema | Ajustar posição sentada e direção inicial |

A mira acompanha inicialmente a direção da arma/nave. Mira pelo olhar ou pela mão pode ser experimentada depois. No computador, o mesmo jogo recebe um adaptador de teclado/gamepad para acelerar desenvolvimento; isso não substitui o teste Touch.

## 7. Arquitetura pequena e testável

```mermaid
flowchart LR
    A[Touch ou teclado] --> B[GameInput]
    B --> C[ShipMotor]
    B --> D[WeaponController]
    E[Dados da fase] --> F[RailController]
    F --> G[WaveDirector]
    G --> H[Inimigos e obstáculos em pools]
    C --> I[Estado da partida]
    D --> I
    H --> I
    I --> J[HUD, áudio e resultado]
    K[Tracking OpenXR] --> L[XR Origin e câmera]
```

Responsabilidades previstas:

- `GameInput`: transforma Touch, teclado ou gamepad nas mesmas ações de jogo.
- `RailController`: progresso ao longo da missão e referência de coordenadas.
- `ShipMotor`: movimento lateral/vertical e limites da área de voo.
- `WaveDirector`: agenda inimigos e obstáculos por progresso, usando dados simples.
- `WeaponController`: cadência, disparos e impactos.
- `Health`, `Score` e `GameState`: regras de dano, pontuação, pausa, vitória e derrota.
- Pools pequenos para inimigos, tiros e efeitos; evitar criação e destruição contínuas durante combate.

Separar a apresentação da nave, que pode inclinar e girar, do XR Origin, que preserva o tracking. Escolher uma convenção espacial: no protótipo, é simples manter a origem próxima do jogador e avançar o cenário relativo a ela. Isso ajuda organização e precisão, mas não elimina a sensação visual de movimento.

Projéteis rápidos devem verificar o trajeto entre posições, por raycast ou spherecast, para não atravessar alvos. Colisores simples e camadas de colisão limitam o trabalho. Um GameObject por objeto é suficiente neste escopo; ECS/DOTS não é necessário inicialmente.

## 8. Desempenho no Quest 2

O jogo roda no processador e na GPU **do headset**. O M5 Pro acelera a produção; seu desempenho não demonstra o desempenho final do APK.

Meta mantém páginas gerais que citam 72 fps como mínimo, mas a regra específica **VRC.Quest.Performance.1**, atualizada em 25/11/2026, separa frequência da tela e taxa de renderização: aplicativos interativos usam frequências permitidas a partir de 72 Hz e devem sustentar pelo menos 60 fps, com exceções documentadas. Para este jogo, nossa meta será **72 fps reais estáveis em 72 Hz**, buscando 90 fps depois, sem depender de Application SpaceWarp. [VRC de desempenho](https://developers.meta.com/vr/resources/vrc-quest-performance-1/).

Orçamentos iniciais de engenharia, a ajustar por medições — não são limites oficiais do hardware:

| Métrica | Meta inicial |
| --- | --- |
| Cadência | 72 fps sustentados; 90 fps se houver margem |
| Tempo por quadro | 13,89 ms a 72 Hz; 11,11 ms a 90 Hz |
| Margem | Procurar CPU e GPU abaixo de aproximadamente 10–11 ms em 72 Hz; observar cada estágio, sem somá-los ingenuamente |
| Draw calls | Começar abaixo de aproximadamente 100–150 na cena de combate e medir passes/olhos |
| Geometria visível | Começar em cerca de 100–200 mil triângulos; conferir contagem e custo estereoscópico |
| Objetos ativos | Primeiro teste com até 12 inimigos, 64 projéteis e efeitos limitados |
| Iluminação | Materiais unlit/simple lit, luzes mínimas e sombras desativadas inicialmente |
| Transparência | Poucas partículas e pouco overdraw; explosões curtas |
| Memória gerenciada | Evitar alocações recorrentes no loop de combate após aquecimento |

A Meta explica que draw calls e triângulos dependem do conteúdo e não constituem garantias universais. As faixas conservadoras acima foram escolhidas para este protótipo. Texturas pequenas, materiais compartilhados, instancing quando apropriado, MSAA a medir e renderização estéreo compatível ajudam a preservar margem. [Guia de análise de desempenho](https://developers.meta.com/vr/documentation/unity/unity-perf/?device=QUEST).

Medir no Quest 2 com Unity Profiler para investigação e uma build sem instrumentação pesada para confirmar o resultado. Testar a missão mais intensa e repetição prolongada para detectar aquecimento, quedas, crescimento de memória e erros de pausa/retomada. Registrar FPS, tempos de CPU/GPU e quadros perdidos; média de FPS sozinha esconde travamentos.

## 9. Como desenvolver e testar a partir do Mac

O fluxo principal é **Mac → APK Android → Quest 2**. Quest Link/Air Link para PC VR depende de Windows; o aplicativo Virtual Display encontrado neste Mac não equivale a esse runtime. Podemos desenvolver e compilar no Apple Silicon e testar o APK diretamente no headset. [Requisitos e limitações de Link](https://developers.meta.com/vr/documentation/unity/unity-development-requirements/).

Preparação do aparelho para APK:

1. Associar a conta Meta a uma equipe/organização de desenvolvedor e realizar a verificação exigida.
2. Ativar Developer Mode pelo aplicativo Meta Horizon no celular.
3. Conectar um cabo USB com transmissão de dados e aceitar a autorização de depuração no headset.
4. Confirmar que `adb devices -l` mostra estado `device`.
5. Gerar uma build Android e executar Build And Run, ou instalar o APK por ADB.

As etapas de conta e autorização no headset dependem do usuário. Drivers Oculus adicionais são uma exigência de Windows, não deste Mac. [Configuração oficial do dispositivo](https://developers.meta.com/vr/documentation/native/android/mobile-device-setup/).

Exemplos para quando existir um APK; **não foram executados** nesta pesquisa:

```sh
adb devices -l
adb install -r "Builds/Android/PatrulhaOrbital.apk"
adb logcat -s Unity AndroidRuntime
```

Com mais de um dispositivo, especificar `adb -s SERIAL ...`. A instalação substitui a build de mesmo pacote e depende de assinatura compatível. Para trabalhar por Wi-Fi, configurar uma conexão ADB autorizada e confirmar o suporte do sistema do headset; o primeiro pareamento por USB costuma simplificar o diagnóstico.

No Editor, implementar um modo de teste com teclado para a lógica da fase. Se houver necessidade de simular a API XR no Mac, a Meta oferece XR Simulator para Apple Silicon e indica OpenXR 1.13.0 ou superior. É uma instalação opcional; não valida conforto, desempenho térmico nem funcionamento do APK real. [Meta XR Simulator](https://developers.meta.com/vr/documentation/unity/xrsim-getting-started/).

### Se escolhermos WebXR

Usar o servidor de desenvolvimento existente e encaminhar sua porta, por exemplo:

```sh
adb reverse tcp:5173 tcp:5173
```

Depois abrir `http://localhost:5173` no navegador do headset. Para acesso pela rede a um endereço que não seja localhost, usar HTTPS válido; `http://IP-DO-MAC` não é uma solução geral para WebXR. Um site público em HTTPS pode ser aberto no headset sem instalar um APK. Depuração remota pelo Chrome e ADB exige preparação do dispositivo. [Depuração do navegador](https://developers.meta.com/vr/documentation/web/browser-remote-debugging/?device=QUEST), [contexto seguro para WebXR](https://developers.meta.com/vr/documentation/web/port-vr-xr/).

## 10. Plano de execução e critérios de conclusão

| Marco | Entrega | Evidência para avançar |
| --- | --- | --- |
| 0 — Ambiente nativo | Editor ativado, pacotes fixados e conexão ADB | Compilação Android sem erro e dispositivo reconhecido |
| 1 — Cena XR | Cabine ou referência simples, tracking e leitura dos controles | APK abre em VR no Quest 2; cabeça e Touch respondem; recentralização funciona |
| 2 — Combate básico | Movimento limitado, disparo, alvo, dano e pontuação | Jogar 60 segundos; controles consistentes e projéteis sem atravessar alvos |
| 3 — Missão | Ondas, obstáculos, escudo, chefe e resultado | Completar aproximadamente três minutos, perder e reiniciar |
| 4 — Arte e conforto | Modelos próprios, sons, feedback e ajustes de intensidade | Ler HUD, jogar sentado e pausar sem giros de câmera induzidos |
| 5 — Validação | APK de teste e relatório de desempenho | Sustentar a meta de quadros, repetir sessões e retomar corretamente após menu/suspensão |

O primeiro marco deve reduzir o risco de integração **antes** de produzir muitos modelos ou fases. Para regras independentes de VR, testes pequenos de cadência, dano, limite de movimento e sequência de ondas podem ser úteis. O critério principal é jogar no aparelho real; testes de código ou Play Mode não substituem isso.

O cronograma do APK depende da validação da ideia no headset e de uma decisão sobre distribuição.

## 11. Custos e distribuição

Não há compra de ferramenta identificada como necessária para este protótipo. Unity Personal é gratuito para quem atende aos critérios; a página atual usa o limite de US$ 200 mil de receita/financiamento nos últimos 12 meses, com condições que dependem de quem usa a licença. A elegibilidade da conta não foi verificada. [Unity Personal](https://unity.com/products/unity-personal).

A entrega inicial é um APK instalado localmente no aparelho do desenvolvedor. Isso permite testar sem preparar uma página de loja. Distribuição a testadores por canais Meta e publicação pública são etapas posteriores, com seus requisitos de conta, assinatura, conteúdo e validação. A loja exige binários de 64 bits e assinatura adequada, entre outros critérios. [Requisitos de publicação](https://developers.meta.com/vr/resources/publish-quest-req/), [canais de distribuição](https://developers.meta.com/vr/resources/publish-release-channels/).

Se o objetivo passar a ser comercial, o cronograma de suporte do Quest 2 deve orientar a data de lançamento e os aparelhos adicionais a testar. Para aprender e validar este jogo, o aparelho continua sendo um alvo útil.

## 12. Estado desta pesquisa e decisões pendentes

A primeira missão web oferece 45 segundos de voo, drones, destroços, esquiva, escudo e pontuação. Em desktop há teclado. Em VR e realidade mista, o jogo usa os controles Touch. A realidade mista apresenta uma arena compacta à frente do jogador e deixa o fundo transparente para o passthrough em tons de cinza do Quest 2. [Suporte a realidade mista no navegador](https://developers.meta.com/vr/documentation/web/webxr-mixed-reality/).

A cadeia Android do Unity já está instalada. A build web foi gerada e o fluxo foi verificado no Chrome e no emulador WebXR IWER com perfil Quest 2. A estabilidade, os controles físicos, a qualidade do passthrough e o desempenho continuam pendentes de teste no Quest 2. Consulte o README para executar o protótipo e encaminhar a porta por USB.


A edição APK foi gerada no Godot 4.6.3 com OpenXR Vendors 5.2.1. O Unity exigiu uma licença de Editor ativa nesta máquina. Veja as instruções de instalação e os controles de cabine no [README](./README.md).
