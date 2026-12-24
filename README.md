# Kit de prompts para agentes de IA

Regras, modelos e checadores que fazem agentes de IA que programam (Claude Code, Codex, opencode, Cursor e outros) trabalharem com **memória entre sessões**, **verificação com evidência** e **qualidade mínima garantida**. Não é um programa: é um conjunto de arquivos que você copia para dentro de cada projeto.

Este repositório guarda duas versões do kit.

| Versão | Onde está | Tag | Situação |
|---|---|---|---|
| **1.0** | raiz do repositório | `v1.0` | Congelada. Não recebe mais mudanças. |
| **2.0** | pasta [`kit-proposta/`](kit-proposta/): pacote em `kit/` | `v2.1` (`v2.0` = layout antigo, sem `kit/`) | Atual. É a única versão que evolui. |

**Para um projeto novo, use a 2.0.** A 1.0 fica aqui como referência histórica.

## Versão 1.0 (raiz, congelada)

O kit original, com o essencial para retomar o trabalho entre sessões:

- `AGENTS.md`: rotina de início de sessão, checkpoints e fim de sessão; `CLAUDE.md` só o importa.
- `MULTIAGENT_IMPROVEMENT_PROTOCOL.md`: modo multiagente, em que uma coordenadora delega a subagentes e registra tudo num ledger.
- `templates/`: modelos de `STATE.md`, `PLAN.md`, ledger e prompts de delegação.
- `tools/checar_estado.py`: confere se os arquivos de estado são coerentes entre si.
- `.claude/skills/`: três skills, que são planejar, executar e verificar e entregar.

Está como no commit `a6f78bf` e não muda mais.

## Versão 2.0 (`kit-proposta/`)

Mantém a base da 1.0 e acrescenta:

- **Régua de qualidade** (`CONSTRAINTS.md` e `tools/checar_mudancas.py`): um piso que vale para toda mudança, conferido no diff antes de dar código como pronto. Acha atalhos como teste pulado, verificador silenciado, limite afrouxado, trabalho inacabado e segredo no código.
- **Três skills novas**:
  - `depurar-falha`: provar a causa antes de corrigir;
  - `proteger-sistema`: entradas de fora, login, segredos, dependências;
  - `padrao-design-sistemas`: regras concretas de tela para claro, escuro e celular, com catálogo de componentes e tela de validação.
- **Checador mais rigoroso**: acusa datas inválidas, histórico apagado, findings repetidos, arquivo de controle fora do git, arquivo citado no `STATE.md` que não existe e arquivo do kit acima do orçamento de tamanho. Tem testes em `tools/teste_*.py`.
- **Modo leve**: um pedido que só pergunta ou lê não passa pela rotina completa de início.
- **Arquivos de controle versionados**: `STATE.md`, `PLAN.md`, ledger e `CONSTRAINTS.md` vão para o git junto com o código.
- **Evolução no fechamento**: a cada fim de sessão, o que se aprendeu e serve para qualquer projeto entra nas skills e nos checadores, com teto de tamanho para o kit não engordar.
- **Protocolo multiagente revisado**: micro-tarefas de até 15 minutos, contrato definido antes de delegar, revisão independente e modelos externos chamados por linha de comando.

- **Modo curto**: uma alteração trivial (um arquivo, sem lógica nova, fora de tela, segurança e kit) dispensa o PLAN, mas não o checador.
- **Consulta rápida** no topo do protocolo multiagente, e a evolução do kit num arquivo próprio (`EVOLUIR_KIT.md`), lido só no fechamento.

### Organização da pasta `kit-proposta/`

| Pasta ou arquivo | O que é |
|---|---|
| `kit/` | **O pacote**: tudo o que se copia para um projeto. |
| `exemplo/` | Um projeto mínimo feito com o kit, do pedido à entrega (comece por `exemplo/LEIA.md`). Não se copia. |
| `AGENTS.md`, `CLAUDE.md`, `STATE.md`, `PLAN.md`, `CONSTRAINTS.md` | A oficina: as regras e a memória do trabalho de evoluir o próprio kit. Não se copiam. |

## O que os checadores garantem

| Checador | Garante | Não garante |
|---|---|---|
| `checar_estado.py` | `STATE`, `PLAN` e Ledger coerentes entre si (sessão, estado, datas reais, status dos findings, atribuições). Também: histórico não apagado, arquivos de controle no git, arquivos citados existentes, "commitado/enviado" confirmado pelo git e arquivos do kit dentro do orçamento de tamanho. | Que o conteúdo esteja certo ou completo. Que a próxima ação seja a melhor. |
| `checar_mudancas.py` | O diff não esconde atalho conhecido: teste pulado ou com menos asserções, verificador silenciado, trecho inacabado, segredo em formato conhecido, regra ou limite de `CONSTRAINTS.md` afrouxado. | Que o código funcione. Ele busca padrões; não roda os comandos dos limites nem substitui a revisão. |

`OK` quer dizer que nenhum problema conhecido apareceu, não que o trabalho está certo.

## Como usar (2.0)

1. Copie o conteúdo de `kit-proposta/kit/` para a raiz do seu projeto. Os arquivos de controle (`STATE.md`, `PLAN.md`, `CONSTRAINTS.md`) o projeto cria a partir de `templates/`.
2. Abra o agente na pasta do projeto e descreva o que quer construir. O agente lê o `AGENTS.md` (ou o `CLAUDE.md`, no Claude Code) e segue a rotina.
3. Para retomar outro dia, peça "veja onde paramos". O agente roda `python tools/checar_estado.py --resumo` e continua de onde parou.

Precisa de Python 3.8+ para os checadores. Eles usam só a biblioteca padrão.

## Baixar uma versão

```powershell
git clone https://github.com/edmundojesussantosjunior-dev/kit.git
```

```powershell
git checkout v1.0
```

```powershell
git checkout v2.1
```
