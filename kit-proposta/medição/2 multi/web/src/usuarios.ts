import { api, ErroDaApi, type Papel, type Usuario } from "./api.js";
import { abrirJanela, avisar, botao, botaoDeIcone, cabecalho, campo, carregar, el, etiqueta, formulario, oferecerRecarga, pessoa as nomeComIniciais, tabela, type Tela } from "./base.js";

const PAPEIS: Record<Papel, string> = { operador: "Operador", admin: "Admin" };

/** O que se edita na janela; `ativo` muda só pelo botão da lista. */
type Cadastro = Pick<Usuario, "nome" | "papel">;

const versaoAntiga = (erro: unknown): erro is ErroDaApi => erro instanceof ErroDaApi && erro.codigo === "versao-antiga";

const campoNome = (valor = "", ajuda?: string) => campo({ nome: "nome", rotulo: "Nome", valor, ...(ajuda === undefined ? {} : { ajuda }), atributos: { required: true, maxlength: 120, autocomplete: "off" } });
const campoPapel = (valor: Papel, ajuda: string) => campo({ nome: "papel", rotulo: "Papel", valor, ajuda, opcoes: Object.entries(PAPEIS) });

function confirmar(titulo: string, texto: string, acao: string, aoConfirmar: (fechar: () => void) => Promise<void>): void {
  abrirJanela(titulo, (fechar) => formulario({ conteudo: [el("p", {}, texto)], acao, aoCancelar: fechar, aoEnviar: () => aoConfirmar(fechar) }));
}

