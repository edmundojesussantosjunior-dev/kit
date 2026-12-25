# Estoque

Controle de estoque para uma empresa pequena: produtos, entradas, saídas, estornos e pessoas com dois papéis. TypeScript do banco à tela, com SQLite. Precisa do Node 24 ou mais novo; em uso, nenhum pacote de fora (o TypeScript só compila a tela).

## Abrir pela primeira vez

Os comandos são para o PowerShell, na pasta do projeto. Use `npm.cmd`, e não `npm`: `npm` abre um script (`npm.ps1`), que a política padrão do Windows bloqueia.

```powershell
npm.cmd ci
```

Crie a primeira pessoa. A senha aparece uma vez só; anote.

```powershell
npm.cmd run criar-admin -- maria "Maria Souza"
```

```powershell
npm.cmd run iniciar
```

Abra `http://127.0.0.1:3210` e entre. As outras pessoas se cadastram em **Usuários**.

## Quem pode o quê

| | Operador | Admin |
|---|---|---|
| Ver produtos, histórico e reposição, registrar entrada e saída | sim | sim |
| Estornar | só o que ele registrou | qualquer um |
| Criar, editar e arquivar produto | não | sim |
| Importar produtos por planilha e desfazer a importação | não | sim |
| Cuidar de pessoas | não | sim |

Movimento não se edita nem se apaga: o erro se corrige com **Estornar**, e os dois ficam no histórico. Produto só se arquiva com saldo 0. O sistema nunca fica sem um admin ativo.

## Importar produtos

Em **Importar produtos**, escolha uma planilha salva como CSV, com as colunas SKU, Nome, Unidade, Mínimo e Saldo (há um modelo em `exemplo-de-importacao.csv`). A tela confere tudo antes de gravar e mostra o motivo de cada linha recusada. Produto que já existe não muda. Desfazer tira da lista só o que ninguém mexeu depois.

## Reposição

Mostra quantos dias cada produto ainda dura, pelas saídas dos últimos 30 ou 90 dias completos, sem contar hoje nem o que foi estornado. O que acaba primeiro vem no topo. **Exportar** gera uma planilha para o Excel.

## Senha esquecida

Na máquina do sistema, com ele aberto ou não:

```powershell
npm.cmd run nova-senha -- maria
```

A senha nova aparece uma vez só. A antiga deixa de valer, as sessões abertas da pessoa caem e o bloqueio por tentativas dela acaba. Quem está inativo continua inativo.

## Cópia de segurança

Pode rodar com o sistema aberto. Não sobrescreve arquivo.

```powershell
npm.cmd run copia -- copia-de-hoje.db
```

Para saber se um banco ou uma cópia está íntegro, sem alterar nada:

```powershell
npm.cmd run conferir -- copia-de-hoje.db
```

Restaurar uma cópia, atualizar ou voltar a versão e o que fazer quando o sistema cai: `OPERACAO.md`.

O banco tem nomes, movimentos e senhas embaralhadas: não o publique. Ele e as cópias `.db` já estão no `.gitignore`.

## Ajustes

| Variável | O que muda | Padrão |
|---|---|---|
| `BANCO` | arquivo do banco | `estoque.db`, na pasta do projeto |
| `PORTA` | porta do sistema | `3210` |

```powershell
$env:PORTA = "8080"
$env:BANCO = "outro.db"
npm.cmd run iniciar
```

Os valores valem até fechar a janela. Com `BANCO` trocado, use o mesmo valor em `criar-admin`, `nova-senha`, `copia` e `conferir`.

O sistema só atende **esta máquina**. Para usar em rede, ele precisa de um servidor com HTTPS na frente e de um ajuste no endereço de quem pede; leia SG10 em `protocolos/seguranca.md` antes.

## Desenvolver

```powershell
npm.cmd test
```

```powershell
npm.cmd run tipos
```

As regras de cada parte estão em `protocolos/` (backend, banco, api, front e segurança), o visual em `DESIGN.md` e o roteiro para quem usa experimentar em `HOMOLOGACAO.md`. A tela é lida ao iniciar: mudou algo em `web/`, inicie de novo.
