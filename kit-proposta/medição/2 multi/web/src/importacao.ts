import { api, ErroDaApi, type Importacao, type ResultadoDaLinha } from "./api.js";
import { abrirJanela, alerta, avisar, botao, botaoDeIcone, cabecalho, campo, carregar, el, etiqueta, formulario, icone, paginacao, tabela, travando, vazio, type Tela } from "./base.js";
import { escreverCsv } from "./csv.js";
import { formatarNumero } from "./numero.js";
import { decodificar, ErroDePlanilha, lerPlanilha, type Planilha } from "./planilha.js";

const BLOCO = 100;
const LIMITE_DO_ARQUIVO = 5 * 1024 * 1024;

const quando = (iso: string) => el("time", { datetime: iso }, new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }));

function etapas(atual: number | null): HTMLElement[] {
  const nomes = ["Escolher", "Conferir", "Importar"];
  const lista = el("ol", { class: "etapas", "aria-label": "Etapas da importação" },
    ...nomes.map((nome, i) => {
      const numero = i + 1;
      const feita = atual === null || numero < atual;
      return el("li",
        { ...(feita ? { class: "etapa-feita" } : {}), ...(atual === numero ? { "aria-current": "step" } : {}) },
        el("span", { class: "etapa-numero", "aria-hidden": "true" }, feita ? icone("feito") : String(numero)),
        nome,
        feita ? el("span", { class: "so-leitor" }, "feita") : null);
    })
  );
  const resumo = atual === null
    ? `${nomes.length} de ${nomes.length} etapas feitas`
    : `Etapa ${atual} de ${nomes.length} · ${nomes[atual - 1] ?? ""}`;
  return [lista, el("p", { class: "etapa-resumo" }, resumo)];
}

const dado = (rotulo: string, valor: string, classeDoDt?: string): HTMLElement => {
  const classe = valor === "0" ? "ponto" : classeDoDt ?? "ponto";
  return el("div", {}, el("dt", { class: classe }, rotulo), el("dd", {}, valor));
};

interface Recusada { linha: number; motivo: string }

function recusadasDe(planilha: Planilha, resultados: ResultadoDaLinha[]): Recusada[] {
  const doServidor = resultados
    .filter((resultado) => resultado.resultado === "recusada")
    .map((resultado) => ({ linha: resultado.linha, motivo: resultado.motivo ?? "" }));
  return [...planilha.recusadas, ...doServidor].sort((a, b) => a.linha - b.linha);
}

function unidadesDasGravadas(planilha: Planilha, resultados: ResultadoDaLinha[]): number {
  const saldos = new Map(planilha.linhas.map((linha) => [linha.linha, linha.saldo]));
  let total = 0;
  for (const resultado of resultados) {
    if (resultado.resultado === "gravada") total += saldos.get(resultado.linha) ?? 0;
  }
  return total;
}

function mensagemDe(erro: unknown): string {
  if (erro instanceof ErroDaApi) return erro.message;
  console.error(erro);
  return "Algo deu errado nesta tela. Recarregue a página e tente de novo.";
}

function tamanhoDoArquivo(bytes: number): string {
  const kb = Math.round(bytes / 1024);
  if (kb < 1) return `${formatarNumero(bytes)} B`;
  if (kb < 1024) return `${formatarNumero(kb)} KB`;
  return `${(bytes / (1024 * 1024)).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`;
}

function baixarRecusadas(planilha: Planilha, recusadas: Recusada[]): void {
  const titulos = planilha.original[0] ?? [];
  const linhas: (string | number)[][] = [
    [...titulos, "Motivo"],
    ...recusadas.map(({ linha, motivo }) => [...(planilha.original[linha - 1] ?? []), motivo]),
  ];
  const endereco = URL.createObjectURL(new Blob([escreverCsv(linhas)], { type: "text/csv;charset=utf-8" }));
  const link = el("a", { href: endereco, download: "recusadas.csv" });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(endereco), 0);
}

