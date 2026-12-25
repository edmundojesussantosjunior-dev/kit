# Protocolo de banco

Vale para `<src/banco/>` e para todo SQL. Banco: `<qual e versão>`.

<!-- Ao copiar: troque tudo entre <…>, apague a regra que não se aplica e este comentário. As regras nasceram num sistema com SQLite; o que é só dele está marcado. -->

| ID | Regra | Como verificar |
|---|---|---|
| BD1 | O esquema só muda por migração nova em `<onde>`; migração publicada não se edita. O banco guarda qual foi a última aplicada | teste: banco na versão anterior, com dados, migra e não perde nada |
| BD2 | Migração que falha volta inteira; onde o banco não desfaz mudança de esquema, há um passo de volta escrito. Banco de versão **mais nova** que o programa é recusado sem ser tocado | teste com migração que falha e com versão mais alta |
| BD3 | Proteções ligadas em toda conexão. SQLite: tabelas `STRICT`, `foreign_keys=ON`, `journal_mode=WAL`, `busy_timeout=5000`. Outro banco: `<fuso, isolamento, tempo-limite>` | teste lê a configuração e tenta violar |
| BD4 | O que nunca pode ser falso é `CHECK`, `UNIQUE`, `NOT NULL` ou `FOREIGN KEY` no banco, além da regra no código | teste grava direto no SQL e é recusado |
| BD5 | Registro histórico (`<tabelas>`) só entra: `UPDATE` e `DELETE` são barrados no banco | teste tenta os dois |
| BD6 | Valor sempre por parâmetro; texto nunca é colado no SQL | teste que procura texto montado em SQL; revisor lê o resto |
| BD7 | Escrita composta usa a função de transação do projeto: `<nome>`. Ela trava antes de ler o que vai mudar (SQLite: `BEGIN IMMEDIATE`) | leitura + teste de corrida com dois processos |
| BD8 | Consulta de lista usa índice com `<volume esperado>`: até `<100 ms>` cada | teste de carga sobre a consulta que o sistema executa |
| BD9 | Cópia de segurança feita com o sistema no ar, `<frequência, onde fica e por quanto tempo>`; só é dita pronta depois de conferida, e a que não passa é apagada | teste volta uma cópia e usa o sistema; outro copia uma origem estragada no meio |
| BD10 | Banco que não abre, não é o esperado ou não aceita escrita é recusado ao iniciar, em português, com o local e o que fazer, sem mostrar senha | teste por caso |

## Tabelas

<!-- Uma linha por tabela: colunas, o que é único, limites, índices e o que some junto com o quê.
Diga também como se guarda data (sugestão: UTC, num formato só) e dinheiro (centavos inteiros, nunca número quebrado). -->
