import { api, type Movimento, type Produto } from "./api.js";
import { abrirJanela, avisar, botao, botaoDeIcone, cabecalho, campo, carregar, el, etiqueta, formulario, paginacao, tabela, vazio, type Filho, type Tela } from "./base.js";
import { lerNumero } from "./numero.js";
import { avisoDeEstoque, comUnidade } from "./produtos.js";

const TIPOS = { entrada: "Entrada", saida: "Saída" };

/** No fuso e no relógio do aparelho da pessoa. */
const quando = (iso: string) => el("time", { datetime: iso }, new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }));

export const telaDeMovimentos: Tela = ({ area, usuario, sinal, id }) => {
  let pagina = 1;
  let unidade = "";

  const registrar = botao("Registrar movimento", () => abrirJanela("Registrar movimento", (fechar) => {
    // Uma por formulário aberto: repetir o envio depois de uma falha não lança o movimento duas vezes.
    const chave = crypto.randomUUID();
    return formulario({
      conteudo: [
        campo({ nome: "tipo", rotulo: "Tipo", opcoes: Object.entries(TIPOS) }),
        campo({ nome: "quantidade", rotulo: `Quantidade (${unidade})`, limites: [1, 1_000_000], atributos: { required: true, autocomplete: "off" } }),
        campo({ nome: "motivo", rotulo: "Motivo", ajuda: "Opcional.", atributos: { maxlength: 200, autocomplete: "off" } }),
      ],
      acao: "Registrar",
      aoCancelar: fechar,
      aoEnviar: async ({ tipo, quantidade = "", motivo = "" }) => {
        const { movimento, saldo } = await api.movimentar({ produtoId: id, tipo: tipo === "saida" ? "saida" : "entrada", quantidade: lerNumero(quantidade), motivo, chave });
        fechar();
        avisar(`${TIPOS[movimento.tipo]} registrada. Saldo: ${comUnidade(saldo, unidade)}.`);
        pagina = 1;
        await recarregar();
      },
    });
  }), { primario: true, icone: "mais" });
  registrar.hidden = true;

  const estornar = (movimento: Movimento) => abrirJanela("Estornar movimento", (fechar) => formulario({
    conteudo: [el("p", {}, `Estornar a ${TIPOS[movimento.tipo].toLowerCase()} de ${comUnidade(movimento.quantidade, unidade)} feita por ${movimento.autor} em `, quando(movimento.criadoEm), "? O saldo volta com um movimento contrário, e o estorno não pode ser desfeito.")],
    acao: "Estornar",
    aoCancelar: fechar,
    aoEnviar: async () => {
      const { saldo } = await api.estornar(movimento.id);
      fechar();
      avisar(`Movimento estornado. Saldo: ${comUnidade(saldo, unidade)}.`);
      await recarregar();
    },
  }));

  function estorno(movimento: Movimento): Filho {
    if (movimento.estornado) return etiqueta("Estornado", "aviso");
    if (movimento.estornoDe !== null || (usuario.papel !== "admin" && movimento.autorId !== usuario.id)) return "—";
    return botaoDeIcone("estornar", `Estornar ${TIPOS[movimento.tipo].toLowerCase()} de ${comUnidade(movimento.quantidade, unidade)}`, () => estornar(movimento), `estornar-${movimento.id}`);
  }

  const dado = (rotulo: string, ...valor: Filho[]) => el("div", {}, el("dt", {}, rotulo), el("dd", {}, ...valor));
  const ficha = (produto: Produto) => el("dl", { class: "ficha" },
    dado("SKU", produto.sku),
    dado("Saldo", comUnidade(produto.saldo, produto.unidade), " ", avisoDeEstoque(produto)),
    dado("Estoque mínimo", comUnidade(produto.minimo, produto.unidade)));

  // O título existe antes da resposta porque a rota põe o foco nele.
  const topo = cabecalho("Produto", registrar);
  const corpo = el("div");
  const recarregar = carregar(corpo, sinal, (s) => Promise.all([api.produto(id, s), api.movimentos(id, pagina, s)]), ([{ produto }, historico]) => {
    unidade = produto.unidade;
    registrar.hidden = false;
    const titulo = topo.querySelector("h1");
    if (titulo !== null) titulo.textContent = produto.nome;
    const conteudo = el("div", {}, ficha(produto));
    if (historico.total === 0) conteudo.append(vazio("Nenhum movimento ainda", "Entradas e saídas deste produto aparecem aqui.", null, "movimentos"));
    else {
      conteudo.append(
        tabela("Histórico de movimentos", [{ titulo: "Data" }, { titulo: "Tipo" }, { titulo: "Quantidade", numero: true }, { titulo: "Motivo" }, { titulo: "Autor" }, { titulo: "Estorno", numero: true }],
          historico.itens.map((m) => [quando(m.criadoEm), etiqueta(TIPOS[m.tipo]), comUnidade(m.quantidade, produto.unidade), m.motivo || "—", m.autor, estorno(m)])),
        paginacao(historico, (nova) => { pagina = nova; void recarregar(); }));
    }
    return conteudo;
  });

  area.append(el("nav", { class: "trilha", "aria-label": "Caminho" }, el("a", { href: "#/produtos" }, "Produtos"), "/", el("span", { "aria-current": "page" }, "Movimentos")), topo, corpo);
};
