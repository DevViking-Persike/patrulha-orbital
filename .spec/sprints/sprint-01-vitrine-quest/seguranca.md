# Segurança da vitrine Órbita

Verificação local em 12 de dezembro de 2026. Escopo: vitrine, jogo WebXR, imagem de distribuição e APK de teste. A matriz usa a disciplina 40 do [esteira-skills](https://github.com/DevViking-Persike/esteira-skills/tree/75774347c030c08914ce5c38361e376f17c36825/skills/seguranca).

| Controle | Resultado |
| --- | --- |
| T1 e T8, credenciais e pacote publicado | O teste valida a lista de arquivos em `dist/`, sem mapas de código-fonte, e procura padrões comuns de credenciais nos arquivos públicos. No Chromium, as rotas HTML vieram sem cookies e o fluxo testado fez requisições à própria origem. |
| T2, T3 e T9, autenticação, autorização e sessão | Não se aplicam à aplicação estática. Todas as rotas do site são públicas por desenho e não existe conta, papel, API ou estado de sessão. |
| T4, T6 e T7, banco de dados, alterações e requisições do backend | Não se aplicam. O servidor só atende GET e HEAD para os arquivos estáticos previstos. |
| T5, CSP e DOM | CSP sem `unsafe-inline` e `unsafe-eval`, enquadramento bloqueado. WebXR só está habilitado em `/jogar/`. Site, carregamento do cockpit e missão foram verificados sob a política ativa. |
| T10, enumeração e limite de tráfego | Enumeração de contas não se aplica. A limitação de tráfego na borda será verificada no ambiente de publicação. |
| Dependências e imagem | `npm audit` retornou zero alertas. Trivy 0.77.0 examinou as imagens finais ARM64 e AMD64 e retornou zero achados altos ou críticos para o binário Go. A imagem inicial com Nginx teve 28 alertas altos e cinco críticos e foi substituída. |
| Identidade e entrega do APK | A assinatura v2, o ID do pacote, a arquitetura ARM64 e o SHA-256 baixado conferiram. O APK 0.5 tem `application-debuggable`. A checagem em modo público retornou falha. |
| Navegador e XR | Chromium em desktop e viewport móvel, jogo e troca de câmera. Emulação do Quest 2 com VR, realidade mista, tiro e troca de câmera. |

O conjunto local passou com o APK marcado como teste. O gate 40 segue sem aprovação formal para publicação. Faltam validação sobre HTTPS na borda de homologação, confirmação da instalação e do WebXR no Quest físico e um APK de release sem depuração, assinado pelo certificado de distribuição. A rotina defensiva acima não inclui exploração ativa.

O [workflow](../../../.github/workflows/seguranca.yml) recompila, roda as verificações defensivas da imagem e valida o APK de teste. A pasta do jogo ainda não está vinculada a um repositório Git, então o workflow foi reproduzido localmente e não teve execução no GitHub Actions.

## Homologação pública no h6

A vitrine foi publicada em [orbita.victorpersike.dev.br](https://orbita.victorpersike.dev.br/). O rollout e o digest do pod foram conferidos no h6. A imagem AMD64 entregue ao Zot passou no Trivy sem alertas altos ou críticos detectados.

A URL pública redireciona HTTP para HTTPS, usa certificado válido do Let's Encrypt e envia HSTS. A checagem HTTP conferiu as duas rotas, os cabeçalhos, o download parcial e integral e o SHA-256 do arquivo entregue. No navegador, a missão iniciou e a câmera mudou para a cabine.

O download agora é um APK de release assinado, sem depuração, verificado pelo certificado do projeto. A instalação e o WebXR no Quest físico continuam pendentes. O workflow do GitHub Actions permanece preparado localmente. Os manifests aplicados estão em `deploy/h6/`.
