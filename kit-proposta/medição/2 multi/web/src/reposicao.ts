import { api, ErroDaApi, type ItemDeReposicao } from "./api.js";
import { avisar, botao, cabecalho, campo, carregar, el, paginacao, tabela, travando, vazio, type Tela } from "./base.js";
import { escreverCsv } from "./csv.js";
import { formatarNumero } from "./numero.js";
import { avisoDeEstoque, comUnidade } from "./produtos.js";

/** "AAAA-MM-DD" para "DD/MM/AAAA" cortando a string, sem passar por Date, que mudaria o dia pelo fuso. */
const dataBr = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

/** Maior duração da lista: a barra é proporcional a ela, para 106 e 453 dias não ficarem iguais. */
/** Escala da barra: a maior duração com conta completa. Conta parcial (poucos dias de saída) não define a escala; passa dela, a barra fica cheia. */
export const maiorDuracao = (itens: ItemDeReposicao[], dias: number): number =>
  itens.reduce((maior, { cobertura, diasContados }) => diasContados < dias ? maior : Math.max(maior, cobertura ?? 0), dias);

export function dura({ cobertura, diasContados, saldo }: ItemDeReposicao, dias: number, escala = dias): HTMLElement {
  let texto: string;
  if (cobertura === null) texto = diasContados === 0 ? "Produto novo" : "Sem saída";
  else if (saldo === 0) texto = "Acabou";
  else if (cobertura === 0) texto = "Menos de 1 dia";
  else if (cobertura === 1) texto = "1 dia";
  else texto = `${formatarNumero(cobertura)} dias`;
  const conta = diasContados > 0 && diasContados < dias
    ? el("span", { class: "texto-2" }, ` (conta de ${formatarNumero(diasContados)} dias)`)
    : null;
  if (cobertura === null) return el("span", {}, texto, conta);
  // Até uma semana, vermelho; até um mês, âmbar (D16). O texto continua dizendo os dias: a cor nunca fala sozinha.
  const tom = cobertura <= 7 ? "duracao-ruim" : cobertura <= 30 ? "duracao-aviso" : undefined;
  return el("span", { class: "duracao" }, el("span", {}, texto, conta), el("progress", { class: tom, max: escala, value: Math.min(cobertura, escala), "aria-hidden": "true" }));
}

export const telaDeReposicao: Tela = ({ area, sinal }) => {
  let dias: 30 | 90 = 30;
  let pagina = 1;
  const lista = el("div");

  const recarregar = carregar(lista, sinal, async (s) => {
    const achados = await api.reposicao({ dias, pagina }, s);
    if (achados.itens.length > 0 || achados.total === 0) return achados;
    // A página deixou de existir: o total mudou desde a última busca.
    pagina = Math.ceil(achados.total / achados.porPagina);
    return api.reposicao({ dias, pagina }, s);
  }, (achados) => {
    if (achados.total === 0) return vazio("Nenhum produto cadastrado", "Quando houver produtos, a previsão de reposição aparece aqui.");
    return el("div", {},
      el("p", { class: "texto-2 periodo" }, `Saídas de ${dataBr(achados.de)} a ${dataBr(achados.ate)}, sem contar hoje nem o que foi estornado.`),
      tabela("Reposição", [
        { titulo: "SKU" }, { titulo: "Nome" }, { titulo: "Saldo", numero: true },
        { titulo: "Saídas no período", numero: true }, { titulo: "Dura", numero: true },
      ], achados.itens.map((item) => [
        item.sku,
        el("span", {}, el("a", { href: `#/produtos/${item.id}` }, item.nome), " ", avisoDeEstoque({ ...item, versao: 0 })),
        comUnidade(item.saldo, item.unidade),
        comUnidade(item.saidas, item.unidade),
        dura(item, achados.dias, maiorDuracao(achados.itens, achados.dias)),
      ])),
      paginacao(achados, (nova) => { pagina = nova; void recarregar(); }));
  });

  const exportarBotao = botao("Exportar", () => void exportar(), { primario: true, icone: "exportar" });

  async function exportar(): Promise<void> {
    await travando(exportarBotao, async () => {
      const periodo = dias;
      try {
        const { itens, ate } = await api.reposicaoInteira(periodo);
        const linhas: (string | number)[][] = [
          ["SKU", "Nome", "Unidade", "Saldo", "Mínimo", "Saídas", "Dias contados", "Dura (dias)"],
          ...itens.map((item) => [item.sku, item.nome, item.unidade, item.saldo, item.minimo, item.saidas, item.diasContados, item.cobertura ?? ""]),
        ];
        const endereco = URL.createObjectURL(new Blob([escreverCsv(linhas)], { type: "text/csv;charset=utf-8" }));
        const link = el("a", { href: endereco, download: `reposicao-${periodo}-dias-${ate}.csv` });
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(endereco), 0);
        avisar("Planilha exportada.");
      } catch (erro) {
        if (!(erro instanceof ErroDaApi)) console.error(erro);
        avisar(erro instanceof ErroDaApi ? erro.message : "Não deu para gerar a planilha. Tente de novo.", "erro");
      }
    });
  }

  area.append(
    cabecalho("Reposição", exportarBotao),
    el("div", { class: "filtros" },
      campo({ nome: "dias", rotulo: "Período", valor: dias, opcoes: [["30", "Últimos 30 dias"], ["90", "Últimos 90 dias"]], atributos: { oninput: ({ target }) => {
        dias = (target as HTMLSelectElement).value === "90" ? 90 : 30;
        pagina = 1;
        void recarregar();
      } } })),
    lista);
};
