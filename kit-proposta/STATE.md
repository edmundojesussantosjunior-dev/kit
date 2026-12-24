# STATE — onde o projeto está agora

> Fonte única de "onde parei". Este arquivo é **reescrito** a cada checkpoint e não acumula histórico.
> O histórico fica no Diário de `PLAN.md` e em `IMPROVEMENT_LEDGER.md`.
> Teste de qualidade: uma sessão nova, lendo só este arquivo, sabe qual é a próxima ação concreta.

- **Atualizado em:** 2026-12-24 18:21
- **Sessão:** S02
- **Modo:** SIMPLES
- **Estado:** CONCLUÍDO

## Objetivo

Quarta revisão: kit mais leve (AGENTS e skill de design), CI de exemplo, instalador de skills por ferramenta e aviso de regra duplicada; CI ligado neste repositório e versão `v2.4`.

## Onde parei

- **Etapa ou fase atual:** C34–C39 verificados
- **Iteração:** —
- **Execução no Ledger:** —
- **Última coisa concluída *e verificada*:** teste_checar_estado 40/40, teste_checar_mudancas 40/40 e revisão independente do AGENTS

## Próxima ação

Nenhuma pendente no kit. Próximo uso: copiar `kit/` para um projeto novo e rodar `python tools/iniciar_projeto.py`; nele, medir o efeito real do kit.

## Em andamento (pode estar incompleto)

| Item | Responsável (tipo + ID + sessão) | Arquivos / worktree / branch | Desde | O que se sabe |
|---|---|---|---|---|
| — | — | — | — | — |

## Aguardando o usuário

Nada.

## Bloqueios e riscos ativos

- Plugins instalados a partir de `kit-proposta/.claude/skills` não foram conferidos (leitura da pasta de plugins bloqueada).

## Não confiar sem checar

- Quarta revisão commitada e enviada ao GitHub (origin/main). Hook de pre-commit instalado na oficina.
- CI visto verde no commit 4e4e980; o caminho de PR só foi provado num clone, nunca com um PR aberto.
- A tag `v2.4` marca o commit que aponta o README para ela; confira com `git ls-remote --tags origin`.
- Teto do AGENTS.md subiu para 24 mil (D11).

## Arquivos do projeto

- `PLAN.md` — objetivo, critérios, decisões, etapas e diário
- `CONSTRAINTS.md` — régua de qualidade: piso, limites e exceções
- `kit/AGENTS.md` — regras do kit (o pacote)
- `kit/tools/instalar_hook.py` — instala o hook de pre-commit
- `kit/tools/iniciar_projeto.py` — cria os arquivos de controle de um projeto novo
- `kit/tools/instalar_skills.py` — copia as skills para as pastas de cada ferramenta
- `kit/templates/ci-github.yml` — CI de exemplo
- `../.github/workflows/kit.yml` — o CI deste repositório
- `exemplo/LEIA.md` — uso ponta a ponta
