# Patrulha Orbital

Uma campanha de três fases (Cinturão de Cérbero, Maré de Tártaro e Luas de Hécate, com 45, 60 e 75 segundos) para desviar de destroços, derrubar drones e atravessar cada setor com escudo. Vencer uma fase abre a seguinte; perder permite repetir a mesma fase, e os pontos das fases vencidas ficam guardados no total. Cada drone vale 100 pontos. A Interceptora e a cabine são modelos originais do Blender compartilhados pelas duas edições. Na cabine, o sonar à esquerda destaca um objeto na trajetória atual e estima o tempo até a colisão. O painel central mostra a missão e o escudo. A tela de armas à direita mostra a arma equipada, a munição e as cápsulas à frente. As chaves, seletores e teclas modelados compõem o painel visual.

## Armas coletáveis

Passe pelos aros coloridos para equipar a arma da cápsula. O gatilho ou a barra de espaço dispara a arma que estiver equipada.

| Arma | Efeito | Munição |
| --- | --- | --- |
| Pulso | Disparo rápido e concentrado | Ilimitada |
| Leque | Três disparos abertos | 12 cargas |
| Íon | Destrói drones e destroços | 6 cargas |

O Pulso volta automaticamente quando a munição especial acaba. O sonar prevê o choque se você mantiver o comando atual. Se mudar de rumo, a previsão é recalculada.

## Vitrine e jogo no navegador

```sh
npm ci
npm run dev
```

