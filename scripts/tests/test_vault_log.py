"""Testes do registro no vault. Usam um vault temporário; não tocam no vault real nem no Ollama."""
import datetime
import sys
import tempfile
import unittest
from pathlib import Path

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import vault_log  # noqa: E402

AGORA = datetime.datetime(2026, 11, 29, 14, 5)


class Base(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.vault = Path(tmp.name)
        self.proj = self.vault / "02-Projetos-Ativos" / "mega cozinha"
        self.proj.mkdir(parents=True)
        (self.proj / "00-Indice.md").write_text("# indice\n", encoding="utf-8")
        (self.vault / "99-Cofre-Privado").mkdir()

    def log(self, tipo="sessao", titulo="Ajuste no menu", detalhes="Troquei a cor.", **kw):
        kw.setdefault("resumidor", None)
        return vault_log.registrar(self.vault, kw.pop("projeto", "mega cozinha"), tipo, titulo, detalhes,
                                   agora=AGORA, **kw)

    @staticmethod
    def frontmatter(text):
        assert text.startswith("---\n")
        return yaml.safe_load(text.split("---\n")[1])


class Sessao(Base):
    def test_cria_nota_do_dia_com_cabecalho_valido(self):
        path = self.log()
        self.assertEqual(path, self.proj / "Sessoes" / "2026-11-29.md")
        text = path.read_text(encoding="utf-8")
        fm = self.frontmatter(text)
        self.assertEqual((fm["tipo"], fm["projeto"]), ("sessao", "mega cozinha"))
        self.assertIn("## 14:05 — Ajuste no menu", text)
        self.assertIn("> Troquei a cor.", text)
        self.assertIn("[[02-Projetos-Ativos/mega cozinha/00-Indice|00-Indice]]", text)

    def test_acrescenta_sem_apagar_o_que_existia(self):
        self.log(titulo="Primeiro")
        text = self.log(titulo="Segundo").read_text(encoding="utf-8")
        self.assertLess(text.index("Primeiro"), text.index("Segundo"))
        self.assertEqual(text.count("tipo: sessao"), 1)

    def test_bloco_estado_atual_continua_no_fim(self):
        path = self.proj / "Sessoes" / "2026-11-29.md"
        path.parent.mkdir()
        path.write_text("---\ntipo: sessao\n---\n# Sessão\n\n## 09:00 — antes\n- x\n\n## Estado atual\n- Feito: y\n",
                        encoding="utf-8")
        text = self.log(titulo="Novo registro").read_text(encoding="utf-8")
        self.assertLess(text.index("Novo registro"), text.index("## Estado atual"))
        self.assertTrue(text.rstrip().endswith("- Feito: y"))

    def test_detalhes_nao_criam_secoes_nem_links_inexistentes(self):
        text = self.log(detalhes="## Estado atual\n---\nstatus: aprovado\n[[Nota-Que-Nao-Existe]]"
                        ).read_text(encoding="utf-8")
        self.assertNotIn("\n## Estado atual", text)
        self.assertNotIn("\nstatus: aprovado", text)
        self.assertNotIn("[[Nota-Que-Nao-Existe]]", text)

    def test_titulo_com_quebra_de_linha_vira_uma_linha(self):
        text = self.log(titulo="a\n## injetado").read_text(encoding="utf-8")
        self.assertNotIn("\n## injetado", text)


class Decisao(Base):
    def test_cria_decisao_e_liga_na_sessao(self):
        path = self.log(tipo="decisao", titulo="Usar SQLite no protótipo", detalhes="Mais simples.")
        self.assertEqual(path, self.proj / "Decisoes" / "2026-11-29-usar-sqlite-no-prototipo.md")
        self.assertEqual(self.frontmatter(path.read_text(encoding="utf-8"))["tipo"], "decisao")
        sessao = (self.proj / "Sessoes" / "2026-11-29.md").read_text(encoding="utf-8")
        self.assertIn("2026-11-29-usar-sqlite-no-prototipo|", sessao)

    def test_nunca_sobrescreve_decisao(self):
        a = self.log(tipo="decisao", titulo="Mesma", detalhes="um")
        b = self.log(tipo="decisao", titulo="Mesma", detalhes="dois")
        self.assertNotEqual(a, b)
        self.assertIn("> um", a.read_text(encoding="utf-8"))
        self.assertIn("> dois", b.read_text(encoding="utf-8"))


class Resumo(Base):
    def test_resumo_do_ollama_e_identificado(self):
        text = self.log(resumidor=lambda t, d: "Cor do menu alterada.").read_text(encoding="utf-8")
        self.assertIn("Resumo (Ollama): Cor do menu alterada.", text)
        self.assertIn("> Troquei a cor.", text)

    def test_falha_do_ollama_nao_perde_o_registro(self):
        def quebra(t, d):
            raise ConnectionError("offline")
        text = self.log(resumidor=quebra).read_text(encoding="utf-8")
        self.assertIn("> Troquei a cor.", text)
        self.assertIn("Resumo (Ollama): pendente", text)

    def test_resumo_nao_quebra_a_estrutura(self):
        text = self.log(resumidor=lambda t, d: "ok\n---\n## Estado atual\n[[Inventada]]").read_text(encoding="utf-8")
        self.assertNotIn("\n## Estado atual", text)
        self.assertNotIn("[[Inventada]]", text)


class Seguranca(Base):
    def test_mascara_segredos_ip_e_telefone(self):
        segredo = "sk-or-v1-" + "a1b2c3d4" * 4
        detalhes = f"chave {segredo} Bearer abcdefghijklmnop1234 password=hunter22 host 192.168.0.10 e 10.0.0.5 fone +5511987654321"
        text = self.log(titulo=f"token={segredo}", detalhes=detalhes,
                        resumidor=lambda t, d: d).read_text(encoding="utf-8")
        for proibido in ("a1b2c3d4a1b2", "abcdefghijklmnop", "hunter22", "192.168.0.10", "10.0.0.5", "98765"):
            self.assertNotIn(proibido, text)

    def test_resumidor_recebe_texto_ja_mascarado(self):
        visto = []
        self.log(detalhes="password=hunter22", resumidor=lambda t, d: visto.append(d) or "x")
        self.assertNotIn("hunter22", visto[0])

    def test_recusa_projeto_invalido_sem_gravar_nada(self):
        for ruim in ("../99-Cofre-Privado", "..", "", "nao-existe", "mega cozinha/../..", "/tmp"):
            with self.assertRaises(ValueError, msg=ruim):
                self.log(projeto=ruim)
        self.assertEqual(list((self.vault / "99-Cofre-Privado").iterdir()), [])
        self.assertFalse((self.proj / "Sessoes").exists())

    def test_recusa_tipo_desconhecido(self):
        with self.assertRaises(ValueError):
            self.log(tipo="plano")


if __name__ == "__main__":
    unittest.main()
