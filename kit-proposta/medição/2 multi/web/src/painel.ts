import { api, type ItemDeReposicao, type Painel } from "./api.js";
import { botao, cabecalho, carregar, el, icone, linkBotao, selo, svg, tabela, vazio, type Filho, type Tela } from "./base.js";
import { formatarNumero } from "./numero.js";
import { comUnidade } from "./produtos.js";
import { dura, maiorDuracao } from "./reposicao.js";

/** "AAAA-MM-DD" para "DD/MM/AAAA" cortando a string, sem passar por Date, que mudaria o dia pelo fuso. */
const dataBr = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
const diaMes = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** Quanto mudou contra os 30 dias anteriores, com a palavra dizendo o que a cor e o ícone mostram. */
function variacao(atual: number, antes: number): HTMLElement {
  if (antes === 0) return el("dd", { class: "variacao" }, "Sem movimento nos 30 dias anteriores");
  const porcentagem = Math.round(Math.abs(atual - antes) / antes * 100);
  if (porcentagem === 0) return el("dd", { class: "variacao variacao-igual" }, icone("igual"), "Igual aos 30 dias anteriores");
  if (atual > antes) return el("dd", { class: "variacao variacao-alta" }, icone("subiu"), `${formatarNumero(porcentagem)}% a mais que nos 30 dias anteriores`);
  return el("dd", { class: "variacao variacao-queda" }, icone("caiu"), `${formatarNumero(porcentagem)}% a menos que nos 30 dias anteriores`);
}

const indicador = (rotulo: string, valor: number, seloDoIndicador: HTMLElement, extra: Filho = null) => el("div", { class: "indicador" },
  el("dt", {}, rotulo),
  el("dd", { class: "valor" }, formatarNumero(valor)),
  el("dd", {}, seloDoIndicador),
  extra);

function tabelaDeSaidas(porDia: Painel["porDia"]): HTMLElement {
  return tabela("Saídas por dia", [{ titulo: "Dia" }, { titulo: "Saídas", numero: true }],
    porDia.map(({ dia, saidas }) => [el("time", { datetime: dia }, dataBr(dia)), formatarNumero(saidas)]));
}

const contarSaidas = (quantidade: number) => `${formatarNumero(quantidade)} ${quantidade === 1 ? "saída" : "saídas"}`;

function graficoDeSaidas(porDia: Painel["porDia"]): HTMLElement {
  const total = porDia.reduce((soma, dia) => soma + dia.saidas, 0);
  if (total === 0) return vazio("Nenhuma saída no período", "As saídas registradas aparecem aqui a partir do dia seguinte.");
  const maior = porDia.reduce((a, b) => (b.saidas > a.saidas ? b : a));
  const desenho = svg("svg", {
    class: "grafico",
    viewBox: "0 0 300 100",
    preserveAspectRatio: "none",
    role: "img",
    "aria-label": `Saídas por dia: ${contarSaidas(total)} no total; maior dia ${diaMes(maior.dia)}, ${contarSaidas(maior.saidas)}.`,
  }, ...[25, 50, 75].map((y) => svg("line", { class: "grade", x1: 0, x2: 300, y1: y, y2: y })), ...porDia.map((dia, indice) => {
    const altura = dia.saidas === 0 ? 0 : (dia.saidas / maior.saidas) * 100;
    return svg("g", { transform: `translate(${indice * 10} 0)` },
      svg("rect", { class: "alvo-do-dia", width: 10, height: 100 }),
      altura === 0 ? null : svg("rect", { class: "barra-do-dia", x: 1, y: 100 - altura, width: 8, height: altura }),
      svg("title", {}, `${diaMes(dia.dia)}: ${contarSaidas(dia.saidas)}`));
  }));
  const primeiro = porDia.at(0);
  const ultimo = porDia.at(-1);
  return el("div", {},
    desenho,
    el("div", { class: "eixo" },
      el("span", {}, diaMes(primeiro?.dia ?? "")),
      el("span", {}, `Maior dia: ${diaMes(maior.dia)}, ${formatarNumero(maior.saidas)}`),
      el("span", {}, diaMes(ultimo?.dia ?? ""))));
}

function cartaoDeSaidas(porDia: Painel["porDia"]): HTMLElement {
  const corpo = el("div");
  let emTabela = false;
  const alternar = botao("Ver como tabela", () => {
    emTabela = !emTabela;
    alternar.textContent = emTabela ? "Ver como gráfico" : "Ver como tabela";
    corpo.replaceChildren(emTabela ? tabelaDeSaidas(porDia) : graficoDeSaidas(porDia));
  });
  corpo.append(graficoDeSaidas(porDia));
  return el("section", { class: "cartao" },
    el("div", { class: "cartao-topo" }, el("div", {}, el("h2", {}, "Saídas por dia"), el("p", { class: "cartao-frase" }, "Quantas saídas houve em cada um dos 30 dias.")), alternar),
    corpo);
}

function cartaoDeReposicao(itens: ItemDeReposicao[], dias: number): HTMLElement {
  const primeiros = itens.filter((item) => item.cobertura !== null).slice(0, 5);
  return el("section", { class: "cartao" },
    el("div", { class: "cartao-topo" },
      el("h2", {}, "O que acaba primeiro"),
      el("a", { href: "#/reposicao" }, "Ver tudo")),
    primeiros.length === 0
      ? el("p", { class: "texto-2" }, "Ainda não há saídas para prever.")
      : tabela("O que acaba primeiro", [
        { titulo: "Nome" }, { titulo: "Saldo", numero: true }, { titulo: "Dura", numero: true },
      ], primeiros.map((item) => [
        el("a", { href: `#/produtos/${item.id}` }, item.nome),
        comUnidade(item.saldo, item.unidade),
        dura(item, dias, maiorDuracao(primeiros, dias)),
      ])));
}

export const telaDoPainel: Tela = ({ area, usuario, sinal }) => {
  const admin = usuario.papel === "admin";
  const corpo = el("div");
  carregar(corpo, sinal, (s) => Promise.all([api.painel(s), api.reposicao({ dias: 30, pagina: 1 }, s)]), ([painel, achados]) => {
    if (painel.produtos === 0) {
      return vazio("Nenhum produto cadastrado", admin
        ? "Você pode cadastrar em Produtos ou importar uma planilha."
        : "Os números aparecem quando houver produtos cadastrados.",
        admin ? el("div", { class: "acoes" },
          linkBotao("Importar uma planilha", "#/importar"),
          linkBotao("Ir para Produtos", "#/produtos", { primario: true })) : null);
    }
    return el("div", {},
      el("p", { class: "texto-2 periodo" }, `Movimentos de ${dataBr(painel.de)} a ${dataBr(painel.ate)}, sem contar hoje nem o que foi estornado.`),
      el("dl", { class: "indicadores" },
        indicador("Produtos", painel.produtos, selo("produtos", "acento")),
        indicador("Estoque baixo", painel.baixos, selo("alerta", "aviso"),
          painel.baixos > 0 ? el("dd", {}, el("a", { href: "#/produtos" }, "Ver quais")) : null),
        indicador("Entradas", painel.entradas, selo("importar", "bom"), variacao(painel.entradas, painel.entradasAntes)),
        indicador("Saídas", painel.saidas, selo("exportar", "info"), variacao(painel.saidas, painel.saidasAntes))),
      cartaoDeSaidas(painel.porDia),
      cartaoDeReposicao(achados.itens, achados.dias));
  });
  area.append(cabecalho("Início"), corpo);
};
