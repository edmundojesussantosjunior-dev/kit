import { api, ErroDaApi, type Movimento, type Pagina, type Produto } from "./api.js";
import { abrirJanela, avisar, botao, botaoDeIcone, cabecalho, campo, carregar, el, etiqueta, formulario, icone, linkBotao, paginaDeErro, paginacao, pessoa, tabela, vazio, type Filho, type Tela } from "./base.js";
import { lerNumero } from "./numero.js";
import { avisoDeEstoque, comUnidade, medidor } from "./produtos.js";

const TIPOS = { entrada: "Entrada", saida: "Saída" };

/** No fuso e no relógio do aparelho da pessoa. */
const quando = (iso: string) => el("time", { datetime: iso }, new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }));

/**
 * Janela de movimento. Se o envio fica sem resposta, o servidor pode ter gravado: fechar a janela (Cancelar, botão
 * Fechar ou Esc) recarrega a tela uma vez, e se ela já fechou durante o envio a recarga acontece quando o erro volta.
 * O erro volta para o formulário.
 */
function janelaDeMovimento(titulo: string, conteudo: Filho[], acao: string, enviar: (dados: Record<string, string>) => Promise<string>, recarregar: () => Promise<void>): void {
  let semResposta = false;
  let form: HTMLFormElement | undefined;
  abrirJanela(titulo, (fechar) => {
    form = formulario({
      conteudo,
      acao,
      aoCancelar: fechar,
      aoEnviar: async (dados) => {
        let mensagem: string;
        try {
          mensagem = await enviar(dados);
        } catch (erro) {
          if (erro instanceof ErroDaApi && erro.codigo === "sem-conexao") {
            // Janela já fechada durante o envio: o "close" passou, então recarrega aqui uma vez.
            if (form?.isConnected === false) void recarregar();
            else semResposta = true;
          }
          throw erro;
        }
        semResposta = false;
        fechar();
        avisar(mensagem);
        await recarregar();
      },
    });
    return form;
  });
  // O <dialog> dispara "close" nos três fechamentos; o formulário está dentro dele.
  form?.closest("dialog")?.addEventListener("close", () => {
    if (!semResposta) return;
    semResposta = false;
    void recarregar();
  });
}

export const telaDeMovimentos: Tela = ({ area, usuario, sinal, id }) => {
  let pagina = 1;
  let unidade = "";

  const registrar = botao("Registrar movimento", () => {
    // Uma por formulário aberto: repetir o envio depois de uma falha não lança o movimento duas vezes.
    const chave = crypto.randomUUID();
    janelaDeMovimento("Registrar movimento", [
      campo({ nome: "tipo", rotulo: "Tipo", opcoes: Object.entries(TIPOS) }),
      campo({ nome: "quantidade", rotulo: `Quantidade (${unidade})`, limites: [1, 1_000_000], atributos: { required: true, autocomplete: "off" } }),
      campo({ nome: "motivo", rotulo: "Motivo", ajuda: "Opcional.", atributos: { maxlength: 200, autocomplete: "off" } }),
    ], "Registrar", async ({ tipo, quantidade = "", motivo = "" }) => {
      const { movimento, saldo } = await api.movimentar({ produtoId: id, tipo: tipo === "saida" ? "saida" : "entrada", quantidade: lerNumero(quantidade), motivo, chave });
      return `${TIPOS[movimento.tipo]} registrada. Saldo: ${comUnidade(saldo, unidade)}.`;
    }, () => { pagina = 1; return recarregar(); });
  }, { primario: true, icone: "mais" });
  registrar.hidden = true;

  const estornar = (movimento: Movimento) => janelaDeMovimento("Estornar movimento", [
    el("p", {}, `Estornar a ${TIPOS[movimento.tipo].toLowerCase()} de ${comUnidade(movimento.quantidade, unidade)} feita por ${movimento.autor} em `, quando(movimento.criadoEm), "? O saldo volta com um movimento contrário, e o estorno não pode ser desfeito."),
  ], "Estornar", async () => {
    const { saldo } = await api.estornar(movimento.id);
    return `Movimento estornado. Saldo: ${comUnidade(saldo, unidade)}.`;
  }, recarregar);

  function estorno(movimento: Movimento): Filho {
    if (movimento.estornado) return etiqueta("Estornado", "aviso");
    if (movimento.estornoDe !== null || (usuario.papel !== "admin" && movimento.autorId !== usuario.id)) return "—";
    return botaoDeIcone("estornar", `Estornar ${TIPOS[movimento.tipo].toLowerCase()} de ${comUnidade(movimento.quantidade, unidade)}`, () => estornar(movimento), `estornar-${movimento.id}`);
  }

  const dado = (rotulo: string, ...valor: Filho[]) => el("div", {}, el("dt", {}, rotulo), el("dd", {}, ...valor));
  const ficha = (produto: Produto) => el("dl", { class: "ficha" },
    dado("SKU", produto.sku),
    dado("Saldo", medidor(produto), " ", avisoDeEstoque(produto)),
    dado("Estoque mínimo", comUnidade(produto.minimo, produto.unidade)));

  // O título existe antes da resposta porque a rota põe o foco nele.
  const topo = cabecalho("Produto", registrar);
  const corpo = el("div");
  const recarregar = carregar(corpo, sinal, async (s): Promise<[{ produto: Produto }, Pagina<Movimento>] | null> => {
    try {
      return await Promise.all([api.produto(id, s), api.movimentos(id, pagina, s)]);
    } catch (erro) {
      if (!(erro instanceof ErroDaApi) || erro.codigo !== "nao-encontrado" || s.aborted) throw erro;
      return null;
    }
  }, (dados) => {
    if (dados === null) {
      document.title = "Produto não encontrado · Estoque";
      area.replaceChildren(paginaDeErro(404, "Produto não encontrado", ["Este produto não existe ou foi arquivado."],
        linkBotao("Ir para Produtos", "#/produtos", { primario: true, icone: "seta" }),
        linkBotao("Ir para o início", "#/inicio")));
      area.querySelector<HTMLElement>("h1")?.focus();
      return document.createDocumentFragment();
    }
    const [{ produto }, historico] = dados;
    unidade = produto.unidade;
    registrar.hidden = false;
    const titulo = topo.querySelector("h1");
    if (titulo !== null) titulo.textContent = produto.nome;
    const conteudo = el("div", {}, ficha(produto));
    if (historico.total === 0) conteudo.append(vazio("Nenhum movimento ainda", "Entradas e saídas deste produto aparecem aqui.", null, "movimentos"));
    else {
      conteudo.append(
        tabela("Histórico de movimentos", [{ titulo: "Data" }, { titulo: "Tipo" }, { titulo: "Quantidade", numero: true }, { titulo: "Motivo" }, { titulo: "Autor" }, { titulo: "Estorno", numero: true }],
          historico.itens.map((m) => [quando(m.criadoEm), etiqueta(TIPOS[m.tipo], m.tipo === "entrada" ? "bom" : "acento"), comUnidade(m.quantidade, produto.unidade), m.motivo || "—", pessoa(m.autorId, m.autor), estorno(m)])),
        paginacao(historico, (nova) => { pagina = nova; void recarregar(); }));
    }
    return conteudo;
  });

  area.append(el("nav", { class: "trilha", "aria-label": "Caminho" }, el("a", { href: "#/produtos" }, "Produtos"), icone("avancar"), el("span", { "aria-current": "page" }, "Movimentos")), topo, corpo);
};
