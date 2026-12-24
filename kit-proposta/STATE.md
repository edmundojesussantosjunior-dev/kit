# STATE — onde o projeto está agora

> Fonte única de "onde parei". Este arquivo é **reescrito** a cada checkpoint e não acumula histórico.
> O histórico fica no Diário de `PLAN.md` e em `IMPROVEMENT_LEDGER.md`.
> Teste de qualidade: uma sessão nova, lendo só este arquivo, sabe qual é a próxima ação concreta.

- **Atualizado em:** 2026-12-24 18:19
- **Sessão:** S02
- **Modo:** SIMPLES
- **Estado:** EXECUTANDO

## Objetivo

Quarta revisão: kit mais leve (AGENTS e skill de design), CI de exemplo, instalador de skills por ferramenta e aviso de regra duplicada.

## Onde parei

- **Etapa ou fase atual:** C34–C38 verificados
- **Iteração:** —
- **Execução no Ledger:** —
- **Última coisa concluída *e verificada*:** teste_checar_estado 40/40, teste_checar_mudancas 40/40 e revisão independente do AGENTS

## Próxima ação

Ver o CI (`.github/workflows/kit.yml`, na raiz do repositório) rodar no GitHub Actions; corrigir o que ele acusar; com ele verde, criar a tag `v2.4`.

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
- CI ligado neste repositório, resultado no GitHub Actions ainda não visto.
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
