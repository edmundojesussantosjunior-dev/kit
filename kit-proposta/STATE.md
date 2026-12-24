# STATE — onde o projeto está agora

> Fonte única de "onde parei". Este arquivo é **reescrito** a cada checkpoint e não acumula histórico.
> O histórico fica no Diário de `PLAN.md` e em `IMPROVEMENT_LEDGER.md`.
> Teste de qualidade: uma sessão nova, lendo só este arquivo, sabe qual é a próxima ação concreta.

- **Atualizado em:** 2026-12-24 19:42
- **Sessão:** S02
- **Modo:** SIMPLES
- **Estado:** CONCLUÍDO

## Objetivo

Levar ao kit três lições da rodada do CI e do enxugamento: provar a checagem com o caso limpo e o ruim, texto de fora fora do script de CI e comparação regra a regra ao encurtar.

## Onde parei

- **Etapa ou fase atual:** C40 verificado
- **Iteração:** —
- **Execução no Ledger:** —
- **Última coisa concluída *e verificada*:** três lições no kit; checar_estado e os dois testes OK

## Próxima ação

Nenhuma pendente no kit. Próximo uso: copiar `kit/` para um projeto novo e rodar `python tools/iniciar_projeto.py`; nele, medir o efeito real do kit.

## Em andamento (pode estar incompleto)

| Item | Responsável (tipo + ID + sessão) | Arquivos / worktree / branch | Desde | O que se sabe |
|---|---|---|---|---|
| — | — | — | — | — |

## Aguardando o usuário

Nada.

## Bloqueios e riscos ativos

- Skills na conta do usuário: só 3 das 6 aparecem (faltam depurar-falha, proteger-sistema e padrao-design-sistemas), e o conteúdo das instaladas não foi conferido (leitura da pasta de plugins bloqueada).

## Não confiar sem checar

- As três lições entraram depois da `v2.4`, que não as contém; confira o envio com `git status -sb`.
- Até a `v2.4`, o commit `ac65a76` está em origin/main. Hook de pre-commit instalado na oficina.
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
