# STATE — onde o projeto está agora

> Fonte única de "onde parei". Este arquivo é **reescrito** a cada checkpoint e não acumula histórico.
> O histórico fica no Diário de `PLAN.md` e em `IMPROVEMENT_LEDGER.md`.
> Teste de qualidade: uma sessão nova, lendo só este arquivo, sabe qual é a próxima ação concreta.

- **Atualizado em:** 2026-12-24 17:05
- **Sessão:** S02
- **Modo:** SIMPLES
- **Estado:** CONCLUÍDO

## Objetivo

Kit mais leve, separado e autoconferido (avaliação do Codex): pacote em `kit/`, AGENTS enxuto, modo curto, exemplo e checagens novas.

## Onde parei

- **Etapa ou fase atual:** C22–C26 verificados
- **Iteração:** —
- **Execução no Ledger:** —
- **Última coisa concluída *e verificada*:** testes dos checadores 19/19 e 40/40; pacote provado numa pasta vazia; exemplo OK

## Próxima ação

Nenhuma pendente no kit. Próximo uso: copiar `kit/` para um projeto novo e seguir a rotina de início.

## Em andamento (pode estar incompleto)

| Item | Responsável (tipo + ID + sessão) | Arquivos / worktree / branch | Desde | O que se sabe |
|---|---|---|---|---|
| — | — | — | — | — |

## Aguardando o usuário

Nada.

## Bloqueios e riscos ativos

- Plugins instalados a partir de `kit-proposta/.claude/skills` param de achar as skills (agora em `kit/.claude/skills`); não conferido porque a leitura da pasta de plugins foi bloqueada.

## Não confiar sem checar

- Tudo commitado e enviado ao GitHub (origin/main); tag `v2.1` no layout novo, `v2.0` no antigo.

## Arquivos do projeto

- `PLAN.md` — objetivo, critérios, decisões, etapas e diário
- `CONSTRAINTS.md` — régua de qualidade: piso, limites e exceções
- `kit/AGENTS.md` — regras do kit (o pacote)
- `kit/EVOLUIR_KIT.md` — evolução do kit no fechamento
- `kit/.claude/skills/6-Padrao de design/skills/padrao-design-sistemas/SKILL.md` — a skill de padrão
- `exemplo/LEIA.md` — uso ponta a ponta
