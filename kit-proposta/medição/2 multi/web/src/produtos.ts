import { api, ErroDaApi, type Produto } from "./api.js";
import { abrirJanela, avisar, botao, botaoDeIcone, cabecalho, campo, carregar, el, etiqueta, formulario, icone, oferecerRecarga, paginacao, tabela, vazio, type Filho, type Tela } from "./base.js";
import { formatarNumero, lerNumero } from "./numero.js";

export const comUnidade = (quantidade: number, unidade: string) => `${formatarNumero(quantidade)} ${unidade}`;

/** A etiqueta, ou nada quando o saldo está acima do mínimo. A regra é a do servidor: mínimo 0 desliga o aviso. */
export const avisoDeEstoque = ({ minimo, saldo }: Produto) => (minimo > 0 && saldo <= minimo ? etiqueta("Estoque baixo", "aviso") : null);

export const medidor = (produto: Pick<Produto, "saldo" | "minimo" | "unidade">): Filho => {
  const { saldo, minimo, unidade } = produto;
  if (minimo === 0) return el("span", { class: "medidor" }, comUnidade(saldo, unidade));
  const max = 2 * minimo;
  const value = Math.min(saldo, max);
  return el("span", { class: "medidor" }, comUnidade(saldo, unidade), el("progress", { max, value, "aria-hidden": "true", class: saldo <= minimo ? "medidor-aviso" : undefined }));
};

/** O que a pessoa digitou no cadastro, ainda como texto. */
interface Digitado { nome: string; unidade: string; minimo: string }
const comoTexto = ({ nome, unidade, minimo }: Produto): Digitado => ({ nome, unidade, minimo: formatarNumero(minimo) });

/** Com `salvo`, cada campo que difere dele mostra o valor que está no servidor. */
function camposDoCadastro(valores: Digitado, salvo: Digitado = valores): HTMLElement[] {
  const ajuda = (nome: keyof Digitado) => (valores[nome] === salvo[nome] ? {} : { ajuda: `Salvo agora: ${salvo[nome]}` });
  return [
    campo({ nome: "nome", rotulo: "Nome", valor: valores.nome, ...ajuda("nome"), atributos: { required: true, maxlength: 120, autocomplete: "off" } }),
    campo({ nome: "unidade", rotulo: "Unidade", valor: valores.unidade, ajuda: "Como se conta: un, cx, kg.", ...ajuda("unidade"), atributos: { required: true, maxlength: 10, autocomplete: "off" } }),
    campo({ nome: "minimo", rotulo: "Estoque mínimo", limites: [0, 1_000_000], valor: valores.minimo, ajuda: "Avisa quando o saldo chega a este número. Com 0, não avisa.", ...ajuda("minimo"), atributos: { required: true, autocomplete: "off" } }),
  ];
}

type Ordem = "nome" | "sku" | "saldo";
const ORDENS: [string, string][] = [
  ["nome-asc", "Nome, de A a Z"], ["nome-desc", "Nome, de Z a A"],
  ["sku-asc", "Código, crescente"], ["sku-desc", "Código, decrescente"],
  ["saldo-asc", "Estoque, menor primeiro"], ["saldo-desc", "Estoque, maior primeiro"],
];

