# Dois voos e as métricas do Neurônio

Na revisão de dezembro de 2026, seis dos sete critérios tinham testes registrados. Todos os seis resultados conferiram com os relatos de entrega. **Falta o teste no Quest 2 físico.** O Neurônio usou regras locais para conferir evidências. As notas dos jogos vieram de uma avaliação por critérios.

## Rodada original no navegador · NAV-01

| Medida | Voo A · Codex | Voo B · Claude Code |
|---|---:|---:|
| Nota em dez critérios | 18/20 | 20/20 |
| Tempo de geração | 3 min 52 s | 36 min 55 s |
| Tokens de saída informados por cada ferramenta | 10.773 | 176.786 |
| Tokens nos fontes do jogo com a mesma codificação | 8.319 | 65.264 |
| Missão com zigue-zague e disparo | 45 s, 100% do casco | 45 s, 27% do casco |

Cada participante recebeu os mesmos 11 pedidos e a mesma biblioteca. A revisão conferiu a base de partida, repetiu quatro perfis duas vezes por jogo e verificou as cópias das entregas. Foram 16 simulações. Cada perfil fixa comandos e condições iniciais. Os resultados desses perfis não estimam a taxa de vitória de jogadores reais.

A avaliação foi feita com autoria conhecida. O Voo A perdeu um ponto pelo sonar sem previsão de choque e outro pela sobreposição dos instrumentos. A versão publicada já tem ajustes posteriores de interface e AR. As notas descrevem a primeira rodada web.

Houve uma geração por participante. O Codex iniciou uma sessão nova e o Claude Code usou uma sessão com histórico. Os contadores de saída são próprios de cada ferramenta. A contagem dos fontes usa a codificação o200k_base, sem bibliotecas, testes ou README. Os dados não permitem atribuir diferenças de custo ou qualidade ao Neurônio.

## Perfil Quest 2 · NAV-02

| Critério | Evidência |
|---|---|
| TAXA | Seis testes de seleção de perfil, frequência, pausas, FPS e P95 passaram |
| SIM | Os quatro cenários de navegador passaram com visor simulado, em AR e VR nos dois voos |
| SITE | Passaram as verificações das rotas, capas, permissões e integridade do APK da campanha |
| VISOR | Aguardando [teste físico de controles, conforto e desempenho](README.md#teste-no-aparelho) |

Os 251 testes do [código integrado](https://github.com/DevViking-Persike/patrulha-orbital/commit/7cbcc7ebf264262154673c83a06fc4ef63250a89) incluem os seis de TAXA. Consulte a [execução do GitHub Actions](https://github.com/DevViking-Persike/patrulha-orbital/actions/runs/50031746701).

## Tokens nas duas consultas de revisão

| Consulta ao Neurônio | Retorno completo | Resumo | Tokens a menos | Redução |
|---|---:|---:|---:|---:|
| [NAV-01](metricas-neuronio.json) | 1.940 | 144 | 1.796 | 92,58% |
| [NAV-02](metricas-quest2.json) | 1.572 | 196 | 1.376 | 87,53% |
| **Total** | **3.512** | **340** | **3.172** | **90,32%** |

A medição conta apenas o texto das respostas do servidor MCP local, com tiktoken 0.12.0 e o200k_base. Os resumos preservaram os motivos por critério e o número de itens para revisão. A redução de 90,32% se aplica a essas duas consultas. Medir o efeito sobre o desenvolvimento completo exigiria repetir tarefas equivalentes com e sem o monitor.
