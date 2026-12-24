# STATE — onde o projeto está agora

> Fonte única de "onde parei". Este arquivo é **reescrito** a cada checkpoint e não acumula histórico.
> O histórico fica no Diário de `PLAN.md` e em `IMPROVEMENT_LEDGER.md`.
> Teste de qualidade: uma sessão nova, lendo só este arquivo, sabe qual é a próxima ação concreta.

- **Atualizado em:** 2026-12-24 17:22
- **Sessão:** S02
- **Modo:** SIMPLES
- **Estado:** AGUARDANDO_USUÁRIO

## Objetivo

Disciplina imposta, não só pedida: hook de pre-commit, detecção de texto corrompido e métrica das checagens.

## Onde parei

- **Etapa ou fase atual:** C27–C30 verificados
- **Iteração:** —
- **Execução no Ledger:** —
- **Última coisa concluída *e verificada*:** teste_checar_estado 24/24

## Próxima ação

Com o aval do usuário: commit e push do log de checagens no fechamento (`--metrica`).

## Em andamento (pode estar incompleto)

| Item | Responsável (tipo + ID + sessão) | Arquivos / worktree / branch | Desde | O que se sabe |
|---|---|---|---|---|
| — | — | — | — | — |

## Aguardando o usuário

- Commit e push do `--metrica`?

## Bloqueios e riscos ativos

- Plugins instalados a partir de `kit-proposta/.claude/skills` não foram conferidos (leitura da pasta de plugins bloqueada).

## Não confiar sem checar

- Sem commit: `--metrica` no checar_estado e testes, AGENTS, EVOLUIR_KIT, template do plano e PLAN. Hook de pre-commit instalado na oficina.

## Arquivos do projeto

- `PLAN.md` — objetivo, critérios, decisões, etapas e diário
- `CONSTRAINTS.md` — régua de qualidade: piso, limites e exceções
- `kit/AGENTS.md` — regras do kit (o pacote)
- `kit/tools/instalar_hook.py` — instala o hook de pre-commit
- `exemplo/LEIA.md` — uso ponta a ponta
