# STATE — onde o projeto está agora

> Fonte única de "onde parei". Este arquivo é **reescrito** a cada checkpoint e não acumula histórico.
> O histórico fica no Diário de `PLAN.md` e em `IMPROVEMENT_LEDGER.md`.
> Teste de qualidade: uma sessão nova, lendo só este arquivo, sabe qual é a próxima ação concreta.

- **Atualizado em:** 2026-12-24 17:53
- **Sessão:** S02
- **Modo:** SIMPLES
- **Estado:** EXECUTANDO

## Objetivo

Quarta revisão: kit mais leve (AGENTS e skill de design), CI de exemplo e instalador de skills por ferramenta.

## Onde parei

- **Etapa ou fase atual:** C34–C37 verificados
- **Iteração:** —
- **Execução no Ledger:** —
- **Última coisa concluída *e verificada*:** teste_checar_estado 35/35 e revisão independente do AGENTS

## Próxima ação

Checador de regra duplicada entre arquivos do kit, com testes.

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
- Plugins instalados a partir do caminho antigo das skills nunca foram conferidos (leitura bloqueada).
- Teto do AGENTS.md subiu para 24 mil (D11).

## Arquivos do projeto

- `PLAN.md` — objetivo, critérios, decisões, etapas e diário
- `CONSTRAINTS.md` — régua de qualidade: piso, limites e exceções
- `kit/AGENTS.md` — regras do kit (o pacote)
- `kit/tools/instalar_hook.py` — instala o hook de pre-commit
- `kit/tools/iniciar_projeto.py` — cria os arquivos de controle de um projeto novo
- `kit/tools/instalar_skills.py` — copia as skills para as pastas de cada ferramenta
- `kit/templates/ci-github.yml` — CI de exemplo
- `exemplo/LEIA.md` — uso ponta a ponta
