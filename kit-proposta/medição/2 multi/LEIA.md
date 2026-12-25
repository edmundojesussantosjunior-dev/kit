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
| Ver produtos e histórico, registrar entrada e saída | sim | sim |
| Estornar | só o que ele registrou | qualquer um |
| Criar, editar e arquivar produto | não | sim |
| Cuidar de pessoas | não | sim |

Movimento não se edita nem se apaga: o erro se corrige com **Estornar**, e os dois ficam no histórico. Produto só se arquiva com saldo 0. O sistema nunca fica sem um admin ativo.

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

Para voltar uma cópia: encerre o sistema (Ctrl+C), tire da pasta `estoque.db`, `estoque.db-wal` e `estoque.db-shm` (guarde-os até conferir), ponha a cópia no lugar com o nome `estoque.db` e inicie de novo.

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

Os valores valem até fechar a janela. Com `BANCO` trocado, use o mesmo valor em `criar-admin`, `nova-senha` e `copia`.

O sistema só atende **esta máquina**. Para usar em rede, ele precisa de um servidor com HTTPS na frente e de um ajuste no endereço de quem pede; leia SG10 em `protocolos/seguranca.md` antes.

## Desenvolver

```powershell
npm.cmd test
```

```powershell
npm.cmd run tipos
```

As regras de cada parte estão em `protocolos/` (backend, banco, api, front e segurança) e o visual em `DESIGN.md`. A tela é lida ao iniciar: mudou algo em `web/`, inicie de novo.