export const telaDeUsuarios: Tela = ({ area, usuario: eu, conferirConta, sinal }) => {
  const lista = el("div");

  async function concluir(mensagem: string, perdiASessao = false): Promise<void> {
    if (!perdiASessao) {
      avisar(mensagem);
      conferirConta();
      await recarregar();
      return;
    }
    // Quem deixou de ser admin não pode voltar para cá ao entrar de novo.
    history.replaceState(null, "", "#/produtos");
    // Esta busca leva à entrada, que pode deixar o aviso de sessão encerrada. Limpamos os avisos para ficar só o da ação, que vem depois.
    await recarregar();
    document.getElementById("avisos")?.replaceChildren();
    avisar(mensagem);
  }

  const novo = () => abrirJanela("Novo usuário", (fechar) => formulario({
    conteudo: [
      campo({ nome: "usuario", rotulo: "Nome de acesso", ajuda: "De 3 a 30 letras minúsculas sem acento, números, ponto, hífen ou sublinhado. Não muda depois.", atributos: { required: true, maxlength: 30, autocomplete: "off", autocapitalize: "none", spellcheck: "false" } }),
      campoNome(),
      campoPapel("operador", "Admin também cuida de produtos e usuários."),
      campo({ nome: "senha", rotulo: "Senha", tipo: "password", ajuda: "Pelo menos 10 caracteres. A pessoa pode trocar depois, em Trocar senha.", atributos: { required: true, autocomplete: "new-password" } }),
    ],
    acao: "Criar usuário", aoCancelar: fechar,
    aoEnviar: async ({ usuario = "", nome = "", papel, senha = "" }) => {
      await api.criarUsuario({ usuario, nome, papel: papel as Papel, senha });
      fechar();
      await concluir("Usuário criado.");
    },
  }));

  /** Campo que difere do servidor diz o que está salvo lá: só acontece depois de recarregar. */
  function editar(lido: Usuario, digitado: Cadastro = lido): void {
    abrirJanela("Editar usuário", (fechar) => {
      const aviso = lido.id === eu.id
        ? "Se mudar o seu papel, você sai do sistema na hora."
        : "Se mudar o papel, a pessoa sai do sistema na hora e precisa entrar de novo.";
      const form = formulario({
        conteudo: [
          campoNome(digitado.nome, digitado.nome === lido.nome ? undefined : `Salvo agora: ${lido.nome}`),
          campoPapel(digitado.papel, digitado.papel === lido.papel ? aviso : `Salvo agora: ${PAPEIS[lido.papel]}. ${aviso}`),
        ],
        acao: "Salvar alterações", aoCancelar: fechar,
        aoEnviar: async ({ nome = "", papel: escolhido }) => {
          const papel = escolhido as Papel;
          const meuPapelMuda = lido.id === eu.id && papel !== lido.papel;
          const salvar = async (fecharConfirmacao = () => {}) => {
            try {
              await api.editarUsuario(lido.id, { nome, papel, ativo: lido.ativo, versao: lido.versao });
            } catch (erro) {
              // Janela já fechada: não abre outra por cima do que a pessoa foi fazer.
              if (!versaoAntiga(erro) || !form.isConnected) throw erro;
              fecharConfirmacao();
              // O botão Salvar está travado: sem isto, ao desistir o foco não teria para onde voltar.
              form.querySelector<HTMLElement>(".controle")?.focus();
              compararComSalvo(erro.message, lido, { nome, papel }, fechar);
              return;
            }
            fecharConfirmacao();
            fechar();
            await concluir(meuPapelMuda ? "Seu papel mudou. Entre de novo para continuar." : "Usuário alterado.", meuPapelMuda);
          };
          if (!meuPapelMuda) await salvar();
          else confirmar("Mudar o seu próprio papel?", "Você sai do sistema na hora e precisa entrar de novo. Como operador, não vai mais poder cuidar de produtos nem de usuários.", "Mudar e sair", salvar);
        },
      });
      return form;
    });
  }

  /** O que a pessoa mudou fica; o que ela não tocou, e a situação, recebem o valor novo. Salvar de novo continua sendo decisão dela. */
  function compararComSalvo(mensagem: string, lido: Usuario, digitado: Cadastro, fecharEdicao: () => void): void {
    oferecerRecarga("Usuário alterado", mensagem, async () => (await api.usuarios()).usuarios.find(({ id }) => id === lido.id), (atual) => {
      fecharEdicao();
      void recarregar();
      editar(atual, {
        nome: digitado.nome === lido.nome ? atual.nome : digitado.nome,
        papel: digitado.papel === lido.papel ? atual.papel : digitado.papel,
      });
    });
  }

  function mudarSituacao({ id, nome, papel, ativo, versao }: Usuario): void {
    const souEu = id === eu.id;
    const salvar = async (fechar: () => void) => {
      try {
        await api.editarUsuario(id, { nome, papel, ativo: !ativo, versao });
      } catch (erro) {
        if (!versaoAntiga(erro)) throw erro;
        // Nada digitado a guardar: volta para a lista já atual, porque a pergunta pode não fazer mais sentido.
        fechar();
        await recarregar();
        avisar(erro.message, "erro");
        return;
      }
      fechar();
      await concluir(souEu ? "Seu acesso foi inativado." : ativo ? "Usuário inativado." : "Usuário reativado.", souEu);
    };
    if (!ativo) confirmar("Reativar usuário?", `${nome} volta a entrar no sistema com a mesma senha, como ${PAPEIS[papel].toLowerCase()}.`, "Reativar", salvar);
    else if (souEu) confirmar("Inativar o seu próprio acesso?", "Você sai do sistema na hora e não consegue mais entrar. Só outro admin pode reativar o seu acesso.", "Inativar e sair", salvar);
    else confirmar("Inativar usuário?", `${nome} sai do sistema na hora e não consegue mais entrar. O histórico continua, e você pode reativar depois.`, "Inativar", salvar);
  }

  const recarregar = carregar(lista, sinal, (s) => api.usuarios(s), ({ usuarios }) => tabela("Usuários",
    [{ titulo: "Nome" }, { titulo: "Nome de acesso" }, { titulo: "Papel" }, { titulo: "Situação" }, { titulo: "Ações", numero: true }],
    usuarios.map((pessoa) => [
      nomeComIniciais(pessoa.id, pessoa.nome), pessoa.usuario, etiqueta(PAPEIS[pessoa.papel], pessoa.papel === "admin" ? "acento" : "neutro"),
      pessoa.ativo ? etiqueta("Ativo", "bom") : etiqueta("Inativo"),
      el("div", { class: "acoes" },
        botaoDeIcone("editar", `Editar ${pessoa.nome}`, () => editar(pessoa), `editar-${pessoa.id}`),
        botaoDeIcone(pessoa.ativo ? "arquivar" : "estornar", `${pessoa.ativo ? "Inativar" : "Reativar"} ${pessoa.nome}`, () => mudarSituacao(pessoa), `situacao-${pessoa.id}`)),
    ])));

  area.append(cabecalho("Usuários", botao("Novo usuário", novo, { primario: true, icone: "mais" })), lista);
};
