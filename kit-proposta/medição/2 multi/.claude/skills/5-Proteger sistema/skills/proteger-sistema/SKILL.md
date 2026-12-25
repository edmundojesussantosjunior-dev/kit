---
name: "proteger-sistema"
description: "Use ao planejar, escrever ou revisar código que recebe dados de fora (formulário, API, upload, webhook, URL), tem login, sessão ou permissões, guarda dados pessoais, senhas ou pagamentos, apaga ou move arquivos, instala dependências ou chama um modelo de IA. Use também quando pedirem revisão de segurança ou LGPD."
---

# /proteger-sistema — Segurança desde o plano

Encontra por onde o sistema pode ser abusado e fecha essas entradas. A regra central: **todo dado que vem de fora é suspeito até ser validado, e toda permissão é conferida no servidor.**

Serve para três momentos: no plano (Passo 1), ao escrever (Passo 2) e na revisão (Passo 3).

## Quando usar

- Entrada de fora: formulário, API, upload, webhook, importação, endereço informado pelo usuário
- Login, sessão, papéis e permissões
- Dados pessoais, senhas, pagamentos
- Apagar, mover ou sobrescrever arquivos cujo caminho vem de um dado
- Dependência nova, ou recurso que chama um modelo de IA

**Não usar quando:**
- A mudança não toca nada disso (texto, estilo, cálculo interno) → basta a régua de `CONSTRAINTS.md`

**Teste ataques só no próprio sistema do usuário**, em cópia de teste com dados fictícios. Nunca em produção nem em sistema de terceiros.

## Passo 1 — Pensar como quem ataca

Antes do código, responda em poucas linhas:

1. **Por onde entra dado de fora?** Liste cada entrada. O que conta é quem *escreveu* o valor, não por onde ele chegou: nome de arquivo e resposta de outro sistema também são entrada.
2. **O que vale a pena roubar ou estragar?** Senhas, dados pessoais, dinheiro, ações de administrador.
3. **Como eu abusaria disto?** Para cada entrada: fingir ser outra pessoa, alterar um dado, negar que fez, ver o que não devia, derrubar o serviço, ganhar permissão.

Cada abuso plausível vira um critério com teste em `PLAN.md` §2 ("usuário A não consegue abrir o pedido do usuário B") ou um risco em §5.

**Faça sem perguntar:** se o pedido já manda criar o login, o upload ou a rota, os controles do Passo 2 que os protegem fazem parte dele, mesmo que ninguém os cite. Implemente com um valor usual, teste e diga no relatório qual valor usou. Controle que só aparece como aviso continua sendo brecha aberta.

**Pergunte ao usuário antes de:** mudar login ou permissões que já existem; guardar um tipo novo de dado pessoal ou de pagamento; mandar dados a um serviço externo; liberar acesso de outros sites (CORS); aceitar upload que o pedido não prevê; afrouxar limite de tentativas.

## Passo 2 — Fechar as entradas

Use só as linhas que a mudança toca. Prefira o recurso pronto do framework a um controle escrito à mão.

