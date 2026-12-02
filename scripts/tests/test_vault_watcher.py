"""O watcher só indexa. Nenhum conteúdo do vault pode disparar processos ou mover arquivos."""
import ast
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

SCRIPTS = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(SCRIPTS))
import vault_watcher  # noqa: E402

SPEC = "---\nstatus: approved\n---\n# spec\nstatus: aprovado\n"


class SemDisparoAutomatico(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.vault = Path(tmp.name)
        for d in ("_staging", "01-SPECS_APROVADAS", "02-Projetos-Ativos/p"):
            (self.vault / d).mkdir(parents=True)
        self.processos, self.embeddings = [], []

        def espiar(*a, **k):
            self.processos.append(a)
            raise AssertionError("o watcher tentou iniciar um processo")

        trocas = [mock.patch.object(subprocess, "Popen", espiar), mock.patch.object(subprocess, "run", espiar),
                  mock.patch.object(os, "system", espiar),
                  mock.patch.object(vault_watcher, "VAULT_DIR", self.vault),
                  mock.patch.object(vault_watcher, "DB_DIR", self.vault / ".db"),
                  mock.patch.object(vault_watcher, "get_embedding", lambda t: self.embeddings.append(t) or [0.0])]
        for nome, valor in (("STAGING_DIR", self.vault / "_staging"),
                            ("APPROVED_DIR", self.vault / "01-SPECS_APROVADAS"),
                            ("LOGS_DIR", self.vault / "logs")):
            if hasattr(vault_watcher, nome):  # existiam no fluxo antigo: aponta para o vault falso
                trocas.append(mock.patch.object(vault_watcher, nome, valor))
        for t in trocas:
            t.start()
            self.addCleanup(t.stop)

    def test_spec_aprovada_em_staging_e_ignorada_por_completo(self):
        spec = self.vault / "_staging" / "01-SPEC-teste.md"
        spec.write_text(SPEC, encoding="utf-8")
        vault_watcher.sync_single_file(spec)
        self.assertEqual(self.processos, [])
        self.assertTrue(spec.is_file(), "o arquivo não pode ser movido")
        self.assertEqual(list((self.vault / "01-SPECS_APROVADAS").iterdir()), [])
        self.assertEqual(self.embeddings, [], "_staging não entra no índice")

    def test_nao_sobrescreve_spec_ja_aprovada(self):
        antiga = self.vault / "01-SPECS_APROVADAS" / "01-SPEC-teste.md"
        antiga.write_text("versão antiga", encoding="utf-8")
        nova = self.vault / "_staging" / "01-SPEC-teste.md"
        nova.write_text(SPEC, encoding="utf-8")
        vault_watcher.sync_single_file(nova)
        self.assertEqual(antiga.read_text(encoding="utf-8"), "versão antiga")

    def test_codigo_nao_tem_como_executar_nada(self):
        arvore = ast.parse((SCRIPTS / "vault_watcher.py").read_text(encoding="utf-8"))
        importados = {a.name.split(".")[0] for n in ast.walk(arvore) if isinstance(n, ast.Import) for a in n.names}
        importados |= {(n.module or "").split(".")[0] for n in ast.walk(arvore) if isinstance(n, ast.ImportFrom)}
        self.assertEqual(importados & {"subprocess", "shutil", "os", "pty", "multiprocessing"}, set())
        self.assertNotIn("run_agent", (SCRIPTS / "vault_watcher.py").read_text(encoding="utf-8"))

    def test_scripts_do_fluxo_antigo_foram_retirados(self):
        for nome in ("spec_flow.sh", "check_approved_specs.sh"):
            self.assertFalse((SCRIPTS / nome).exists(), nome)


if __name__ == "__main__":
    unittest.main()
