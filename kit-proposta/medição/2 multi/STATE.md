# STATE — onde o projeto está agora

> Fonte única de "onde parei". Este arquivo é **reescrito** a cada checkpoint e não acumula histórico.
> O histórico fica no Diário de `PLAN.md` e em `IMPROVEMENT_LEDGER.md`.
> Teste de qualidade: uma sessão nova, lendo só este arquivo, sabe qual é a próxima ação concreta.

- **Atualizado em:** 2026-12-25 20:48
- **Sessão:** S06
- **Modo:** MULTIAGENTE
- **Estado:** AGUARDANDO_USUÁRIO

## Objetivo

Evoluir o Estoque o suficiente para justificar todo o kit, usando as 10 skills, e levantar onde elas concordam ou falham. Subagentes: DeepSeek gratuito, Qoder, claude-omni e Nemotron gratuito, um de cada por onda; repasse só com erro.

## Onde parei

- **Etapa ou fase atual:** S06 fechada; etapas 13 a 30 feitas
- **Iteração:** 1
- **Execução no Ledger:** RUN-20261225-evolucao
- **Última coisa concluída *e verificada*:** ordenação em Produtos (D21), com 232 testes; premissas confirmadas pelo usuário

## Próxima ação

Ordem combinada com o usuário: (1) homologação pelo usuário (`HOMOLOGACAO.md`, C12); (2) push dos commits e conferir o CI; (3) por último, o seletor de tema no padrão: dentro do menu da pessoa, que abre para cima pelo avatar, com Sistema, Claro e Escuro e um check na opção atual (`SKILL.md` §6). Hoje é um select solto no rodapé do menu.

## Em andamento (pode estar incompleto)

Nada.

## Aguardando o usuário

- Homologar as telas pelo `HOMOLOGACAO.md` (C12).
- Depois dela, o push e o ajuste do tema seguem nessa ordem.

## Bloqueios e riscos ativos

Nada.

## Não confiar sem checar

- No commit `626f505`, só local: sem push e sem tag; a `v2.9` publicada não tem estas mudanças.
- A trava FR13 prova que a peça existe no arquivo, não que ficou igual ao padrão.
- O ensaio de publicação foi feito por quem escreveu o manual.
- Celular real, leitor de tela, Linux e macOS não foram testados.

## Arquivos do projeto

- `protocolos/backend.md` — regras de negócio e camadas
- `protocolos/banco.md` — SQLite, migrações e tabelas
- `protocolos/api.md` — rotas, erros e status
- `protocolos/seguranca.md` — valores e abusos
- `protocolos/front.md` — telas
- `PLAN.md` — objetivo, critérios, decisões, etapas e diário
- `IMPROVEMENT_LEDGER.md` — findings
- `CONSTRAINTS.md` — régua
