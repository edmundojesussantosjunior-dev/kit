# PLAN — Formatar CPF (exemplo do kit)

- **Criado em:** 2026-12-24
- **Atualizado em:** 2026-12-24

> As seções são atualizadas no lugar, exceto o **Diário**, que só recebe acréscimos (a entrada mais recente fica no fim).

## 1. Pedido e objetivo

- **Pedido literal:** "uma função que recebe um CPF e devolve no formato 000.000.000-00; entrada inválida tem que dar erro claro".
- **Objetivo por trás:** padronizar CPFs antes de gravar no cadastro.
- **Definição de pronto:** `formatar_cpf` em `cpf.py`, com testes passando.
- **Restrições:** só biblioteca padrão; nada instalado.
- **Fora de escopo:** validar os dígitos verificadores (D2).

## 2. Critérios de aceitação

| ID | Critério | Como verificar | Status | Evidência |
|---|---|---|---|---|
| C1 | 11 dígitos, com ou sem pontuação, saem como 000.000.000-00 | `python teste_cpf.py` | ATENDIDO | test_so_digitos e test_ja_formatado passam |
| C2 | Menos de 11 dígitos, letras ou valor que não é texto dão `ValueError` | `python teste_cpf.py` | ATENDIDO | 3 testes de recusa passam |

## 3. Decisões e premissas

| ID | Decisão ou premissa | Por quê | Quem decidiu | Data | Reversível? |
|---|---|---|---|---|---|
| D1 | Aceitar ponto, hífen e espaço na entrada; recusar qualquer outro caractere | CPF colado de planilha vem formatado; letra indica dado errado | sessão (premissa) | 2026-12-24 | sim |
| D2 | Não conferir dígitos verificadores | não foi pedido; vira pergunta ao usuário | sessão (premissa) | 2026-12-24 | sim |

## 4. Etapas (micro-tarefas)

| # | Etapa | Arquivos permitidos | Verificar | Depende de | Paralelo? | Status | Responsável | Evidência / onde |
|---|---|---|---|---|---|---|---|---|
| 1 | Testes a partir dos critérios (falham antes do código) | `teste_cpf.py` | teste roda e falha por falta de `cpf.py` | — | não | VERIFICADA | sessão | sem `cpf.py`: ModuleNotFoundError (rodado) |
| 2 | Função `formatar_cpf` | `cpf.py` | `python teste_cpf.py` | 1 | não | VERIFICADA | sessão | 5 testes OK |
| 3 | Verificação final contra os critérios da §2 | — | C1 e C2 ATENDIDO; `checar_mudancas` OK | todas | não | VERIFICADA | sessão | ver Diário |

## 5. Riscos

| Risco | Irreversível? | Mitigação |
|---|---|---|
| CPF é dado pessoal: aparecer em log ou mensagem de erro | não | a mensagem de erro não repete a entrada |

## 6. Entregas

- **O que:** `formatar_cpf(texto)` em `cpf.py`.
- **Como usar:** `from cpf import formatar_cpf; formatar_cpf("12345678901")` → `"123.456.789-01"`.
- **Verificado:** `python teste_cpf.py` (5 testes OK).
- **Não verificado:** dígitos verificadores (fora de escopo, D2).

## Diário de sessões

### 2026-12-24 — S01

- **Feito:** plano, testes antes do código, função e entrega.
- **Verificado:** C1 e C2 com `python teste_cpf.py`.
- **Decidido:** D1 e D2 (premissas registradas, uma vira pergunta).
- **Ficou para a próxima:** o usuário decide sobre os dígitos verificadores.
