# Gastos

Controle de gastos pessoais no terminal, em TypeScript. Precisa só do Node 24 ou mais novo; nada para compilar.

```powershell
node src/cli.ts adicionar 12,50 mercado "pão e leite"
```

```powershell
node src/cli.ts resumo
```

| Comando | O que faz |
|---|---|
| `adicionar <valor> <categoria> ["descrição"] [--data AAAA-MM-DD]` | lança um gasto; sem data, hoje |
| `corrigir <número> [--valor] [--categoria] [--descricao] [--data]` | muda só o que você informar |
| `apagar <número>` | tira o gasto e mostra o que saiu; não dá para desfazer |
| `listar [--mes AAAA-MM]` | por data, com total |
| `resumo [--mes AAAA-MM]` | por categoria, do maior para o menor; sem mês, o atual |
| `limite [<categoria> <valor ou nenhum>]` | limite por mês; avisa acima de 80% e quando passa, sem impedir |
| `exportar <arquivo.csv> [--mes AAAA-MM]` | abre direto na planilha; não sobrescreve arquivo |

- **Valor:** vírgula nos centavos (`12,50`, `1.234,56`). `12.50` é recusado, porque ponto é separador de milhar.
- **Dados:** ficam em `gastos.json`, na pasta de onde você chama, ou no caminho da variável `GASTOS_ARQUIVO`. O arquivo tem os seus gastos: não o publique (já está no `.gitignore`).
- **Vários comandos ao mesmo tempo:** cada um espera o outro terminar.

## Desenvolver

```powershell
npm ci
```

```powershell
npm test
```

```powershell
npm run tipos
```

Feito com o kit no modo simples; plano, critérios e diário em `PLAN.md`.
