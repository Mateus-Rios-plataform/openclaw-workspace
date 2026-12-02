"""Testes do tutor. Vault temporário; busca e modelo falsos."""
import datetime
import sys
import tempfile
import unittest
from pathlib import Path

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import destilar  # noqa: E402
import obsidian_rag_engine as motor  # noqa: E402
import tutor  # noqa: E402

AGORA = datetime.datetime(2026, 11, 29, 16, 0)


def trecho(caminho, secao="S", texto="conteúdo"):
    return {"caminho": caminho, "nota": Path(caminho).stem, "secao": secao, "conteudo": texto}


class Base(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.vault = Path(tmp.name)
        self.conceito = "03-Base-Conhecimento/01-Conceitos-e-Padroes/Idempotencia.md"
        self.modulo = "02-Projetos-Ativos/ingressa/Modulos/Modulo-Pagamentos.md"
        for rel in (self.conceito, self.modulo):
            (self.vault / rel).parent.mkdir(parents=True, exist_ok=True)
            (self.vault / rel).write_text("x", encoding="utf-8")
        (self.vault / "03-Base-Conhecimento" / "00-Inbox-Bruta").mkdir(parents=True)

    def buscador(self, base=None, projetos=None):
        base = [trecho(self.conceito, texto="Repetir não duplica.")] if base is None else base
        projetos = [trecho(self.modulo, texto="Webhook de pagamento.")] if projetos is None else projetos
        return lambda pergunta: (base, projetos)


class Selecao(Base):
    def test_mistura_base_e_projetos(self):
        projetos = [trecho(f"02-Projetos-Ativos/p/{i}.md") for i in range(10)]
        escolhidos = tutor.selecionar([trecho(self.conceito)], projetos)
        self.assertIn(self.conceito, [t["caminho"] for t in escolhidos])
        self.assertLessEqual(len(escolhidos), tutor.MAX_TRECHOS)
        self.assertGreater(len(escolhidos), 3)

    def test_no_maximo_dois_trechos_por_nota(self):
        repetidos = [trecho(self.modulo, secao=str(i)) for i in range(6)]
        self.assertEqual(len(tutor.selecionar([], repetidos)), 2)

    def test_respeita_o_orcamento_de_contexto(self):
        grandes = [trecho(f"02-Projetos-Ativos/p/{i}.md", texto="a" * 5000) for i in range(8)]
        total = sum(len(t["conteudo"]) for t in tutor.selecionar([], grandes))
        self.assertLessEqual(total, tutor.MAX_CARACTERES)


class Resposta(Base):
    def test_prompt_leva_notas_e_fontes_sao_do_script(self):
        visto = {}

        def modelo(sistema, usuario):
            visto.update(sistema=sistema, usuario=usuario)
            return "Explicação."
        r = tutor.responder(self.vault, "O que é idempotência?", self.buscador(), modelo)
        self.assertIn("Repetir não duplica.", visto["usuario"])
        self.assertIn("Webhook de pagamento.", visto["usuario"])
        self.assertIn("Analogia", visto["sistema"])
        self.assertEqual(r["fontes"], [self.conceito, self.modulo])
        self.assertIn("## Notas consultadas", r["texto"])
        self.assertIn(self.modulo, r["texto"])

    def test_remove_links_para_notas_inexistentes(self):
        r = tutor.responder(self.vault, "q", self.buscador(),
                            lambda s, u: "Veja [[Idempotencia]] e [[Nota-Inventada]].")
        self.assertIn("[[Idempotencia]]", r["texto"])
        self.assertNotIn("[[Nota-Inventada]]", r["texto"])

    def test_sem_base_nao_chama_o_modelo(self):
        chamado = []
        r = tutor.responder(self.vault, "q", self.buscador(base=[], projetos=[]), lambda s, u: chamado.append(1))
        self.assertEqual((chamado, r["fontes"]), ([], []))
        self.assertIn("não encontrei", r["texto"].lower())


class Aula(Base):
    def salvar(self):
        return tutor.salvar_aula(self.vault, "O que é idempotência?",
                                 {"texto": "Aula.", "fontes": [self.conceito]}, agora=AGORA)

    def test_salva_na_inbox_como_nao_revisada_sem_sobrescrever(self):
        a, b = self.salvar(), self.salvar()
        self.assertNotEqual(a, b)
        self.assertEqual(a.parent.name, "00-Inbox-Bruta")
        self.assertTrue(a.name.startswith("Aulas-"))
        fm = yaml.safe_load(a.read_text(encoding="utf-8").split("---\n")[1])
        self.assertEqual((fm["origem"], fm["revisado"]), ("tutor", False))

    def test_destilacao_em_lote_nao_reprocessa_aula_do_tutor(self):
        aula = self.salvar()
        suportados, ignorados = destilar.itens_da_inbox(self.vault)
        self.assertNotIn(aula, suportados)
        self.assertIn(aula, ignorados)


class Escopo(unittest.TestCase):
    def test_all_nao_filtra_e_nome_com_aspas_e_escapado(self):
        self.assertIsNone(motor.filtro_de_escopo("all"))
        self.assertEqual(motor.filtro_de_escopo("global"), "scope = 'global' OR scope = 'global'")
        self.assertNotIn("x' OR '1'='1", motor.filtro_de_escopo("x' OR '1'='1"))


if __name__ == "__main__":
    unittest.main()
