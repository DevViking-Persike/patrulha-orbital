// Teste de mutação (StrykerJS, runner de comando com `node --test`).
// Relatório: reports/mutation/mutation.json (mutation-testing-report-schema).
//   node tools/qualidade/mut.mjs          projeto inteiro (arquivos de `mutate`)
//   node tools/qualidade/mut.mjs --diff   só os arquivos de lógica alterados desde o último commit
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { matchesGlob } from "node:path";
import { fileURLToPath } from "node:url";

const aqui = new URL(".", import.meta.url);
const stryker = fileURLToPath(new URL("./node_modules/.bin/stryker", aqui));
const configuracao = fileURLToPath(new URL("./stryker.config.json", aqui));
const { mutate, jsonReporter } = JSON.parse(readFileSync(configuracao, "utf8"));
const args = ["run", configuracao];

function git(...parametros) {
  const saida = spawnSync("git", parametros, { encoding: "utf8" });
  if (saida.status !== 0) throw new Error(saida.stderr);
  return saida.stdout.split("\n").filter(Boolean);
}

if (process.argv.includes("--diff")) {
  const alterados = new Set([
    ...git("diff", "--name-only", "--diff-filter=d", "HEAD"),
    ...git("ls-files", "--others", "--exclude-standard"),
  ]);
  const alvos = [...alterados].filter(arquivo => mutate.some(padrao => matchesGlob(arquivo, padrao)));
  if (alvos.length === 0) {
    // Nenhum arquivo de lógica no diff: grava um relatório vazio desta rodada,
    // para a nota não ser calculada em cima de um relatório antigo.
    const destino = jsonReporter.fileName;
    mkdirSync(new URL(".", new URL(destino, `file://${process.cwd()}/`)), { recursive: true });
    writeFileSync(destino, JSON.stringify({ schemaVersion: "1", thresholds: { high: 80, low: 80 }, files: {} }));
    console.log("mutação: nenhum arquivo de lógica no diff; relatório vazio gravado.");
    process.exit(0);
  }
  args.push("--mutate", alvos.join(","));
}
const execucao = spawnSync(stryker, args, { stdio: "inherit" });
process.exit(execucao.status ?? 1);
