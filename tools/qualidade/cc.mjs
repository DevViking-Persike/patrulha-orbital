// Complexidade ciclomática dos arquivos passados (ou de src/ inteiro), no formato
// eslint-json: com a regra `complexity` em 0, toda função sai com o seu número.
// Uso: node tools/qualidade/cc.mjs [arquivo.js …]
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const eslint = fileURLToPath(new URL("./node_modules/.bin/eslint", import.meta.url));
const pedidos = process.argv.slice(2).filter(arquivo => /\.m?js$/.test(arquivo) && existsSync(arquivo));
const alvos = process.argv.length > 2 ? pedidos : ["src"];
if (alvos.length === 0) {
  process.stdout.write("[]\n");
  process.exit(0);
}
const execucao = spawnSync(eslint, [
  "--no-config-lookup", "-f", "json",
  "--rule", JSON.stringify({ complexity: ["error", 0] }),
  ...alvos,
], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
process.stdout.write(execucao.stdout ?? "");
process.stderr.write(execucao.stderr ?? "");
// 1 = "achou mensagens", que aqui é o resultado esperado; acima disso é erro de execução.
process.exit(execucao.status > 1 ? execucao.status : 0);
