"""A2: o carimbo da verificação é assinado (HMAC) e só vale com a chave do verificador.
Tudo em pastas temporárias; a chave de teste fica dentro do workspace falso."""
import os
import shutil
import stat
import subprocess
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from test_portoes import SCRIPTS, WorkspaceFalso  # noqa: E402


class Carimbo(WorkspaceFalso):
    def setUp(self):
        super().setUp()
        shutil.copy2(SCRIPTS / "carimbo.py", self.ws / "scripts" / "carimbo.py")
        self.chave = Path(os.environ["OPENCLAW_VERIFY_KEY"])
        self.spec("---\nstatus: aprovado\n---\n")
        self.proj = self.ws / "projetos" / "demo"
        (self.proj / "src" / "index.html").write_text("<main>ola</main>")
        (self.proj / ".tmp").mkdir()
        self.selo = self.proj / ".tmp" / "verify.ok"

    def carimbo(self, *args, **kw):
        return subprocess.run(["python3", "-I", str(self.ws / "scripts" / "carimbo.py"), *args],
                              capture_output=True, text=True, timeout=30, **kw)

    def digital(self):
        r = self.rodar("verify_frontend.sh", "demo", "--fingerprint")
        self.assertEqual(r.returncode, 0, r.stderr)
        return r.stdout.strip()

    def assinar(self, slug="demo", digital=None):
        r = self.carimbo("assinar", slug, digital or self.digital())
        self.assertEqual(r.returncode, 0, r.stderr)
        return r.stdout.strip()

    def check(self):
        return self.rodar("verify_frontend.sh", "demo", "--check").returncode

    def test_carimbo_assinado_vale(self):
        self.selo.write_text(self.assinar() + "\n")
        self.assertEqual(self.check(), 0)

    def test_hash_puro_nao_vale_mais(self):
        self.selo.write_text(self.digital() + "\n")
        self.assertNotEqual(self.check(), 0)

    def test_hash_puro_nao_vale_nem_com_a_chave_existente(self):
        self.assinar()
        self.selo.write_text(self.digital() + "\n")
        self.assertNotEqual(self.check(), 0)

    def test_carimbo_de_outro_projeto_nao_vale(self):
        self.selo.write_text(self.assinar(slug="outro") + "\n")
        self.assertNotEqual(self.check(), 0)

    def test_codigo_alterado_invalida_o_carimbo(self):
        self.selo.write_text(self.assinar() + "\n")
        (self.proj / "src" / "index.html").write_text("<main>trocado</main>")
        self.assertNotEqual(self.check(), 0)

    def test_carimbo_adulterado_nao_vale(self):
        c = self.assinar()
        self.selo.write_text(c[:-1] + ("0" if c[-1] != "0" else "1") + "\n")
        self.assertNotEqual(self.check(), 0)

    def test_chave_ausente_falha_fechado_e_nao_e_criada_na_conferencia(self):
        self.selo.write_text("v1:" + "a" * 64 + "\n")
        self.assertNotEqual(self.check(), 0)
        self.assertFalse(self.chave.exists())

    def test_chave_e_criada_com_permissao_restrita(self):
        self.assinar()
        self.assertEqual(stat.S_IMODE(self.chave.stat().st_mode), 0o600)
        self.assertEqual(stat.S_IMODE(self.chave.parent.stat().st_mode), 0o700)
        self.assertGreaterEqual(len(self.chave.read_bytes()), 32)

    def test_chave_com_permissao_aberta_e_recusada(self):
        self.assinar()
        c = self.assinar()
        self.selo.write_text(c + "\n")
        self.chave.chmod(0o644)
        self.assertNotEqual(self.check(), 0)
        self.assertNotEqual(self.carimbo("assinar", "demo", self.digital()).returncode, 0)

    def test_chave_que_e_atalho_e_recusada(self):
        self.chave.parent.mkdir(parents=True)
        alvo = self.ws / "alvo"
        alvo.write_bytes(os.urandom(32))
        alvo.chmod(0o600)
        os.symlink(alvo, self.chave)
        self.assertNotEqual(self.carimbo("assinar", "demo", self.digital()).returncode, 0)

    def test_assinar_recusa_digital_invalida(self):
        for ruim in ("", "abc", "g" * 64):
            self.assertNotEqual(self.carimbo("assinar", "demo", ruim).returncode, 0, ruim)

    def test_carimbo_que_e_atalho_nao_vale(self):
        c = self.assinar()
        externo = self.ws / "externo"
        externo.write_text(c + "\n")
        os.symlink(externo, self.selo)
        self.assertNotEqual(self.check(), 0)

    def test_fluxo_completo_portao_visual(self):
        self.selo.write_text(self.assinar() + "\n")
        r = self.rodar("gate.sh", "ui", "demo")
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)

    def test_portao_visual_fica_fechado_com_hash_puro(self):
        p = self.spec_path = self.ws / "vault" / "02-Projetos-Ativos" / "demo" / "01-SPEC.md"
        self.selo.write_text(self.digital() + "\n")
        self.assertNotEqual(self.rodar("gate.sh", "ui", "demo").returncode, 0)
        self.assertNotIn("ui_aprovada", p.read_text())


if __name__ == "__main__":
    unittest.main()
