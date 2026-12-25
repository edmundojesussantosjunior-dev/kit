# Protocolo de segurança

O método e os controles gerais estão na skill `proteger-sistema`; aqui ficam os valores deste sistema. Toda entrega que toca uma linha desta tabela tenta o abuso, não só lê o código.

| ID | Regra | Como verificar |
|---|---|---|
| SG1 | Senha com `scrypt` (N=32768, r=8, p=1, sal de 16 bytes, 32 bytes), parâmetros guardados junto; comparação com `timingSafeEqual` | teste do formato e de duas senhas iguais com hash diferente |
| SG2 | Login: 10 erros em 15 minutos por conta **e** 50 por origem → 429. A tentativa é contada **antes** de conferir a senha; login certo limpa a conta. Trocar a senha tem limite próprio, por pessoa: 10 senhas atuais erradas em 15 minutos, sem travar a entrada dela | 40 pedidos simultâneos com senha errada: no máximo 10 conferidos |
| SG3 | Conta inexistente, inativa e senha errada: mesma mensagem, mesmo status e mesmo cálculo de `scrypt` | teste de resposta e de tempo |
| SG4 | Sessão: 32 bytes aleatórios; o banco guarda só o SHA-256; vale 12 horas; morre ao sair, trocar a senha (as outras), inativar ou mudar o papel da pessoa. Sessão vencida é apagada quando alguém entra | teste de cada caso |
| SG5 | Cookie `sessao`: `HttpOnly; Secure; SameSite=Strict; Path=/`, com `Max-Age` | teste do cabeçalho |
| SG6 | Pedido que muda algo exige `Content-Type: application/json` (com corpo) e recusa `Origin` de outro endereço ou `Sec-Fetch-Site` diferente de `same-origin`/`none` com 403 | teste com origem falsa |
| SG7 | Permissão conferida no servidor em toda rota; estorno confere o dono do movimento | operador tenta cada rota de admin e estorna o de outro |
| SG8 | Cabeçalhos em toda resposta do sistema (pedido que nem é HTTP válido, ou que não termina em 5 minutos, recebe 400, 408 ou 431 do próprio Node, sem conteúdo): `Content-Security-Policy: default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer` | teste |
| SG9 | Arquivo da tela só de dentro de `web/`, por lista de nomes; nada de caminho vindo da URL | teste com `..`, `%2e%2e`, `\` e byte nulo |
| SG10 | Escuta só em `127.0.0.1`; expor na rede exige HTTPS na frente, o endereço real de quem pede vindo só desse proxy (sem isso, 50 erros somados travam a entrada de todos), o proxy juntando o corpo antes de repassar e limitando conexões por endereço (sem isso, uma rajada de pedaços minúsculos atrasa todas as rotas por segundos) e decisão do usuário | leitura + teste do endereço |
| SG11 | Nenhuma senha ou token em log, erro, URL ou código; o primeiro admin nasce por comando, com senha aleatória mostrada uma vez | grep + teste do log |
| SG12 | Senha esquecida: só o comando `nova-senha <usuario>`, na máquina do sistema; sem rota nem tela. Mostra uma senha aleatória uma vez, derruba as sessões da pessoa e zera o limite de tentativas dela; não reativa quem está inativo | teste |
| SG13 | Texto que vai para planilha exportada e começa com `=`, `+`, `-`, `@`, tabulação ou retorno recebe `'` na frente; número não | teste com produto chamado `=1+1` |

**Abusos que viram teste:** adivinhar senha em paralelo; usar sessão de pessoa inativada; estornar o movimento de outro; clicar duas vezes em salvar; tirar estoque em dois pedidos ao mesmo tempo; script em nome de produto; operador chamando rota de admin; inativar o último admin.