Abra a [vitrine local](http://127.0.0.1:5173/) para ver o jogo e o download. Em [jogar](http://127.0.0.1:5173/jogar/), selecione **Externa** ou **Cabine**. Use **WASD** ou as setas para mover, **Espaço** para disparar, **Shift** para esquivar, **C** para trocar de câmera e **Esc** para pausar.

No **Meta Quest Browser**, escolha **Entrar em VR** para jogar no espaço com as duas câmeras. Use o analógico esquerdo, o gatilho direito, o grip direito e o botão **A** para trocar de câmera. **Realidade mista** abre a arena compacta de mesa. Os botões aparecem conforme o suporte do aparelho.

Para abrir o servidor local por USB, habilite o modo desenvolvedor, aceite a depuração USB e execute:

```sh
adb devices -l
adb reverse tcp:5173 tcp:5173
```

Abra `http://localhost:5173/jogar/` no headset. Por Wi-Fi, sirva a pasta `dist/` em um endereço HTTPS válido. O comando `npm run build` atualiza essa pasta. [Depuração WebXR no Quest](https://developers.meta.com/vr/documentation/web/browser-remote-debugging/?device=QUEST).

## Dois voos no Quest 2

[Guia de teste no visor e no navegador](docs/quest2/README.md) · [Métricas do Neurônio e comparação das entregas](docs/quest2/METRICAS.md)

Abra [Dois voos no Meta Quest Browser](https://orbita.victorpersike.dev.br/navinha/?quest=2). O menu carrega apenas as capas. Selecione Sal de Órbita ou Carcará e use **Entrar em VR** para ver o cenário ou **Entrar em AR** para colocar a maquete à frente. Os botões aparecem conforme o suporte informado pelo navegador. O link **Jogar na tela** volta ao modo normal.

Nos dois jogos, o gatilho inicia, dispara e retoma. Pilote com o analógico, clique nele para pausar e use A ou X para trocar a vista. No Carcará, B ou Y troca a arma e a empunhadura faz o giro. No Sal de Órbita, B ou Y também pausa.

O perfil solicita 72 Hz se o sistema oferecer essa taxa, usa escala linear de renderização 0,8 e pede redução do detalhe periférico. A [documentação da Meta sobre frequência no WebXR](https://developers.meta.com/vr/documentation/web/webxr-frames/) explica a diferença entre a taxa configurada e a que o jogo consegue entregar.

Saia do modo imersivo para ver a medição. Os FPS são a quantidade de intervalos entre callbacks WebXR dividida pelo tempo em voo ativo. O P95 é o intervalo abaixo do qual ficam 95% das amostras, com resolução de 0,1 ms e indicação de limite a partir de 1.000 ms. As pausas ficam de fora. Se repetir a partida dentro da mesma sessão imersiva, o resultado agrega os períodos de jogo. O menu mostra a última sessão com amostras de cada voo na aba atual. A medição fica no navegador e não mede o compositor, a GPU ou o conforto físico. Para comparar, repita os dois voos no mesmo modo e com a mesma duração.

## APK para o Meta Quest

O [APK de teste](./releases/PatrulhaOrbital-Quest.apk) é um aplicativo Android ARM64 com OpenXR. Abre direto no headset e traz cabine 3D, visão externa, radar, som e vibração nos controles.

Com o Quest conectado por USB e o modo desenvolvedor ativo, rode a partir da pasta do jogo:

```sh
adb devices -l
adb install -r ./releases/PatrulhaOrbital-Quest.apk
```

Abra **Patrulha Orbital** em **Fontes desconhecidas** na biblioteca do Quest. Jogue sentado.

| Controle Touch | Ação |
| --- | --- |
| Analógico esquerdo | Mover |
| Gatilho direito | Iniciar, disparar ou confirmar o alinhamento |
| Empunhadura direita | Esquivar |
| **A** | Trocar entre cabine e visão externa |
| **B** | Abrir ou fechar a cabine sobre a sala em realidade mista |
| **Y** esquerdo | Solicitar a configuração da sala durante o alinhamento, se o sistema oferecer o recurso |

### Usar a cadeira real

1. Sente-se e pressione **B**. Autorize o acesso aos dados da sala se o Quest pedir.
2. Se precisar cadastrar o ambiente, pressione **Y** no controle esquerdo e siga a configuração oferecida pelo headset.
3. Olhe em frente e confirme com o gatilho direito. O jogo tenta usar um assento cadastrado próximo. Na falta dele, ajusta a cabine pela sua posição e direção ao confirmar.

A estrutura, os painéis e o manche são virtuais. A sala permanece visível entre essas peças pelo passthrough em tons de cinza do Quest 2. O perfil salvo pelo sistema pode incluir móveis configurados manualmente. O Quest 2 não oferece o escaneamento volumétrico automático usado pelo Quest 3. [Cena e captura de espaço](https://developers.meta.com/vr/design/mr-health-scene/).

O APK foi compilado e a assinatura foi verificada. A lógica da missão e os dois caminhos de alinhamento foram testados localmente. Instalação, dados da sala, passthrough, controles físicos e desempenho ainda precisam de confirmação no headset.

## Modelos e código

- [Arquivo editável do Blender](./art/PatrulhaOrbital.blend). Abre na câmera **Olhos do piloto**, com as texturas empacotadas. No Outliner, alterne entre as coleções **02 Cabine** e **01 Nave Interceptora** para ver o interior ou a nave por fora.
- [Script dos modelos](./tools/modelar_orbital.py). Exporta os GLBs do navegador em `public/models/`. Para atualizar os mesmos modelos no APK, copie-os para `native/PatrulhaOrbital/models/`.
- [Projeto nativo](./native/PatrulhaOrbital/project.godot). Usa Godot 4.6.3 e OpenXR Vendors 5.2.1. No editor, abra `flight.tscn` e selecione `World/Cabine` para inspecionar o interior. Pressione **F5** para jogar no Mac com o teclado e **C** para alternar a câmera.
- [Pesquisa técnica](./PESQUISA_QUEST_2.md). Contexto do Quest 2 e inventário das ferramentas.


## Segurança e publicação na Hostinger h6

A homologação pública fica em [orbita.victorpersike.dev.br](https://orbita.victorpersike.dev.br/). O Traefik no `flex1a` termina o HTTPS, e o pod está fixado no nó `h6` AMD64. Os [manifests do h6](deploy/h6/) fixam a imagem por digest no Zot e limitam o acesso de rede ao serviço.

Para empacotar a versão pública e testá-la localmente:

```sh
npm ci
tools/build-release-site.sh
docker build --platform linux/amd64 -t patrulha-orbital:local .
docker run --rm --platform linux/amd64 --read-only --cap-drop=ALL \
  --security-opt=no-new-privileges -p 127.0.0.1:4180:8080 patrulha-orbital:local
```

Em outro terminal, rode `node tools/check-site.mjs` para conferir as duas páginas, os cabeçalhos e o download. Use `tools/check-image.sh patrulha-orbital:local` para examinar a imagem com Trivy. [Relatório de segurança](.spec/sprints/sprint-01-vitrine-quest/seguranca.md).

A compilação de release exige o APK sem depuração e confere o certificado antes de empacotar o download. O APK de teste continua disponível no projeto para desenvolvimento. Para atualizações do APK de release, preserve o certificado e aumente o código da versão. O keystore local fica em `~/Library/Application Support/Patrulha Orbital/signing`, com a senha protegida por age e fora do projeto. [Instalação por ADB no Quest](https://developers.meta.com/vr/documentation/native/android/ts-adb/).

Para atualizar o h6, envie a imagem validada para o Zot, ajuste o digest em `deploy/h6/kustomization.yaml`, execute `kubectl apply --server-side --dry-run=server -k deploy/h6` e depois aplique. Confirme o rollout no namespace `orbita`, o digest no pod e as rotas na URL pública. [Modelo de deploy da infraestrutura](https://github.com/DevViking-Persike/infra-k8s/blob/main/docs/ESTEIRA-DEPLOY.md).

Para oferecer o botão **Instalar no headset**, envie a build de release a um canal da Meta e use o link oficial de convite na vitrine. O fluxo da Meta serve para playtests mesmo antes da publicação na loja. [Distribuir uma build por link](https://developers.meta.com/vr/essentials/metavr-share-builds/).
