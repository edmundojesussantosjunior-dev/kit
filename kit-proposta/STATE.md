# STATE — onde o projeto está agora

> Fonte única de "onde parei". Este arquivo é **reescrito** a cada checkpoint e não acumula histórico.
> O histórico fica no Diário de `PLAN.md` e em `IMPROVEMENT_LEDGER.md`.
> Teste de qualidade: uma sessão nova, lendo só este arquivo, sabe qual é a próxima ação concreta.

- **Atualizado em:** 2026-12-25 03:10
- **Sessão:** S02
- **Modo:** SIMPLES
- **Estado:** CONCLUÍDO

## Objetivo

Medir o kit em uso real: dois sistemas em TypeScript em `medição/`, um no modo simples e um no multiagente, em sprints, com a lição de cada sprint levada a `kit/`.

## Onde parei

- **Etapa ou fase atual:** medição encerrada (C41 a C44)
- **Iteração:** —
- **Execução no Ledger:** —
- **Última coisa concluída *e verificada*:** sprint 4 de `medição/2 multi`, conclusões e custo em `medição/LEIA.md`

## Próxima ação

Nenhuma sem o usuário. No kit, falta o checador acusar autor igual a executor no Ledger. Recomendada: mandar IMP-036 a IMP-038 de `medição/2 multi` a outro modelo (Qoder, claude-omni ou opencode), com revisão independente, e comparar defeitos e custo com `medição/LEIA.md`.

## Em andamento (pode estar incompleto)

| Item | Responsável (tipo + ID + sessão) | Arquivos / worktree / branch | Desde | O que se sabe |
|---|---|---|---|---|
| — | — | — | — | — |

## Aguardando o usuário

- Commit da medição e das mudanças do kit (e versão nova, se quiser).
- Se IMP-036 a IMP-038 vão para o Qoder (a memória do agente diz como chamá-lo).

## Bloqueios e riscos ativos

- Skills na conta do usuário: só 3 das 6 aparecem (faltam depurar-falha, proteger-sistema e padrao-design-sistemas), e o conteúdo das instaladas não foi conferido (leitura da pasta de plugins bloqueada).

## Não confiar sem checar

- Sem commit: `medição/` e o que as sprints mudarem em `kit/`, `PLAN.md` e `STATE.md`.
- O CI em PR só foi provado num clone, nunca com um PR aberto.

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