export const telaDeImportacao: Tela = ({ area, sinal }) => {
  let pagina = 1;
  const lista = el("div");
  const trabalho = el("section", { class: "secao" });
  const temArquivos = (evento: DragEvent) => evento.dataTransfer?.types.includes("Files") === true;
  // Soltar um arquivo fora da zona não abre o arquivo no navegador enquanto esta tela está aberta.
  const impedir = (evento: DragEvent) => { if (temArquivos(evento)) evento.preventDefault(); };
  document.addEventListener("dragover", impedir, { signal: sinal });
  document.addEventListener("drop", impedir, { signal: sinal });

  function mostrarEstado(filhos: HTMLElement[], focar = true): void {
    trabalho.replaceChildren(...filhos);
    if (focar) trabalho.querySelector<HTMLElement>("h2")?.focus();
  }

  function mostrarEscolher(focar = true): void {
    const campoDoArquivo = campo({
      nome: "arquivo",
      rotulo: "Planilha em CSV",
      tipo: "file",
      atributos: { accept: ".csv,text/csv", required: true, class: "controle so-leitor" },
    });
    const entrada = campoDoArquivo.querySelector("input") as HTMLInputElement;
    const escolha = el("span", { class: "link" }, "escolha no computador");
    const arquivoEscolhido = el("p", { class: "zona-arquivo", hidden: true });
    const zona = el("label", { class: "zona" },
      icone("importar"),
      el("p", {}, "Arraste a planilha ou ", escolha),
      el("p", { class: "ajuda" }, "CSV de até 5 MB, com as colunas SKU, Nome, Unidade, Mínimo e Saldo. No Excel, salve como CSV."),
      arquivoEscolhido);
    campoDoArquivo.insertBefore(zona, entrada);
    zona.prepend(entrada);

    function mostrarArquivo(): void {
      const selecionado = entrada.files?.[0];
      if (selecionado === undefined) {
        escolha.textContent = "escolha no computador";
        arquivoEscolhido.hidden = true;
        arquivoEscolhido.replaceChildren();
        return;
      }
      escolha.textContent = "escolha outro";
      arquivoEscolhido.replaceChildren(
        el("span", { class: "zona-nome", title: selecionado.name }, selecionado.name),
        el("span", { class: "zona-tamanho" }, tamanhoDoArquivo(selecionado.size)));
      arquivoEscolhido.hidden = false;
    }

    entrada.addEventListener("change", mostrarArquivo, { signal: sinal });
    const sobre = (evento: DragEvent) => {
      if (!temArquivos(evento)) return;
      evento.preventDefault();
      zona.classList.add("is-sobre");
    };
    zona.addEventListener("dragenter", sobre, { signal: sinal });
    zona.addEventListener("dragover", sobre, { signal: sinal });
    zona.addEventListener("dragleave", (evento) => {
      if (!(evento.relatedTarget instanceof Node && zona.contains(evento.relatedTarget))) zona.classList.remove("is-sobre");
    }, { signal: sinal });
    zona.addEventListener("drop", (evento) => {
      evento.preventDefault();
      zona.classList.remove("is-sobre");
      const transferencia = evento.dataTransfer;
      const primeiro = transferencia?.files[0];
      if (transferencia === null || primeiro === undefined) return;
      if (transferencia.files.length === 1) entrada.files = transferencia.files;
      else {
        const um = new DataTransfer();
        um.items.add(primeiro);
        entrada.files = um.files;
      }
      mostrarArquivo();
      entrada.dispatchEvent(new Event("input", { bubbles: true }));
    }, { signal: sinal });

    const form = formulario({
      conteudo: [campoDoArquivo],
      acao: "Conferir",
      aoEnviar: async () => {
        const selecionado = entrada.files?.[0];
        if (selecionado === undefined) throw new ErroDaApi("invalido", "Escolha uma planilha em CSV.", "arquivo");
        if (selecionado.size > LIMITE_DO_ARQUIVO) throw new ErroDaApi("invalido", "A planilha tem mais de 5 MB. Escolha uma menor.", "arquivo");
        let planilha: Planilha;
        try {
          planilha = lerPlanilha(decodificar(new Uint8Array(await selecionado.arrayBuffer())));
        } catch (erro) {
          if (erro instanceof ErroDePlanilha) throw new ErroDaApi("invalido", erro.message, "arquivo");
          throw erro;
        }
        const resultados: ResultadoDaLinha[] = [];
        for (let inicio = 0; inicio < planilha.linhas.length; inicio += BLOCO) {
          if (sinal.aborted) return;
          const bloco = planilha.linhas.slice(inicio, inicio + BLOCO);
          const ensaio = await api.ensaiarImportacao(bloco);
          resultados.push(...ensaio.resultados);
        }
        if (sinal.aborted) return;
        mostrarConferencia(selecionado.name.slice(0, 200), planilha, resultados);
      },
    });
    mostrarEstado([...etapas(1), el("h2", { tabindex: -1 }, "Escolher a planilha"), form], focar);
  }

  function mostrarConferencia(arquivo: string, planilha: Planilha, resultados: ResultadoDaLinha[]): void {
    const chave = crypto.randomUUID();
    const entram = resultados.filter((resultado) => resultado.resultado === "gravada").length;
    const existem = resultados.filter((resultado) => resultado.resultado === "pulada").length;
    const recusadas = recusadasDe(planilha, resultados);
    const unidades = unidadesDasGravadas(planilha, resultados);
    const filhos: HTMLElement[] = [
      ...etapas(2),
      el("h2", { tabindex: -1 }, "Conferência"),
      el("p", { class: "texto-2" }, "Nada foi gravado ainda. Confira antes de importar."),
      el("dl", { class: "ficha" },
        dado("Lidas", formatarNumero(planilha.lidas), "ponto"),
        dado("Entram", formatarNumero(entram), "ponto ponto-bom"),
        dado("Já existem", formatarNumero(existem), "ponto ponto-aviso"),
        dado("Recusadas", formatarNumero(recusadas.length), "ponto ponto-ruim"),
        dado("Unidades que entram", formatarNumero(unidades), "ponto ponto-acento")),
    ];
    if (planilha.ignoradas.length > 0) filhos.push(el("p", { class: "texto-2" }, "Colunas ignoradas: ", planilha.ignoradas.join(", "), "."));
    filhos.push(...blocoDeRecusadas(planilha, recusadas));
    filhos.push(el("div", { class: "acoes acoes-voltar" },
      botao("Voltar", () => mostrarEscolher()),
      entram > 0 ? botao(entram === 1 ? "Importar 1 produto" : `Importar ${formatarNumero(entram)} produtos`, () => mostrarImportando(arquivo, planilha, chave), { primario: true, icone: "importar" }) : null));
    mostrarEstado(filhos);
  }

  function blocoDeRecusadas(planilha: Planilha, recusadas: Recusada[]): HTMLElement[] {
    if (recusadas.length === 0) return [];
    const primeiras = recusadas.slice(0, 20);
    const filhos: HTMLElement[] = [
      tabela("Linhas recusadas", [{ titulo: "Linha", numero: true }, { titulo: "Motivo" }], primeiras.map(({ linha, motivo }) => [formatarNumero(linha), motivo])),
    ];
    if (recusadas.length > primeiras.length) filhos.push(el("p", { class: "texto-2" }, `e mais ${formatarNumero(recusadas.length - primeiras.length)}`));
    filhos.push(el("div", { class: "acoes" }, botao("Baixar recusadas", () => baixarRecusadas(planilha, recusadas), { icone: "exportar" })));
    return filhos;
  }

  function mostrarImportando(arquivo: string, planilha: Planilha, chave: string): void {
    const total = planilha.linhas.length;
    const progresso = el("progress", { class: "andamento", "aria-label": "Andamento da importação", max: total, value: 0 });
    const contagem = el("p", { class: "texto-2" }, `0 de ${formatarNumero(total)} linhas`);
    let id: number | undefined;
    let ultima: Importacao | undefined;
    let inicio = 0;
    const resultados: ResultadoDaLinha[] = [];
    let parada: HTMLElement | undefined;

    function atualizar(): void {
      progresso.max = total;
      progresso.value = inicio;
      progresso.setAttribute("max", String(total));
      progresso.setAttribute("value", String(inicio));
      contagem.textContent = `${formatarNumero(inicio)} de ${formatarNumero(total)} linhas`;
    }

    function pararCom(erro: unknown): void {
      // Refeito a cada parada: uma falha de rede dá para repetir; uma importação já desfeita, não.
      const jaDesfeita = erro instanceof ErroDaApi && erro.codigo === "ja-desfeita";
      if (jaDesfeita) void recarregar();
      const saida = jaDesfeita
        ? botao("Importar outra", () => mostrarEscolher(), { primario: true })
        : botao("Continuar", () => void travando(saida, avancar), { primario: true });
      const novaParada = alerta(jaDesfeita ? "Esta importação foi desfeita" : "A importação parou", mensagemDe(erro), saida);
      novaParada.tabIndex = -1;
      parada?.remove();
      parada = novaParada;
      trabalho.append(novaParada);
      novaParada.focus();
    }

    async function avancar(): Promise<void> {
      if (parada !== undefined) parada.hidden = true;
      if (sinal.aborted) return;
      if (id === undefined) {
        try {
          const criada = await api.criarImportacao({ arquivo, chave });
          id = criada.importacao.id;
          ultima = criada.importacao;
        } catch (erro) {
          if (sinal.aborted) return;
          pararCom(erro);
          return;
        }
        if (sinal.aborted) return;
      }
      while (inicio < total) {
        const bloco = planilha.linhas.slice(inicio, inicio + BLOCO);
        let resposta: { resultados: ResultadoDaLinha[]; importacao: Importacao };
        try {
          resposta = await api.importarLinhas(id, bloco);
        } catch (erro) {
          if (sinal.aborted) return;
          pararCom(erro);
          return;
        }
        resultados.push(...resposta.resultados);
        ultima = resposta.importacao;
        inicio += bloco.length;
        atualizar();
        if (sinal.aborted) return;
      }
      if (sinal.aborted || ultima === undefined) return;
      mostrarResultado(arquivo, planilha, resultados, ultima);
    }

    mostrarEstado([
      ...etapas(3),
      el("h2", { tabindex: -1 }, "Importando"),
      progresso,
      contagem,
    ]);
    void avancar();
  }

  function mostrarResultado(arquivo: string, planilha: Planilha, resultados: ResultadoDaLinha[], importacao: Importacao): void {
    const lidas = planilha.lidas;
    const gravadas = importacao.gravadas;
    const puladas = importacao.puladas;
    const recusadas = importacao.recusadas + planilha.recusadas.length;
    const unidades = importacao.unidades;
    const unidadesDasLinhas = unidadesDasGravadas(planilha, resultados);
    const fecha = lidas === gravadas + puladas + recusadas && unidades === unidadesDasLinhas;
    const contas = fecha
      ? el("p", {}, `A conta fecha: lidas ${formatarNumero(lidas)} = gravadas ${formatarNumero(gravadas)} + já existiam ${formatarNumero(puladas)} + recusadas ${formatarNumero(recusadas)}.`)
      : alerta("A conta não fecha", `${formatarNumero(lidas)} lidas, ${formatarNumero(gravadas)} gravadas, ${formatarNumero(puladas)} que já existiam, ${formatarNumero(recusadas)} recusadas; ${formatarNumero(unidades)} unidades gravadas e ${formatarNumero(unidadesDasLinhas)} somadas das linhas gravadas.`);
    const listaDeRecusadas = recusadasDe(planilha, resultados);
    const filhos: HTMLElement[] = [
      ...etapas(null),
      el("h2", { tabindex: -1 }, "Resultado"),
      el("dl", { class: "ficha" },
        dado("Lidas", formatarNumero(lidas), "ponto"),
        dado("Gravadas", formatarNumero(gravadas), "ponto ponto-bom"),
        dado("Já existiam", formatarNumero(puladas), "ponto ponto-aviso"),
        dado("Recusadas", formatarNumero(recusadas), "ponto ponto-ruim"),
        dado("Unidades gravadas", formatarNumero(unidades), "ponto ponto-acento")),
      contas,
    ];
    if (recusadas > 0) {
      filhos.push(el("div", { class: "acoes" }, botao("Baixar recusadas", () => baixarRecusadas(planilha, listaDeRecusadas), { icone: "exportar" })));
    }
    filhos.push(el("div", { class: "acoes" }, botao("Importar outra", () => mostrarEscolher(), { primario: true })));
    mostrarEstado(filhos);
    pagina = 1;
    void recarregar();
  }

  function mostrarMantidos(mantidos: string[]): void {
    abrirJanela("Produtos mantidos", (fechar) => formulario({
      conteudo: [
        el("p", {}, "Estes SKUs já tiveram movimento ou edição depois da importação e ficaram como estão:"),
        el("ul", {}, ...mantidos.map((sku) => el("li", {}, sku))),
      ],
      acao: "Fechar",
      aoEnviar: async () => fechar(),
    }));
  }

  function desfazer(importacao: Importacao): void {
    abrirJanela("Desfazer importação", (fechar) => formulario({
      conteudo: [el("p", {}, `Desfazer a importação de ${importacao.arquivo}? Os produtos que ninguém mexeu depois saem da lista, com o saldo estornado. Os que já tiveram movimento ou edição ficam como estão.`)],
      acao: "Desfazer",
      aoCancelar: fechar,
      aoEnviar: async () => {
        const { desfeitos, mantidos } = await api.desfazerImportacao(importacao.id);
        fechar();
        avisar(desfeitos === 1 ? "Importação desfeita: 1 produto saiu da lista." : `Importação desfeita: ${formatarNumero(desfeitos)} produtos saíram da lista.`);
        if (mantidos.length > 0) mostrarMantidos(mantidos);
        await recarregar();
      },
    }));
  }

  const recarregar = carregar(lista, sinal, (s) => api.importacoes(pagina, s), (achados) => {
    if (achados.total === 0) return vazio("Nenhuma importação ainda", "Quando uma planilha for importada, ela aparece aqui com o botão para desfazer.", null, "importar");
    return el("div", {},
      tabela("Importações anteriores", [
        { titulo: "Data" }, { titulo: "Arquivo" }, { titulo: "Quem" },
        { titulo: "Gravadas", numero: true }, { titulo: "Unidades", numero: true },
        { titulo: "Situação" }, { titulo: "Ações", numero: true },
      ], achados.itens.map((importacao) => [
        quando(importacao.criadaEm),
        importacao.arquivo,
        importacao.autor,
        formatarNumero(importacao.gravadas),
        formatarNumero(importacao.unidades),
        importacao.desfeitaEm === null ? etiqueta("Gravada", "bom") : etiqueta("Desfeita", "neutro"),
        importacao.desfeitaEm === null
          ? botaoDeIcone("estornar", `Desfazer ${importacao.arquivo}`, () => desfazer(importacao), `desfazer-${importacao.id}`)
          : "—",
      ])),
      paginacao(achados, (nova) => { pagina = nova; void recarregar(); }));
  });

  area.append(
    cabecalho("Importar produtos"),
    trabalho,
    el("section", { class: "secao" }, el("h2", {}, "Importações anteriores"), lista));
  mostrarEscolher(false);
};
