# STATE — onde o projeto está agora

> Fonte única de "onde parei". Este arquivo é **reescrito** a cada checkpoint e não acumula histórico.
> O histórico fica no Diário de `PLAN.md` e em `IMPROVEMENT_LEDGER.md`.
> Teste de qualidade: uma sessão nova, lendo só este arquivo, sabe qual é a próxima ação concreta.

- **Atualizado em:** 2026-12-24 17:27
- **Sessão:** S02
- **Modo:** SIMPLES
- **Estado:** AGUARDANDO_USUÁRIO

## Objetivo

Kit mais fácil de adotar e medir: iniciar_projeto.py, conselheiro só leitura e métrica do Ledger.

## Onde parei

- **Etapa ou fase atual:** C31–C33 verificados
- **Iteração:** —
- **Execução no Ledger:** —
- **Última coisa concluída *e verificada*:** teste_checar_estado 30/30

## Próxima ação

Com o aval do usuário: commit e push da terceira revisão.

## Em andamento (pode estar incompleto)

| Item | Responsável (tipo + ID + sessão) | Arquivos / worktree / branch | Desde | O que se sabe |
|---|---|---|---|---|
| — | — | — | — | — |

## Aguardando o usuário

- Commit e push da terceira revisão (iniciar_projeto, conselheiro, métrica do Ledger)?

## Bloqueios e riscos ativos

- Plugins instalados a partir de `kit-proposta/.claude/skills` não foram conferidos (leitura da pasta de plugins bloqueada).

## Não confiar sem checar

- Sem commit: iniciar_projeto.py, protocolo, checar_estado e testes, AGENTS, PLAN e o README da raiz. Hook de pre-commit instalado na oficina.
- Teto do AGENTS.md subiu para 24 mil (D11).

## Arquivos do projeto

- `PLAN.md` — objetivo, critérios, decisões, etapas e diário
- `CONSTRAINTS.md` — régua de qualidade: piso, limites e exceções
- `kit/AGENTS.md` — regras do kit (o pacote)
- `kit/tools/instalar_hook.py` — instala o hook de pre-commit
- `kit/tools/iniciar_projeto.py` — cria os arquivos de controle de um projeto novo
- `exemplo/LEIA.md` — uso ponta a ponta
