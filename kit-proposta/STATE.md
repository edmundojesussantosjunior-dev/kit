# STATE — onde o projeto está agora

> Fonte única de "onde parei". Este arquivo é **reescrito** a cada checkpoint e não acumula histórico.
> O histórico fica no Diário de `PLAN.md` e em `IMPROVEMENT_LEDGER.md`.
> Teste de qualidade: uma sessão nova, lendo só este arquivo, sabe qual é a próxima ação concreta.

- **Atualizado em:** 2026-12-25 19:50
- **Sessão:** S03
- **Modo:** SIMPLES
- **Estado:** CONCLUÍDO

## Objetivo

Justificar o kit inteiro num sistema real: usar as 10 skills no Estoque, levantar onde concordam ou falham e levar a correção a `kit/`.

## Onde parei

- **Etapa ou fase atual:** concordância das 10 skills levantada em uso real (S06 do Estoque); padrão de design cobrado por checador
- **Iteração:** —
- **Execução no Ledger:** —
- **Última coisa concluída *e verificada*:** C48: `medição/CONCORDANCIA.md`, suítes 46 e 47 OK

## Próxima ação

Nenhuma sem o usuário: homologar o Estoque (`medição/2 multi/HOMOLOGACAO.md`), conferir as divergências de design (D20 do Estoque) e pedir push e tag.

## Em andamento (pode estar incompleto)

| Item | Responsável (tipo + ID + sessão) | Arquivos / worktree / branch | Desde | O que se sabe |
|---|---|---|---|---|
| — | — | — | — | — |

## Aguardando o usuário

- Homologação do Estoque e premissas D13, D14 e D20 de lá.
- Push e tag, se quiser.

## Bloqueios e riscos ativos

- Skills na conta do usuário: só 3 das 10 aparecem (planejar, executar e verificar), e o conteúdo das instaladas não foi conferido (leitura da pasta de plugins bloqueada).

## Não confiar sem checar

- No commit `626f505`, só local: sem push e sem tag; a `v2.9` publicada não tem estas mudanças.
- A regra `padrao-de-tela` só foi usada no Estoque, e prova que a peça existe, não que ficou bonita.
- Peças do padrão foram listadas por quem escreveu a regra; nenhum outro agente comparou com o texto das seções.
- Skills de dados e publicação: usadas num sistema só, com SQLite.
- Protocolos por área: ainda não usados num projeto novo.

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