export const telaDeProdutos: Tela = ({ area, usuario, sinal }) => {
  const admin = usuario.papel === "admin";
  let busca = "";
  let situacao: "todos" | "baixo" = "todos";
  let ordem: Ordem = "nome";
  let sentido: "asc" | "desc" = "asc";
  let pagina = 1;
  let espera: ReturnType<typeof setTimeout> | undefined;

  const lista = el("div");
  const recarregar = carregar(lista, sinal, async (s) => {
    const achados = await api.produtos({ busca, situacao, ordem, sentido, pagina }, s);
    if (achados.itens.length > 0 || achados.total === 0) return achados;
    // A página deixou de existir: arquivaram o último item dela.
    pagina = Math.ceil(achados.total / achados.porPagina);
    return api.produtos({ busca, situacao, ordem, sentido, pagina }, s);
  }, (achados) => {
    if (achados.total === 0) {
      if (busca !== "" || situacao !== "todos") return vazio(busca === "" ? "Nenhum produto nesta situação" : `Nenhum resultado para "${busca}"`, busca === "" ? "Mude o filtro para ver outros produtos." : "Mude a busca ou o filtro para ver outros produtos.", botao("Limpar filtros", limparFiltros));
      return vazio("Nenhum produto cadastrado", admin ? "Os produtos cadastrados aparecem aqui." : "Quando um admin cadastrar produtos, eles aparecem aqui.", admin ? botao("Cadastrar o primeiro", novo, { primario: true }) : null);
    }
    const colunas = [{ titulo: "SKU", ordenar: ordenacao("sku") }, { titulo: "Nome", ordenar: ordenacao("nome") }, { titulo: "Saldo", numero: true, ordenar: ordenacao("saldo") }, { titulo: "Mínimo", numero: true }];
    return el("div", {},
      tabela("Produtos", admin ? [...colunas, { titulo: "Ações", numero: true }] : colunas, achados.itens.map((produto) => [
        produto.sku,
        el("span", {}, el("a", { href: `#/produtos/${produto.id}` }, produto.nome), " ", avisoDeEstoque(produto)),
        medidor(produto),
        comUnidade(produto.minimo, produto.unidade),
        ...(admin ? [el("div", { class: "acoes" },
          botaoDeIcone("editar", `Editar ${produto.nome}`, () => editar(produto), `editar-${produto.id}`),
          botaoDeIcone("arquivar", `Arquivar ${produto.nome}`, () => arquivar(produto), `arquivar-${produto.id}`))] : []),
      ])),
      paginacao(achados, (nova) => { pagina = nova; void recarregar(); }));
  });

  /** Clicar na coluna já escolhida inverte o sentido; outra coluna começa do menor. */
  function ordenacao(coluna: Ordem) {
    return { id: `ordenar-${coluna}`, sentido: ordem === coluna ? sentido : null, aoClicar: () => {
      ordenarPor(coluna, ordem === coluna && sentido === "asc" ? "desc" : "asc");
    } };
  }

  function ordenarPor(coluna: Ordem, novoSentido: "asc" | "desc"): void {
    ordem = coluna;
    sentido = novoSentido;
    const escolha = area.querySelector<HTMLSelectElement>('select[name="ordem"]');
    if (escolha !== null) escolha.value = `${ordem}-${sentido}`;
    filtrar();
  }

  function filtrar(): void {
    clearTimeout(espera);
    pagina = 1;
    void recarregar();
  }

  function limparFiltros(): void {
    busca = "";
    situacao = "todos";
    const [digitado, escolhido] = area.querySelectorAll<HTMLInputElement | HTMLSelectElement>(".filtros .controle");
    if (digitado !== undefined) digitado.value = "";
    if (escolhido !== undefined) escolhido.value = "todos";
    // O botão some com a lista vazia: o foco vai antes para a busca.
    digitado?.focus();
    filtrar();
  }

  const novo = () => abrirJanela("Novo produto", (fechar) => formulario({
    conteudo: [
      campo({ nome: "sku", rotulo: "SKU", ajuda: "O código do produto. Não muda depois.", atributos: { required: true, maxlength: 30, autocomplete: "off" } }),
      ...camposDoCadastro({ nome: "", unidade: "", minimo: "0" }),
    ],
    acao: "Cadastrar produto",
    aoCancelar: fechar,
    aoEnviar: async ({ sku = "", nome = "", unidade = "", minimo = "" }) => {
      await api.criarProduto({ sku, nome, unidade, minimo: lerNumero(minimo) });
      fechar();
      avisar("Produto criado.");
      await recarregar();
    },
  }), "media");

  function editar(lido: Produto, digitado = comoTexto(lido)): void {
    abrirJanela(`Editar ${lido.sku}`, (fechar) => {
      const form = formulario({
        conteudo: camposDoCadastro(digitado, comoTexto(lido)),
        acao: "Salvar alterações",
        aoCancelar: fechar,
        aoEnviar: async ({ nome = "", unidade = "", minimo = "" }) => {
          try {
            await api.editarProduto(lido.id, { nome, unidade, minimo: lerNumero(minimo), versao: lido.versao });
          } catch (erro) {
            // Janela já fechada: não abre outra por cima do que a pessoa foi fazer.
            if (!(erro instanceof ErroDaApi) || erro.codigo !== "versao-antiga" || !form.isConnected) throw erro;
            // O botão Salvar está travado: sem isto, ao desistir o foco não teria para onde voltar.
            form.querySelector<HTMLElement>(".controle")?.focus();
            // "1000" sobre "1.000" não é mudança: sem isto, passaria por cima do mínimo que a outra pessoa gravou.
            compararComSalvo(erro.message, lido, { nome, unidade, minimo: formatarNumero(lerNumero(minimo)) }, fechar);
            return;
          }
          fechar();
          avisar("Produto salvo.");
          await recarregar();
        },
      });
      return form;
    }, "media");
  }

  /** O que a pessoa mudou fica; o que ela não tocou recebe o valor novo. Salvar de novo continua sendo decisão dela. */
  function compararComSalvo(mensagem: string, lido: Produto, digitado: Digitado, fecharEdicao: () => void): void {
    oferecerRecarga("Produto alterado", mensagem, async () => (await api.produto(lido.id)).produto, (atual) => {
      const antes = comoTexto(lido);
      const agora = comoTexto(atual);
      const juntar = (nome: keyof Digitado) => (digitado[nome] === antes[nome] ? agora[nome] : digitado[nome]);
      fecharEdicao();
      void recarregar();
      editar(atual, { nome: juntar("nome"), unidade: juntar("unidade"), minimo: juntar("minimo") });
    });
  }

  const arquivar = (produto: Produto) => abrirJanela("Arquivar produto", (fechar) => formulario({
    conteudo: [el("p", {}, `Arquivar ${produto.nome} (${produto.sku})? Ele sai das listas, o SKU continua ocupado e não dá para desfazer. Só produto com saldo 0 pode ser arquivado.`)],
    acao: "Arquivar",
    aoCancelar: fechar,
    aoEnviar: async () => {
      await api.arquivarProduto(produto.id);
      fechar();
      avisar("Produto arquivado.");
      await recarregar();
    },
  }));

  const campoDeBusca = campo({ nome: "busca", rotulo: "Buscar", tipo: "search", atributos: { maxlength: 120, autocomplete: "off", placeholder: "SKU ou nome", oninput: ({ target }) => {
    clearTimeout(espera);
    // `busca` só muda na hora de buscar: até lá, trocar de página ainda é da lista que está na tela.
    espera = setTimeout(() => { busca = (target as HTMLInputElement).value.trim(); filtrar(); }, 250);
  } } });
  campoDeBusca.classList.add("campo-busca");
  campoDeBusca.append(icone("lupa"));

  area.append(
    cabecalho("Produtos", admin ? botao("Novo produto", novo, { primario: true, icone: "mais" }) : null),
    el("div", { class: "filtros", role: "search" },
      campoDeBusca,
      campo({ nome: "situacao", rotulo: "Situação", opcoes: [["todos", "Todos"], ["baixo", "Estoque baixo"]], atributos: { oninput: ({ target }) => {
        situacao = (target as HTMLSelectElement).value === "baixo" ? "baixo" : "todos";
        filtrar();
      } } }),
      // No celular a linha de títulos some: a ordem também se escolhe aqui.
      campo({ nome: "ordem", rotulo: "Ordenar por", valor: "nome-asc", opcoes: ORDENS, atributos: { oninput: ({ target }) => {
        const [coluna, novo] = (target as HTMLSelectElement).value.split("-") as [Ordem, "asc" | "desc"];
        ordenarPor(coluna, novo);
      } } })),
    lista);
};