| Onde | O que precisa ser verdade |
| --- | --- |
| Entrada de dados | Validada no servidor por formato, tamanho e valores permitidos. Validação na tela é conforto, não proteção |
| Banco e comandos | Consulta com parâmetros; nunca texto do usuário colado em SQL, comando de sistema, script de CI ou `eval` |
| Tela | Texto do usuário sai pelo escape automático do framework; nada de HTML cru sem limpeza. Em terminal e log, tire antes quebra de linha e caractere de controle: eles forjam uma linha falsa. Em CSV exportado, ponha apóstrofo antes de texto que começa com `=`, `+`, `-` ou `@`: a planilha o executaria como fórmula |
| Permissão | Toda rota confere **quem é** e **se pode mexer neste registro**, no servidor |
| Senha | Guardada com argon2id, scrypt ou bcrypt, por biblioteca conhecida; nunca em texto nem com hash simples |
| Sessão | Cookie `httpOnly`, `secure` e `sameSite`, com validade; nada de token em `localStorage` |
| Login | Limite de tentativas por conta e origem (valor usual: 10 erros em 15 minutos, depois `429`), com a tentativa contada **antes** de conferir a senha; usuário inexistente e senha errada têm a mesma mensagem e o mesmo cálculo de senha, para o tempo não revelar quem tem conta. O limite vale em todo lugar que confere senha, como a troca de senha, com contagem própria para não travar a entrada. Quem esquece a senha precisa de um caminho de volta ao mesmo acesso, inclusive o único admin |
| Conferir e depois gravar | Entre a checagem (limite, cadastro repetido, permissão) e a gravação, nenhuma espera (`await`, consulta, arquivo). Se houver, confira de novo logo antes de gravar. Teste com requisições ao mesmo tempo |
| Tela aberta antes | Edição que grava o registro inteiro exige a versão que a pessoa leu e recusa a antiga. Sem isso, quem salva só o nome devolve o acesso que outro admin acabou de cortar |
| Upload | Tipo permitido, tamanho máximo, nome gerado pelo sistema, guardado fora da pasta pública |
| Endereço informado pelo usuário | Só destinos permitidos; bloqueie rede interna e redirecionamento |
| Apagar ou mover arquivo | Resolva o caminho real, confirme que está **dentro** da pasta permitida e que não é a própria pasta. Na dúvida, recuse |
| Erro | Mensagem genérica para o usuário; detalhe só no log, sem senha, token nem dado pessoal. Se a checagem falhar, negue |
| Segredo | Vem do ambiente; `.env` no `.gitignore`, `.env.example` só com valores fictícios |
| Dependência | Confira nome exato, manutenção e necessidade; versão travada no arquivo de lock. Instalar exige pedido do usuário |
| Modelo de IA | A resposta é dado de fora: valide antes de usar em banco, comando ou tela. Permissão fica no código, não no prompt; nada de segredo no contexto |

**Dados pessoais (LGPD):** colete só o que tem finalidade definida, saiba onde cada dado fica (inclusive em backup, log e serviço de terceiros), defina por quanto tempo guarda e garanta que dá para corrigir, exportar e apagar. Dado que não foi coletado não vaza. Dúvida jurídica vai para o usuário; não a decida.

### Exemplo: o erro que mais escapa

```ts
// Errado: confere o login, mas não o dono. Trocar o número na URL mostra o pedido de outra pessoa.
const pedido = await pedidos.buscar({ id: req.params.id });

// Certo: o dono vem da sessão, nunca da requisição. Pedido alheio responde igual a pedido inexistente.
const pedido = await pedidos.buscar({ id: req.params.id, donoId: sessao.usuarioId });
if (!pedido) return res.status(404).end();
```

O teste que prova: entrar como A, pedir o registro de B e receber 404.

## Passo 3 — Revisar

Percorra cada entrada do Passo 1 até onde o dado é usado e tente o abuso de verdade, na cópia de teste. Ler o código não basta.

Procure segredos. Estes comandos mostram **só o nome dos arquivos**, nunca o valor, e servem no PowerShell e no bash:

```
git grep --untracked -lIE '(BEGIN [A-Z ]*PRIVATE KEY|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{36}|sk-[A-Za-z0-9_-]{20,}|://[^/:@ ]+:[^/@ ]+@)'
git grep --untracked -liIE '(senha|password|passwd|secret|token|api_?key)[[:punct:]]* *[:=] *[[:punct:]][^[:space:]]{8,}'
git ls-files '*.env' '*.env.*' '*.pem' '*.key'
```

Abra cada arquivo listado e decida se é segredo real ou exemplo. Lista vazia não prova que não há segredo: os comandos pegam os formatos comuns e não olham o histórico do git.

**Segredo que já foi enviado a um repositório remoto está comprometido.** Apagar a linha não resolve. Avise o usuário na hora, para ele trocar a credencial primeiro; limpar o histórico vem depois e só com pedido dele. No relatório, cite o local, nunca o valor.

Se o gerenciador de pacotes do projeto já tiver auditoria (`npm audit`, por exemplo), rode-a. Veja se a falha alcança o uso real antes de atualizar, e não use correção forçada (`--force`). Auditoria limpa só diz que não há falha *conhecida*.

### Como relatar

Para cada achado: **local** (`arquivo:linha`), **como se explora** (passos), **o que se perde**, **menor correção** e **gravidade**:

