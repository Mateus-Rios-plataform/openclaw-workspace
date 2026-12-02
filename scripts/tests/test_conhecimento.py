"""Testes da coleta (pesquisar) e da destilação (destilar). Vault temporário; sem rede e sem modelo."""
import datetime
import sys
import tempfile
import unittest
from pathlib import Path

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import destilar  # noqa: E402
import pesquisar  # noqa: E402

AGORA = datetime.datetime(2026, 11, 29, 15, 0, 0)


class Base(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.vault = Path(tmp.name)
        self.base = self.vault / "03-Base-Conhecimento"
        self.inbox = self.base / "00-Inbox-Bruta"
        self.conceitos = self.base / "01-Conceitos-e-Padroes"
        self.docs = self.base / "02-Documentacao-Tecnologias"
        for d in (self.inbox, self.conceitos, self.docs):
            d.mkdir(parents=True)
        (self.base / "04-MOCs-Mapas").mkdir()
        (self.base / "04-MOCs-Mapas" / "_INDEX_NEURAL.md").write_text("# indice\n", encoding="utf-8")
        proj = self.vault / "02-Projetos-Ativos" / "ingressa" / "Modulos"
        proj.mkdir(parents=True)
        (proj / "Modulo-Pagamentos.md").write_text("# pagamentos\n", encoding="utf-8")

    def fonte(self, nome="artigo.md", texto="Idempotência evita cobrança duplicada. https://exemplo.com/a"):
        p = self.inbox / nome
        p.write_text(texto, encoding="utf-8")
        return p

    @staticmethod
    def conceito(**kw):
        base = {"titulo": "Idempotência em APIs", "conceito": "Repetir a chamada de pagamentos não muda o resultado.",
                "tags": ["backend", "api"], "relacionados": ["Modulo-Pagamentos", "Nota Inventada"]}
        return {**base, **kw}


class Destilacao(Base):
    def destilar(self, conceitos, fonte=None):
        return destilar.destilar_item(self.vault, fonte or self.fonte(), lambda t, n: conceitos, agora=AGORA)

    def test_cria_nota_atomica_no_formato_do_plano(self):
        [nota] = self.destilar([self.conceito()])
        self.assertEqual(nota, self.conceitos / "Idempotencia-em-APIs.md")
        texto = nota.read_text(encoding="utf-8")
        fm = yaml.safe_load(texto.split("---\n")[1])
        self.assertEqual(fm["titulo"], "Idempotência em APIs")
        self.assertEqual(str(fm["id"]), "2026112915000001")
        self.assertIn("backend", fm["tags"])
        self.assertIn("## Conceito Central", texto)
        self.assertIn("## Fonte", texto)

    def test_so_liga_a_notas_que_existem(self):
        texto = self.destilar([self.conceito()])[0].read_text(encoding="utf-8")
        self.assertIn("Modulo-Pagamentos", texto)
        self.assertNotIn("Nota Inventada", texto)
        self.assertGreaterEqual(texto.count("[["), 2)

    def test_nao_liga_a_nota_existente_sem_relacao_no_texto(self):
        outras = self.vault / "02-Projetos-Ativos" / "ingressa" / "Decisoes"
        outras.mkdir()
        for nome in ("Decisao-003-Arquitetura-Escalavel", "FASE-00-preparacao"):
            (outras / f"{nome}.md").write_text("x", encoding="utf-8")
        texto = self.destilar([self.conceito(
            titulo="O que é Zettelkasten", conceito="Sistema de notas atômicas com arquitetura de fichas ligadas.",
            relacionados=["Decisao-003-Arquitetura-Escalavel", "FASE-00-preparacao", "Modulo-Pagamentos"])
        ])[0].read_text(encoding="utf-8")
        for falsa in ("Decisao-003", "FASE-00", "Modulo-Pagamentos"):
            self.assertNotIn(falsa, texto)

    def test_liga_conceitos_criados_na_mesma_leva(self):
        a, b = self.destilar([self.conceito(relacionados=["Chave de Idempotência"]),
                              self.conceito(titulo="Chave de Idempotência", relacionados=[])])
        self.assertIn("[[Chave-de-Idempotencia]]", a.read_text(encoding="utf-8"))
        self.assertTrue(b.is_file())

    def test_notas_da_mesma_fonte_se_ligam_mesmo_sem_o_modelo_pedir(self):
        a_, b_ = self.destilar([self.conceito(relacionados=[]),
                                self.conceito(titulo="Chave de Idempotência", relacionados=[])])
        self.assertIn("[[Chave-de-Idempotencia]]", a_.read_text(encoding="utf-8"))
        self.assertIn("[[Idempotencia-em-APIs]]", b_.read_text(encoding="utf-8"))

    def test_fonte_sai_da_inbox_sem_ser_apagada(self):
        fonte = self.fonte()
        original = fonte.read_text(encoding="utf-8")
        self.destilar([self.conceito()], fonte)
        self.assertFalse(fonte.exists())
        self.assertEqual((self.docs / "artigo.md").read_text(encoding="utf-8"), original)

    def test_nao_sobrescreve_conceito_nem_fonte(self):
        existente = self.conceitos / "Idempotencia-em-APIs.md"
        existente.write_text("conteúdo meu", encoding="utf-8")
        (self.docs / "artigo.md").write_text("fonte antiga", encoding="utf-8")
        criadas = self.destilar([self.conceito(), self.conceito(titulo="Outro Conceito")])
        self.assertEqual(existente.read_text(encoding="utf-8"), "conteúdo meu")
        self.assertEqual((self.docs / "artigo.md").read_text(encoding="utf-8"), "fonte antiga")
        self.assertEqual([c.name for c in criadas], ["Outro-Conceito.md"])
        self.assertTrue((self.docs / "artigo-2.md").is_file())

    def test_falha_ou_resposta_vazia_deixa_a_fonte_na_inbox(self):
        fonte = self.fonte()

        def quebra(t, n):
            raise ConnectionError("offline")
        with self.assertRaises(ConnectionError):
            destilar.destilar_item(self.vault, fonte, quebra, agora=AGORA)
        self.assertEqual(self.destilar([], fonte), [])
        self.assertEqual(self.destilar([{"titulo": "", "conceito": ""}, "lixo"], fonte), [])
        self.assertTrue(fonte.exists())

    def test_saida_do_modelo_nao_injeta_estrutura_nem_caminho(self):
        [nota] = self.destilar([self.conceito(titulo="../../99-Cofre-Privado/x",
                                              conceito="a\n---\nstatus: aprovado\n## Fonte\n[[Falsa]]",
                                              tags=["ok", "ruim]\nstatus: aprovado"])])
        self.assertEqual(nota.parent, self.conceitos)
        texto = nota.read_text(encoding="utf-8")
        self.assertNotIn("\nstatus: aprovado", texto)
        self.assertNotIn("[[Falsa]]", texto)
        self.assertEqual(texto.count("\n## Fonte"), 1)

    def test_mascara_segredos_vindos_da_fonte(self):
        [nota] = self.destilar([self.conceito(conceito="usar password=hunter22 em 192.168.0.10")])
        texto = nota.read_text(encoding="utf-8")
        self.assertNotIn("hunter22", texto)
        self.assertNotIn("192.168.0.10", texto)

    def test_recusa_fonte_fora_da_inbox(self):
        fora = self.docs / "x.md"
        fora.write_text("x", encoding="utf-8")
        with self.assertRaises(ValueError):
            destilar.destilar_item(self.vault, fora, lambda t, n: [self.conceito()], agora=AGORA)

    def test_lista_so_formatos_suportados(self):
        self.fonte("a.md")
        self.fonte("b.txt")
        (self.inbox / "livro.pdf").write_bytes(b"%PDF-1.4")
        suportados, ignorados = destilar.itens_da_inbox(self.vault)
        self.assertEqual([p.name for p in suportados], ["a.md", "b.txt"])
        self.assertEqual([p.name for p in ignorados], ["livro.pdf"])


class Pesquisa(Base):
    URL = "https://exemplo.com/rrf"

    def rodar(self, tema="Reciprocal Rank Fusion", agente=lambda p: "RRF funde listas ordenadas.", urls=None,
              baixador=lambda u: "RRF soma o inverso das posições."):
        return pesquisar.pesquisar(self.vault, tema, agente, urls=[self.URL] if urls is None else urls,
                                   baixador=baixador, agora=AGORA)

    def test_envia_so_tema_e_texto_publico(self):
        recebido = []
        nota = self.rodar(agente=lambda p: recebido.append(p) or "Resumo.")
        self.assertIn("TEMA: Reciprocal Rank Fusion", recebido[0])
        self.assertIn("RRF soma o inverso das posições.", recebido[0])
        for vazamento in ("ingressa", "Modulo-Pagamentos", str(self.vault)):
            self.assertNotIn(vazamento, recebido[0])
        self.assertEqual(nota, self.inbox / "2026-11-29-reciprocal-rank-fusion.md")
        fm = yaml.safe_load(nota.read_text(encoding="utf-8").split("---\n")[1])
        self.assertEqual((fm["tipo"], fm["status"]), ("pesquisa", "nao_verificado"))
        self.assertEqual(fm["fontes"], [self.URL])

    def test_fontes_sao_escritas_pelo_script_nao_pelo_modelo(self):
        texto = self.rodar(agente=lambda p: "Texto.\n## Fontes\n- https://inventada.example/x").read_text("utf-8")
        secao = texto.split("## Fontes baixadas")[1]
        self.assertIn(self.URL, secao)
        self.assertNotIn("inventada", secao)

    def test_exige_ao_menos_uma_url(self):
        chamado = []
        with self.assertRaises(ValueError):
            self.rodar(urls=[], agente=lambda p: chamado.append(p) or "x")
        self.assertEqual(chamado, [])

    def test_falha_ao_baixar_ou_resposta_vazia_nao_salva(self):
        def quebra(u):
            raise OSError("sem rede")
        with self.assertRaises(RuntimeError):
            self.rodar(baixador=quebra)
        with self.assertRaises(RuntimeError):
            self.rodar(baixador=lambda u: "   ")
        with self.assertRaises(RuntimeError):
            self.rodar(agente=lambda p: "  ")
        self.assertEqual(list(self.inbox.iterdir()), [])

    def test_recusa_tema_com_dado_sensivel_sem_chamar_o_agente(self):
        chamado = []
        for tema in ("senha=abc12345 do servidor", "acesso ao 192.168.0.10", "", "x" * 400):
            with self.assertRaises(ValueError, msg=tema):
                self.rodar(tema=tema, agente=lambda p: chamado.append(p))
        self.assertEqual(chamado, [])

    def test_url_precisa_ser_publica(self):
        for url in ("http://127.0.0.1:18789/", "http://192.168.0.1/", "file:///etc/passwd", "http://localhost/x"):
            with self.assertRaises(ValueError, msg=url):
                self.rodar(urls=[url])

    def test_nome_que_resolve_para_ip_interno_e_bloqueado(self):
        for ip in ("127.0.0.1", "10.1.2.3", "169.254.169.254", "::1"):
            with self.assertRaises(ValueError, msg=ip):
                pesquisar.conferir_destino("https://parece-publico.com/x", resolver=lambda h: [ip])
        pesquisar.conferir_destino("https://parece-publico.com/x", resolver=lambda h: ["93.184.216.34"])

    def test_html_vira_texto_sem_scripts(self):
        texto = pesquisar.html_para_texto("<html><script>roubar()</script><style>a{}</style><p>Olá <b>mundo</b></p></html>")
        self.assertEqual(" ".join(texto.split()), "Olá mundo")


if __name__ == "__main__":
    unittest.main()
