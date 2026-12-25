import { abrir, alterar, type Dados, type Gasto } from "./arquivo.ts";
import { gravarNovo, paraCsv } from "./csv.ts";
import { lerData, lerMes } from "./datas.ts";
import { formatarValor, lerValor } from "./dinheiro.ts";
import { ErroDeUso } from "./erros.ts";
import { adicionar, apagar, corrigir, descrever, doMes, lerCategoria, lerNumero, limpar, tabela } from "./gastos.ts";
import { avisoDeLimite, listarLimites, mudarLimite, resumo } from "./resumo.ts";

const AJUDA = `Gastos: controle de gastos pessoais

  adicionar <valor> <categoria> ["descrição"] [--data AAAA-MM-DD]
  corrigir <número> [--valor ...] [--categoria ...] [--descricao ...] [--data ...]
  apagar <número>
  listar [--mes AAAA-MM]
  resumo [--mes AAAA-MM]                 por categoria; sem mês, o atual
  limite [<categoria> <valor|nenhum>]    limite por mês; sem nada, mostra todos
  exportar <arquivo.csv> [--mes AAAA-MM] para abrir na planilha

Valores com vírgula: 12,50. Os dados ficam em gastos.json, ou no caminho de GASTOS_ARQUIVO.`;

const caminho = process.env["GASTOS_ARQUIVO"] || "gastos.json";

function executar(comando: string | undefined, resto: string[]): string {
  switch (comando) {
    case undefined:
    case "ajuda":
    case "--help":
      return AJUDA;
    case "adicionar": {
      const { textos, opcoes } = separar(resto, ["data"], 3);
      const novo = {
        centavos: lerValor(textos[0] ?? ""),
        categoria: lerCategoria(textos[1]),
        descricao: limpar(textos[2] ?? ""),
        data: lerData(opcoes["data"]),
      };
      return alterar(caminho, (dados) => {
        return comAviso(dados, "Lançado", adicionar(dados, novo));
      });
    }
    case "corrigir": {
      const { textos, opcoes } = separar(resto, ["valor", "categoria", "descricao", "data"], 1);
      const id = lerNumero(textos[0]);
      const mudancas: Partial<Omit<Gasto, "id">> = {};
      if (opcoes["valor"] !== undefined) mudancas.centavos = lerValor(opcoes["valor"]);
      if (opcoes["categoria"] !== undefined) mudancas.categoria = lerCategoria(opcoes["categoria"]);
      if (opcoes["descricao"] !== undefined) mudancas.descricao = limpar(opcoes["descricao"]);
      if (opcoes["data"] !== undefined) mudancas.data = lerData(opcoes["data"]);
      if (Object.keys(mudancas).length === 0) throw new ErroDeUso("Diga o que corrigir: --valor, --categoria, --descricao ou --data.");
      return alterar(caminho, (dados) => comAviso(dados, "Corrigido", corrigir(dados, id, mudancas)));
    }
    case "apagar": {
      const id = lerNumero(separar(resto, [], 1).textos[0]);
      return `Apagado ${descrever(alterar(caminho, (dados) => apagar(dados, id)))}`;
    }
    case "exportar": {
      const { textos, opcoes } = separar(resto, ["mes"], 1);
      if (!textos[0]) throw new ErroDeUso("Informe o nome do arquivo. Exemplo: exportar dezembro.csv");
      const gastos = doMes(abrir(caminho), opcoes["mes"] === undefined ? undefined : lerMes(opcoes["mes"]));
      if (gastos.length === 0) throw new ErroDeUso("Nenhum gasto para exportar.");
      gravarNovo(textos[0], paraCsv(gastos));
      return `Exportado: ${gastos.length} gasto${gastos.length === 1 ? "" : "s"} em ${textos[0]}.`;
    }
    case "listar": {
      const { opcoes } = separar(resto, ["mes"], 0);
      return tabela(doMes(abrir(caminho), opcoes["mes"] === undefined ? undefined : lerMes(opcoes["mes"])));
    }
    case "resumo": {
      const { opcoes } = separar(resto, ["mes"], 0);
      return resumo(abrir(caminho), opcoes["mes"] === undefined ? lerData().slice(0, 7) : lerMes(opcoes["mes"]));
    }
    case "limite": {
      const { textos } = separar(resto, [], 2);
      if (textos.length === 0) return listarLimites(abrir(caminho));
      const categoria = lerCategoria(textos[0]);
      const centavos = textos[1] === "nenhum" ? undefined : lerValor(textos[1] ?? "");
      alterar(caminho, (dados) => mudarLimite(dados, categoria, centavos));
      return centavos === undefined ? `Limite de ${categoria} retirado.` : `Limite de ${categoria}: ${formatarValor(centavos)} por mês.`;
    }
    default:
      throw new ErroDeUso(`Comando "${comando}" não existe. Rode sem nada para ver a ajuda.`);
  }
}

function comAviso(dados: Dados, acao: string, gasto: Gasto): string {
  const aviso = avisoDeLimite(dados, gasto.categoria, gasto.data.slice(0, 7));
  return `${acao} ${descrever(gasto)}${aviso && `\n${aviso}`}`;
}

/** Separa textos e opções (--nome valor ou --nome=valor). Texto com espaço nunca é opção: "-5 de desconto" é descrição. */
function separar(args: string[], nomes: string[], maximo: number) {
  const textos: string[] = [];
  const opcoes: Record<string, string> = {};
  for (let i = 0; i < args.length; i++) {
    const arg = args[i] ?? "";
    if (/^-[\d.,]+$/.test(arg)) throw new ErroDeUso(`O valor "${arg}" é negativo: informe só valores maiores que zero.`);
    const opcao = /^--?([^\s=]+)(?:=(.*))?$/s.exec(arg);
    if (!opcao) {
      textos.push(arg);
      continue;
    }
    const nome = opcao[1] ?? "";
    if (!arg.startsWith("--") || !nomes.includes(nome)) throw new ErroDeUso(`Opção "${arg}" não existe neste comando.`);
    if (nome in opcoes) throw new ErroDeUso(`Opção "--${nome}" repetida.`);
    const valor = opcao[2] ?? args[++i];
    if (valor === undefined) throw new ErroDeUso(`Falta o valor da opção "--${nome}".`);
    opcoes[nome] = valor;
  }
  if (textos.length > maximo) throw new ErroDeUso(`Sobrou "${textos[maximo]}". Texto com espaço vai entre aspas.`);
  return { textos, opcoes };
}

try {
  console.log(executar(process.argv[2], process.argv.slice(3)));
} catch (erro) {
  if (!(erro instanceof ErroDeUso)) throw erro;
  console.error(erro.message);
  process.exitCode = 1;
}
