#!/usr/bin/env python3
"""Testes de checar_mudancas.py. Rode ao mudar o checador: python tools/teste_checar_mudancas.py

Cada teste monta um repositório git descartável numa pasta temporária; nada toca o projeto.
"""
import os
import shutil
import subprocess
import sys
import tempfile
import unittest

AQUI = os.path.dirname(os.path.abspath(__file__))
SCRIPT = os.path.join(AQUI, "checar_mudancas.py")
MODELO = os.path.join(os.path.dirname(AQUI), "templates", "constraints.md")

LIMITES = """# CONSTRAINTS

| ID | Regra | Quem confere |
|---|---|---|
| P1 | Nenhum teste pulado | checador |

| ID | Regra | Limite | Comando | Quando roda |
|---|---|---|---|---|
| L1 | Cobertura | >= 80% | npm run cov | fim da etapa |
| L2 | Página | <= 2500 ms | npm run perf | entrega |
| L3 | Tipos | 0 erros | npm run tipos | cada mudança |

| ID | Regra | Caminho | Motivo | Autorizado por | Validade |
|---|---|---|---|---|---|
"""


class Base(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.mkdtemp(prefix="checar-mudancas-")
        self.addCleanup(shutil.rmtree, self.dir, ignore_errors=True)
        os.makedirs(os.path.join(self.dir, "tools"))
        if os.path.exists(SCRIPT):
            shutil.copy2(SCRIPT, os.path.join(self.dir, "tools"))

    def gravar(self, nome, texto):
        caminho = os.path.join(self.dir, nome)
        os.makedirs(os.path.dirname(caminho), exist_ok=True)
        with open(caminho, "w", encoding="utf-8", newline="\n") as f:
            f.write(texto)

    def git(self, *args):
        subprocess.run(["git", "-c", "user.name=x", "-c", "user.email=x@x", "-c", "core.autocrlf=false",
                        "-c", "commit.gpgsign=false", *args],
                       cwd=self.dir, check=True, capture_output=True)

    def commit(self):
        self.git("init", "-q")
        self.git("add", "-A")
        self.git("commit", "-qm", "base", "--allow-empty")

    def rodar(self, *args, cwd=None):
        r = subprocess.run([sys.executable, os.path.join(self.dir, "tools", "checar_mudancas.py"), *args],
                           cwd=cwd or self.dir, capture_output=True, encoding="utf-8")
        return r.returncode, r.stdout + r.stderr

    def acusa(self, regra, onde):
        cod, saida = self.rodar()
        self.assertIn(f"ERRO [{regra}] {onde}", saida)
        self.assertEqual(cod, 1, saida)
        return saida

    def limpo(self):
        cod, saida = self.rodar()
        self.assertNotIn("ERRO", saida)
        self.assertIn("OK:", saida)
        self.assertEqual(cod, 0, saida)
        return saida


class Codigo(Base):
    def test_mudanca_comum_passa(self):
        self.gravar("src/a.ts", "const a = 1;\n")
        self.commit()
        self.gravar("src/a.ts", "const a = 2;\n")
        self.limpo()

    def test_verificador_silenciado_em_arquivo_versionado(self):
        self.gravar("src/a.ts", "const a = 1;\nconst b = 2;\n")
        self.commit()
        self.gravar("src/a.ts", "const a = 1;\n// @ts-ignore\nconst b = 2;\n")
        self.acusa("verificador-silenciado", "src/a.ts:2")

    def test_arquivo_novo_com_acento_e_espaco_no_caminho(self):
        self.commit()
        self.gravar("src/relatório novo.py", "x = 1\nimport os  # noqa\n")
        self.acusa("verificador-silenciado", "src/relatório novo.py:2")

    def test_arquivo_versionado_com_acento_e_espaco_no_caminho(self):
        self.gravar("src/relatório novo.py", "x = 1\n")
        self.commit()
        self.gravar("src/relatório novo.py", "x = 1\nimport os  # noqa\n")
        self.acusa("verificador-silenciado", "src/relatório novo.py:2")

    def test_mudanca_ja_no_indice_tambem_conta(self):
        self.commit()
        self.gravar("src/a.ts", "// eslint-disable-next-line\n")
        self.git("add", "-A")
        self.acusa("verificador-silenciado", "src/a.ts:1")

    def test_problema_antigo_nao_e_acusado(self):
        self.gravar("src/a.ts", "// @ts-ignore\nconst a = 1;\n")
        self.commit()
        self.gravar("src/a.ts", "// @ts-ignore\nconst a = 2;\n")
        self.limpo()

    def test_teste_pulado(self):
        self.commit()
        self.gravar("src/a.test.ts", "it.skip('soma', () => {});\n")
        self.acusa("teste-pulado", "src/a.test.ts:1")

    def test_teste_exclusivo_tambem_pula_os_outros(self):
        self.commit()
        self.gravar("src/a.test.ts", "test.only('soma', () => {});\n")
        self.acusa("teste-pulado", "src/a.test.ts:1")

    def test_metodo_skip_comum_nao_e_teste_pulado(self):
        self.commit()
        self.gravar("src/lista.ts", "const r = itens.skip(10);\n")
        self.limpo()

    def test_arquivo_de_teste_apagado(self):
        self.gravar("tests/test_soma.py", "def test_a():\n    assert 1\n")
        self.commit()
        os.remove(os.path.join(self.dir, "tests", "test_soma.py"))
        self.acusa("teste-apagado", "tests/test_soma.py")

    def test_assercao_removida(self):
        self.gravar("tests/test_soma.py", "def test_a():\n    assert soma(1, 1) == 2\n    assert soma(0, 0) == 0\n")
        self.commit()
        self.gravar("tests/test_soma.py", "def test_a():\n    assert soma(1, 1) == 2\n")
        self.acusa("assercao-removida", "tests/test_soma.py")

    def test_assercao_trocada_por_outra_passa(self):
        self.gravar("tests/test_soma.py", "def test_a():\n    assert soma(1, 1) == 2\n")
        self.commit()
        self.gravar("tests/test_soma.py", "def test_a():\n    assert soma(1, 1) == 3\n")
        self.limpo()

    def test_trabalho_inacabado(self):
        for linha in ("throw new Error('Not implemented');", "try { f(); } catch (e) {}", "// TODO: terminar",
                      "raise NotImplementedError"):
            with self.subTest(linha=linha):
                self.setUp()
                self.commit()
                self.gravar("src/a.ts", linha + "\n")
                self.acusa("trabalho-inacabado", "src/a.ts:1")

    def test_except_com_pass_em_duas_linhas(self):
        self.commit()
        self.gravar("src/a.py", "try:\n    f()\nexcept Exception:\n    pass\n")
        self.acusa("trabalho-inacabado", "src/a.py:4")

    def test_palavra_todo_em_portugues_passa(self):
        self.commit()
        self.gravar("src/a.ts", "const msg = 'TODO mundo recebe';\n")
        self.limpo()

    def test_documentacao_nao_e_codigo(self):
        self.commit()
        self.gravar("docs/guia.md", "Nunca use @ts-ignore. TODO: revisar.\n")
        self.limpo()

    def test_linha_que_parece_cabecalho_de_diff(self):
        self.gravar("src/a.sql", "-- antigo\nselect 1;\n")
        self.commit()
        self.gravar("src/a.sql", "select 1;\n++ x\n-- TODO: ajustar\n")
        self.acusa("trabalho-inacabado", "src/a.sql:3")

    def test_nunca_mostra_o_conteudo_da_linha(self):
        self.commit()
        self.gravar("src/a.py", "SENHA = 'segredo-123'  # noqa\n")
        self.assertNotIn("segredo-123", self.acusa("verificador-silenciado", "src/a.py:1"))


class Limites(Base):
    def setUp(self):
        super().setUp()
        self.gravar("CONSTRAINTS.md", LIMITES)

    def mudar(self, de, para):
        self.assertIn(de, LIMITES)
        self.gravar("CONSTRAINTS.md", LIMITES.replace(de, para))

    def excecao(self, linha):
        self.gravar("CONSTRAINTS.md", LIMITES + linha + "\n")

    def test_minimo_reduzido(self):
        self.commit()
        self.mudar(">= 80%", ">= 60%")
        self.acusa("limite-afrouxado", "CONSTRAINTS.md L1")

    def test_maximo_aumentado(self):
        self.commit()
        self.mudar("<= 2500 ms", "<= 4000 ms")
        self.acusa("limite-afrouxado", "CONSTRAINTS.md L2")

    def test_oficina_com_checador_em_kit_tools(self):
        os.makedirs(os.path.join(self.dir, "kit", "tools"))
        shutil.move(os.path.join(self.dir, "tools", "checar_mudancas.py"), os.path.join(self.dir, "kit", "tools"))
        self.commit()
        self.mudar(">= 80%", ">= 60%")
        r = subprocess.run([sys.executable, os.path.join(self.dir, "kit", "tools", "checar_mudancas.py")],
                           cwd=self.dir, capture_output=True, encoding="utf-8")
        self.assertIn("ERRO [limite-afrouxado] CONSTRAINTS.md L1", r.stdout + r.stderr)

    def test_limite_apertado_passa(self):
        self.commit()
        self.mudar(">= 80%", ">= 80,5%")
        self.limpo()

    def test_limite_sem_sentido_legivel_e_acusado(self):
        self.commit()
        self.mudar("0 erros", "5 erros")
        self.acusa("limite-afrouxado", "CONSTRAINTS.md L3")

    def test_regra_removida(self):
        self.commit()
        self.mudar("| P1 | Nenhum teste pulado | checador |\n", "")
        self.acusa("regra-removida", "CONSTRAINTS.md P1")

    def test_arquivo_de_limites_apagado(self):
        self.commit()
        os.remove(os.path.join(self.dir, "CONSTRAINTS.md"))
        self.acusa("regra-removida", "CONSTRAINTS.md")

    def test_comando_trocado_gera_aviso(self):
        self.commit()
        self.mudar("npm run cov", "echo ok")
        self.assertIn("AVISO", self.limpo())

    def test_arquivo_de_limites_fora_do_git_gera_aviso(self):
        os.remove(os.path.join(self.dir, "CONSTRAINTS.md"))
        self.commit()
        self.gravar("CONSTRAINTS.md", LIMITES)
        self.assertIn("AVISO", self.limpo())

    def test_excecao_completa_vira_aviso(self):
        self.commit()
        self.gravar("legado/a.ts", "// @ts-ignore\n")
        self.excecao("| E1 | verificador-silenciado | legado/* | biblioteca sem tipos | usuário, 22/12 | 2999-01-01 |")
        saida = self.limpo()
        self.assertIn("legado/a.ts:1", saida)
        self.assertIn("E1", saida)

    def test_excecao_nao_vale_para_outro_caminho(self):
        self.commit()
        self.gravar("src/a.ts", "// @ts-ignore\n")
        self.excecao("| E1 | verificador-silenciado | legado/* | biblioteca sem tipos | usuário, 22/12 | 2999-01-01 |")
        self.acusa("verificador-silenciado", "src/a.ts:1")

    def test_excecao_invalida(self):
        for linha in ("| E1 | teste-pulado | a.ts | motivo | — | 2999-01-01 |",
                      "| E1 | teste-pulado | a.ts | motivo | usuário | 2001-01-01 |",
                      "| E1 | teste-pulado | a.ts | motivo | usuário | sem prazo |",
                      "| E1 | regra-inventada | a.ts | motivo | usuário | 2999-01-01 |",
                      "| E1 | teste-pulado | * | motivo | usuário | 2999-01-01 |",
                      "| E1 | teste-pulado | a.ts |"):
            with self.subTest(linha=linha):
                self.setUp()
                self.commit()
                self.excecao(linha)
                self.acusa("excecao-invalida", "CONSTRAINTS.md E1")

    def test_modelo_do_kit_passa_como_esta(self):
        shutil.copy2(MODELO, os.path.join(self.dir, "CONSTRAINTS.md"))
        self.commit()
        self.limpo()

    def test_modelo_do_kit_protege_o_piso(self):
        with open(MODELO, encoding="utf-8") as f:
            modelo = f.read()
        self.gravar("CONSTRAINTS.md", modelo)
        self.commit()
        self.gravar("CONSTRAINTS.md", "\n".join(l for l in modelo.splitlines() if not l.startswith("| P1 ")))
        self.acusa("regra-removida", "CONSTRAINTS.md P1")


class Execucao(Base):
    def test_sem_git_nao_passa_por_limpo(self):
        cod, saida = self.rodar()
        self.assertIn("NÃO PÔDE RODAR", saida)
        self.assertEqual(cod, 2)

    def test_base_inexistente_nao_passa_por_limpo(self):
        self.commit()
        cod, saida = self.rodar("--base", "nao-existe")
        self.assertIn("NÃO PÔDE RODAR", saida)
        self.assertEqual(cod, 2)

    def test_base_alcanca_o_que_ja_foi_commitado(self):
        self.commit()
        self.gravar("src/a.ts", "// @ts-ignore\n")
        self.git("add", "-A")
        self.git("commit", "-qm", "etapa")
        self.assertEqual(self.rodar()[0], 0)
        cod, saida = self.rodar("--base", "HEAD~1")
        self.assertIn("verificador-silenciado", saida)
        self.assertEqual(cod, 1)

    def test_rodar_de_subpasta_ve_o_projeto_inteiro(self):
        self.commit()
        self.gravar("src/a.ts", "// @ts-ignore\n")
        self.gravar("docs/x.md", "x\n")
        cod, saida = self.rodar(cwd=os.path.join(self.dir, "docs"))
        self.assertIn("src/a.ts:1", saida)
        self.assertEqual(cod, 1)

    def test_os_proprios_arquivos_do_checador_nao_sao_acusados(self):
        shutil.rmtree(os.path.join(self.dir, "tools"))
        self.commit()
        os.makedirs(os.path.join(self.dir, "tools"))
        shutil.copy2(SCRIPT, os.path.join(self.dir, "tools"))
        shutil.copy2(os.path.abspath(__file__), os.path.join(self.dir, "tools"))
        self.limpo()

    # Os segredos falsos são montados em partes para este arquivo não ser confundido com um vazamento.
    def copiar_kit(self, destino):
        origem = os.path.dirname(AQUI)
        sem_cache = shutil.ignore_patterns("__pycache__")
        for pasta in ("tools", "templates", ".claude"):
            if os.path.isdir(os.path.join(origem, pasta)):
                shutil.copytree(os.path.join(origem, pasta), os.path.join(self.dir, destino, pasta),
                                ignore=sem_cache, dirs_exist_ok=True)

    def test_kit_recem_copiado_nao_acusa_a_si_mesmo(self):
        self.gravar("src/a.ts", "const a = 1;\n")
        self.commit()
        self.copiar_kit(".")
        self.limpo()

    def test_kit_copiado_numa_subpasta_nao_acusa_a_si_mesmo(self):
        self.commit()
        self.copiar_kit("apps/loja com espaço")
        self.limpo()

    def test_ignorar_o_kit_nao_esconde_o_codigo_vizinho(self):
        self.commit()
        self.gravar("apps/loja/tools/gerar.py", "x = 1  # noqa\n")
        self.acusa("verificador-silenciado", "apps/loja/tools/gerar.py:1")

    def test_segredo_com_formato_conhecido(self):
        self.commit()
        falsos = {"a.mjs": "sk-" + "x1" * 16, "b.py": "AKIA" + "ABCDEFGH12345678", "c.json": "ghp_" + "a1" * 18,
                  "d.md": "-----BEGIN RSA " + "PRIVATE KEY-----", ".env": "xoxb-" + "123456789012-abcdefabcdef",
                  "e.yml": "eyJ" + "hbGciOiJIUzI1NiJ9.eyJ" + "zdWIiOiIxMjM0NTY3ODkwIn0." + "s" * 43}
        for nome, falso in falsos.items():
            self.gravar(nome, f'x\nchave = "{falso}"\n')
        cod, saida = self.rodar()
        self.assertEqual(cod, 1, saida)
        for nome, falso in falsos.items():
            self.assertIn(f"ERRO [segredo-no-codigo] {nome}:2", saida)
            self.assertNotIn(falso, saida)

    def test_segredo_em_arquivo_que_ja_existia(self):
        self.gravar("config.json", "{}\n")
        self.commit()
        self.gravar("config.json", '{"chave": "' + "sk-" + "x1" * 16 + '"}\n')
        self.acusa("segredo-no-codigo", "config.json:1")

    def test_o_que_so_parece_segredo_passa(self):
        self.commit()
        self.gravar("src/a.mjs", "const chave = process.env.CHAVE_API;\nconst classe = 'task-list-item-with-a-long-name-here';\n"
                                 "const id = 'risk-assessment-for-the-new-project';\nconst senha = form.senha.value;\n")
        self.gravar("docs/uso.md", "Use `sk-...` ou `ghp_<sua chave>` no arquivo `.env`.\n")
        self.limpo()

    def test_ok_diz_quanto_conferiu_e_avisa_quando_nao_ha_o_que_comparar(self):
        self.commit()
        self.assertIn("AVISO nenhuma mudança para conferir", self.limpo())
        self.gravar("src/a.py", "x = 1\ny = 2\n")
        saida = self.limpo()
        self.assertIn("1 arquivo(s) mudado(s)", saida)
        self.assertNotIn("nenhuma mudança", saida)

    def test_campo_de_numero_do_navegador_e_so_aviso(self):
        self.commit()
        self.gravar("web/a.html", '<p>oi</p>\n<input type="number" min="0">\n<input type="number">\n')
        self.gravar("web/b.tsx", "x = <input type={'number'} />;\n")
        self.gravar("src/esquema.ts", 'const e = { type: "number" };\nconst t = typeof v === "number";\n')
        saida = self.limpo()
        self.assertEqual(saida.count("[campo-numero]"), 2, saida)
        self.assertIn("AVISO [campo-numero] web/a.html:2", saida)
        self.assertIn("AVISO [campo-numero] web/b.tsx:1", saida)

    SKILL = ("# Telas\n\n## Páginas de erro\n\n**Peças:** código como fundo · ação primária\n\nregras\n\n"
             "## Calendário\n\n**Peças:** grade do mês\n\n## Notas\n\nsem peças\n")
    CATALOGO = ("Direção da skill `padrao-design-sistemas`.\n\n## Catálogo de telas\n\n| Tela | Endereço |\n|---|---|\n"
                "| Não encontrada | — |\n\n## Padrão por tela\n\n| Tela | Seção | Peça | Onde |\n|---|---|---|---|\n")
    FUNDO = "| Não encontrada | Páginas de erro | código como fundo | `web/erro.ts`: `.erro-codigo` |\n"
    ACAO = "| Não encontrada | Páginas de erro | ação primária | `web/erro.ts`: `Ir para o início` |\n"
    SEM_USO = "| — | Calendário | todas | não se aplica: nada tem data |\n"

    def projeto_com_tela(self, design):
        self.gravar(".claude/skills/6-Padrao/skills/padrao-design-sistemas/references/telas.md", self.SKILL)
        self.gravar("web/erro.ts", 'el("span", { class: "erro-codigo" }); "Ir para o início";\n')
        self.gravar("web/estilo.css", ".erro-codigo { color: red; }\n.erro-codigo-grande { color: red; }\n")
        self.gravar("PLAN.md", "| ID | Decisão |\n|---|---|\n| D7 | sem ação |\n")
        self.gravar("DESIGN.md", design)

    def test_padrao_de_tela_completo_passa_e_projeto_sem_a_skill_nao_e_cobrado(self):
        self.commit()
        certo = self.CATALOGO + self.FUNDO + self.ACAO + self.SEM_USO
        self.projeto_com_tela(certo)
        self.limpo()
        self.projeto_com_tela(certo.replace("| Não encontrada | P", "| Outra, Não encontrada | P"))
        self.limpo()
        self.gravar("DESIGN.md", "# DESIGN\n\nDireção: padrão próprio (D7).\n")
        self.limpo()
        self.gravar("DESIGN.md", "# DESIGN\n\nDireção da skill `padrao-design-sistemas`.\n")
        shutil.rmtree(os.path.join(self.dir, ".claude"))
        self.limpo()

    def test_padrao_de_tela_acusa_o_que_o_resumo_perdeu(self):
        self.commit()
        certo = self.CATALOGO + self.FUNDO + self.ACAO + self.SEM_USO
        diverge = "| Não encontrada | Páginas de erro | ação primária | diverge ({}): {} |\n"
        casos = {
            "não tem a tabela": "Direção da skill `padrao-design-sistemas`.\n",
            "não tem a tabela 'Padrão por tela'": "Direção própria.\n",  # o resumo que não cita a skill era a porta aberta
            "padrão próprio (D<n>)": "Direção: padrão próprio (D9).\n",
            "falta a peça 'ação primária'": self.CATALOGO + self.FUNDO + self.SEM_USO,
            "'Calendário' da skill não foi usada": self.CATALOGO + self.FUNDO + self.ACAO,
            ".sumiu não está em web/erro.ts": certo.replace(".erro-codigo", ".sumiu"),
            "Voltar não está em web/erro.ts": certo.replace("Ir para o início", "Voltar"),
            "cite o arquivo": certo.replace("`web/erro.ts`: `.erro-codigo`", "feito"),
            "não tem a seção 'Páginas de falha'": certo.replace("| Páginas de erro |", "| Páginas de falha |"),
            "não tem a peça 'desenho'": certo.replace("| código como fundo |", "| desenho |"),
            "não se aplica: <motivo>": certo.replace("não se aplica: nada tem data", "não"),
            "a tela 'Não encontrada' do catálogo": certo.replace("| Não encontrada | P", "| Outra | P"),
            "sem decisão do PLAN.md": self.CATALOGO + self.FUNDO + self.SEM_USO + diverge.format("D9", "não cabe"),
        }
        for trecho, design in casos.items():
            with self.subTest(trecho):
                self.projeto_com_tela(design)
                self.assertIn(trecho, self.acusa("padrao-de-tela", "DESIGN.md"))
        self.projeto_com_tela(self.CATALOGO + self.FUNDO + self.SEM_USO + diverge.format("D7", "não cabe"))
        self.limpo()


if __name__ == "__main__":
    unittest.main()
