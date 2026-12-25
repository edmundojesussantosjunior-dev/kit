# STATE — onde o projeto está agora

> Fonte única de "onde parei". Este arquivo é **reescrito** a cada checkpoint e não acumula histórico.
> O histórico fica no Diário de `PLAN.md` e em `IMPROVEMENT_LEDGER.md`.
> Teste de qualidade: uma sessão nova, lendo só este arquivo, sabe qual é a próxima ação concreta.

- **Atualizado em:** 2026-12-25 18:04
- **Sessão:** S02
- **Modo:** SIMPLES
- **Estado:** CONCLUÍDO

## Objetivo

Medir o kit em uso real: dois sistemas em TypeScript em `medição/`, um no modo simples e um no multiagente, em sprints, com a lição de cada sprint levada a `kit/`.

## Onde parei

- **Etapa ou fase atual:** medição encerrada (C41 a C44), skill `testar-sistema` e protocolos por área criados, versão `v2.8` pedida pelo usuário
- **Iteração:** —
- **Execução no Ledger:** —
- **Última coisa concluída *e verificada*:** modelos em `kit/templates/protocolos/` (C46)

## Próxima ação

Nenhuma sem o usuário. A versão atual é a tag `v2.8`; o plano é usá-la no próximo projeto antes de criar a skill de publicar e operar.

## Em andamento (pode estar incompleto)

| Item | Responsável (tipo + ID + sessão) | Arquivos / worktree / branch | Desde | O que se sabe |
|---|---|---|---|---|
| — | — | — | — | — |

## Aguardando o usuário

- Se quer fechar a última lacuna principal: skill de publicar e operar.

## Bloqueios e riscos ativos

- Skills na conta do usuário: só 3 das 7 aparecem (faltam testar-sistema, depurar-falha, proteger-sistema e padrao-design-sistemas), e o conteúdo das instaladas não foi conferido (leitura da pasta de plugins bloqueada).

## Não confiar sem checar

- Lição dos casos de falha em `kit/templates/delegation-prompts.md`: entrou na `v2.7` e ainda não foi usada numa delegação.
- Protocolos por área: nasceram num sistema só, com SQLite, e os modelos ainda não foram usados.
- Skill `testar-sistema`: ainda não usada num projeto, e a comparação das regras movidas não teve outro agente.
- O Qoder foi medido só em ajustes pequenos.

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