- `CRITICAL`: qualquer pessoa acessa, altera ou apaga dados dos outros, ou há segredo exposto
- `HIGH`: o mesmo, mas exige conta ou condição comum
- `MEDIUM`: exige condição rara ou o dano é limitado
- `LOW`: reforço de proteção, sem exploração conhecida

Sem caminho de exploração, não é achado, é sugestão: diga isso.

## Atalhos que abrem brecha

| O que passa pela cabeça | Por que não vale |
| --- | --- |
| "É só um sistema interno" | Conta interna também é roubada, e dado pessoal continua sendo dado pessoal |
| "Depois eu coloco segurança" | Permissão e exclusão de dados dependem do desenho; depois custa mais |
| "O botão nem aparece para esse usuário" | Quem ataca chama a rota direto. Confira no servidor |
| "O framework já cuida" | Cuida quando é usado do jeito certo. Confira que ninguém desligou |
| "É só um protótipo" | Com dado real, já é produção |

## Registro

Se o projeto tiver `PLAN.md` e `STATE.md`: decisões de segurança vão para `PLAN.md` §3, riscos aceitos pelo usuário para §5 e o que não foi testado para `STATE.md`. A regra P5 de `CONSTRAINTS.md` (nenhum segredo no código) vale para toda mudança.

Se você é um subagente em um protocolo multiagente, não edite esses arquivos: devolva essas informações no relatório.

## Ao terminar

Diga o que foi testado, como, e **o que ficou de fora**. Nunca declare um sistema "seguro": declare o que foi verificado. Sistema com pagamento, dado de saúde ou muitos usuários merece revisão de um especialista; diga isso ao usuário.

## O que a prática mostrou

Uma linha por aprendizado provado em uso, no máximo 10. É atualizada a cada encerramento de sessão (passo 4 de "Fim da sessão" em `AGENTS.md`).

- **Item que pertence a outro** (arquivo de um registro, linha de um pedido): a rota conferia só o login, e qualquer conta lia e apagava itens alheios. Suba do item até o dono e confira o acesso em **todas** as rotas dele, inclusive enviar e apagar.
- **Link informado pelo usuário:** escapar o texto não impede `javascript:` de rodar no clique. Aceite só `http` e `https`.
- **Brecha vista e não fechada:** o controle que faltava foi citado no relatório e entregue aberto. Se ele protege algo que você está criando, feche antes de entregar.
- **Limite que só vale para requisições em fila:** os testes, uma requisição por vez, passavam; 40 senhas erradas ao mesmo tempo eram todas conferidas, e o mesmo e-mail virava várias contas. O cálculo da senha ficava entre a checagem e a gravação. Teste todo limite e todo "já existe" com requisições simultâneas.
- **Cadastro que aceita o que o login recusa:** senha com espaço nas pontas, ou só de espaços, criava uma conta em que ninguém entrava. A mesma regra vale nos dois, e a senha nunca é aparada.
- **Duas contas no mesmo navegador:** as abas dividem o cookie. A aba antiga mostrava uma pessoa e gravava na conta da outra. Entrar ou sair numa aba precisa atualizar as demais.
- **Nome de arquivo no cabeçalho de download:** tirar aspas e quebras de linha fechava a injeção, mas um emoji no nome derrubava o download com erro 500. Use `filename*=UTF-8''` com o nome codificado e teste com acento, emoji e aspas.
- **Texto de fora em script de CI:** o nome de um branch entrava direto no comando (`${{ … }}` dentro de `run:`), onde um nome com `$(…)` seria executado. Branch de origem, título e mensagem de commit são escritos por quem abre o PR: passe-os por variável de ambiente, use-a entre aspas e dê ao job só a permissão de que ele precisa.
- **Limite de tamanho do envio:** responder "grande demais" com o envio em curso derrubava a conexão em 13 de 80 vezes, e a pessoa não via a mensagem. Passado o limite, descarte o que chega, responda no fim e dê prazo ao envio. Teste a memória usada, não só o status: guardar 300 MB e responder 413 passava em todos os testes. Limite também a quantidade: 64 KB em pedaços de 1 byte, abaixo do limite, viravam 65 mil objetos e derrubavam o servidor sem login; copie para um bloco só.

<!-- Adaptado de "security-and-hardening", de addyosmani/agent-skills (licença MIT, © 2025 Addy Osmani). -->
