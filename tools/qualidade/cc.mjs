// Complexidade ciclomática dos arquivos passados (ou de src/ inteiro), no formato
// eslint-json: com a regra `complexity` em 0, toda função sai com o seu número.
// Uso: node tools/qualidade/cc.mjs [arquivo.js …]
//      node tools/qualidade/cc.mjs --base HEAD arquivo.js …   (medição "antes", para a catraca)
//
// O ESLint aponta só o cabeçalho da função (linha = fim). Aqui cada mensagem
// ganha em `endLine` a última linha da função, para que uma mudança no corpo
// conte como "função tocada" na medição do diff.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const espree = require("espree");
const eslint = fileURLToPath(new URL("./node_modules/.bin/eslint", import.meta.url));
const FUNCOES = new Set(["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"]);

function antes(a, b) {
  return a.line < b.line || (a.line === b.line && a.column <= b.column);
}

// Lista as funções do arquivo com o início do cabeçalho, o início do corpo e a última linha.
function funcoes(codigo) {
  const achadas = [];
  const visitar = (no, pai) => {
    if (!no || typeof no.type !== "string") return;
    if (FUNCOES.has(no.type)) {
      const dono = pai && (pai.type === "MethodDefinition" || pai.type === "Property") && pai.value === no ? pai : no;
      achadas.push({ cabecalho: dono.loc.start, corpo: no.body.loc.start, fim: no.loc.end.line });
    }
    for (const chave of Object.keys(no)) {
      if (chave === "loc" || chave === "range") continue;
      const filho = no[chave];
      if (Array.isArray(filho)) filho.forEach(item => visitar(item, no));
      else if (filho && typeof filho === "object") visitar(filho, no);
    }
  };
  visitar(espree.parse(codigo, { ecmaVersion: "latest", sourceType: "module", loc: true }), null);
  return achadas;
}

function completarFim(resultado, lerCodigo = arquivo => readFileSync(arquivo.filePath, "utf8")) {
  for (const arquivo of resultado) {
    let lista;
    try {
      lista = funcoes(lerCodigo(arquivo));
    } catch {
      continue;
    }
    for (const mensagem of arquivo.messages) {
      if (mensagem.ruleId !== "complexity") continue;
      // ESLint conta colunas a partir de 1; o espree, a partir de 0.
      const ponto = { line: mensagem.line, column: mensagem.column - 1 };
      const dentro = lista.filter(funcao => antes(funcao.cabecalho, ponto) && antes(ponto, funcao.corpo));
      const funcao = dentro.at(-1); // a mais interna é a última visitada
      if (funcao) mensagem.endLine = funcao.fim;
    }
    delete arquivo.source; // o código-fonte só incha a saída
  }
  return resultado;
}

const REGRA = ["--no-config-lookup", "-f", "json", "--rule", JSON.stringify({ complexity: ["error", 0] })];

function rodar(args, entrada) {
  const execucao = spawnSync(eslint, [...REGRA, ...args], { encoding: "utf8", input: entrada, maxBuffer: 64 * 1024 * 1024 });
  process.stderr.write(execucao.stderr ?? "");
  // 1 = "achou mensagens", que aqui é o resultado esperado; acima disso é erro de execução.
  if (execucao.status > 1) {
    process.stdout.write(execucao.stdout ?? "");
    process.exit(execucao.status);
  }
  return JSON.parse(execucao.stdout);
}

const args = process.argv.slice(2);
const posicaoBase = args.indexOf("--base");
const base = posicaoBase >= 0 ? args.splice(posicaoBase, 2)[1] : null;
const pedidos = args.filter(arquivo => /\.m?js$/.test(arquivo));

let resultado = [];
if (base) {
  // Medição "antes": o conteúdo de cada arquivo na revisão pedida, com o mesmo caminho.
  for (const arquivo of pedidos) {
    const antigo = spawnSync("git", ["show", `${base}:./${arquivo}`], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    if (antigo.status !== 0) continue; // arquivo novo: não existia na base
    resultado.push(...completarFim(rodar(["--stdin", "--stdin-filename", arquivo], antigo.stdout), () => antigo.stdout));
  }
} else {
  const alvos = args.length > 0 ? pedidos.filter(arquivo => existsSync(arquivo)) : ["src"];
  if (alvos.length > 0) resultado = completarFim(rodar(alvos));
}
process.stdout.write(`${JSON.stringify(resultado)}\n`);
