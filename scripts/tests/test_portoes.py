"""Portões, verificador, servidor estático, preview e boot. Tudo em pastas temporárias."""
import http.client
import os
import shutil
import subprocess
import sys
import tempfile
import threading
import unittest
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent.parent
REAL = SCRIPTS.parent
sys.path.insert(0, str(SCRIPTS))


class WorkspaceFalso(unittest.TestCase):
    """Copia os scripts para um workspace temporário com um env.sh próprio."""

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.ws = Path(tmp.name)
        (self.ws / "scripts").mkdir()
        # a chave do carimbo fica no workspace de teste: nunca na pasta pessoal de quem roda os testes
        anterior = os.environ.get("OPENCLAW_VERIFY_KEY")
        os.environ["OPENCLAW_VERIFY_KEY"] = str(self.ws / "cfg" / "verify.key")
        self.addCleanup(lambda: os.environ.pop("OPENCLAW_VERIFY_KEY", None) if anterior is None
                        else os.environ.__setitem__("OPENCLAW_VERIFY_KEY", anterior))
        for nome in ("gate.sh", "verify_frontend.sh", "verify_routes.cjs", "preview_tunnel.sh", "carimbo.py", "build_isolado.sh"):
            shutil.copy2(SCRIPTS / nome, self.ws / "scripts" / nome)
        (self.ws / "scripts" / "env.sh").write_text(
            f'export WORKSPACE="{self.ws}"\nexport VAULT_PROJ="$WORKSPACE/vault/02-Projetos-Ativos"\n')
        stub = self.ws / "scripts" / "vault_log_bg.sh"
        stub.write_text('#!/usr/bin/env bash\necho "$1|$2" >> "$(dirname "$0")/../registros.txt"\n')
        stub.chmod(0o755)

    def rodar(self, script, *args):
        return subprocess.run(["bash", str(self.ws / "scripts" / script), *args],
                              capture_output=True, text=True, timeout=60)

    def spec(self, texto, slug="demo", projeto=True):
        p = self.ws / "vault" / "02-Projetos-Ativos" / slug / "01-SPEC.md"
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(texto.encode())
        if projeto:
            (self.ws / "projetos" / slug / "src").mkdir(parents=True, exist_ok=True)
        return p


class Portoes(WorkspaceFalso):
    def test_status_no_corpo_nao_abre_portao(self):
        for texto in ("# sem cabecalho\n\n---\nstatus: aprovado\nui_aprovada: true\n---\n",
                      "\n---\nstatus: aprovado\n---\n",
                      "---\nstatus: pending_approval\n---\ncorpo\n---\nstatus: aprovado\n---\n",
                      "---\nstatus: aprovado\nsem fechamento do cabecalho\n"):
            self.spec(texto)
            self.assertNotEqual(self.rodar("gate.sh", "check", "demo", "plano").returncode, 0, texto)

    def test_cabecalho_valido_inclusive_com_crlf(self):
        for texto in ("---\nstatus: aprovado\n---\nx\n", "---\r\nstatus: aprovado\r\n---\r\nx\r\n"):
            self.spec(texto)
            self.assertEqual(self.rodar("gate.sh", "check", "demo", "plano").returncode, 0, repr(texto))

    def test_aprovar_preserva_o_corpo(self):
        p = self.spec("---\ntitle: t\nstatus: pending_approval\n---\n# Corpo\nlinha\n")
        self.assertEqual(self.rodar("gate.sh", "plano", "demo").returncode, 0)
        texto = p.read_text()
        self.assertIn("status: aprovado", texto)
        self.assertTrue(texto.endswith("# Corpo\nlinha\n"))
        self.assertEqual(sorted(x.name for x in p.parent.iterdir()), ["01-SPEC.md"])

    def test_portao_visual_recusa_projeto_inexistente(self):
        p = self.spec("---\nstatus: aprovado\n---\n", projeto=False)
        self.assertNotEqual(self.rodar("gate.sh", "ui", "demo").returncode, 0)
        self.assertNotIn("ui_aprovada", p.read_text())

    def test_portao_visual_exige_verificacao(self):
        p = self.spec("---\nstatus: aprovado\n---\n")
        self.assertNotEqual(self.rodar("gate.sh", "ui", "demo").returncode, 0)
        self.assertNotIn("ui_aprovada", p.read_text())


class Verificador(WorkspaceFalso):
    def setUp(self):
        super().setUp()
        self.spec("---\nstatus: aprovado\n---\n")
        self.proj = self.ws / "projetos" / "demo"
        (self.proj / "src" / "index.html").write_text("<main>ola</main>")
        (self.proj / "dist").mkdir()
        (self.proj / "dist" / "index.html").write_text("<main>v1</main>")

    def digital(self):
        r = self.rodar("verify_frontend.sh", "demo", "--fingerprint")
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        return r.stdout.strip()

    def test_alterar_o_build_invalida_a_aprovacao(self):
        antes = self.digital()
        (self.proj / "dist" / "index.html").write_text("<main>trocado</main>")
        self.assertNotEqual(antes, self.digital())

    def test_atalho_novo_invalida_a_aprovacao(self):
        antes = self.digital()
        os.symlink("/etc/hostname", self.proj / "dist" / "extra.txt")
        self.assertNotEqual(antes, self.digital())

    def test_lista_de_rotas_sem_rota_valida_reprova(self):
        for conteudo in ("", "dashboard\n", "# comentario\n"):
            (self.proj / ".verify-routes").write_text(conteudo)
            r = self.rodar("verify_frontend.sh", "demo")
            self.assertNotEqual(r.returncode, 0)
            self.assertIn("nenhuma rota", r.stdout.lower(), repr(conteudo))
            self.assertFalse((self.proj / ".tmp" / "verify.ok").exists())

    def test_verificador_de_rotas_sem_rotas_falha(self):
        r = subprocess.run(["node", str(SCRIPTS / "verify_routes.cjs"), "http://127.0.0.1:1", str(self.ws)],
                           capture_output=True, text=True, timeout=60, env={**os.environ, "WORKSPACE": str(REAL)})
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("nenhuma rota", r.stdout.lower())


class Preview(WorkspaceFalso):
    def test_nao_aceita_porta_nem_comando(self):
        self.spec("---\nstatus: aprovado\n---\n")
        for extra in (["18789"], ["3000", "python3 -m http.server 3000"]):
            r = self.rodar("preview_tunnel.sh", "start", "demo", *extra)
            self.assertEqual(r.returncode, 2, r.stdout + r.stderr)

    def test_script_nao_executa_comando_recebido(self):
        texto = (SCRIPTS / "preview_tunnel.sh").read_text()
        for proibido in ('bash -c "$CMD"', 'exec bash -c "$2"', "CMD="):
            self.assertNotIn(proibido, texto)
        self.assertIn("static_server.py", texto)


class Boot(unittest.TestCase):
    def test_boot_nao_roda_ferramentas_do_projeto(self):
        codigo = "\n".join(l for l in (SCRIPTS / "boot_dashboard.sh").read_text().splitlines()
                           if not l.lstrip().startswith("#"))
        for proibido in ("npx", "npm ", "vite", 'cd "$PROJ"', "node "):
            self.assertNotIn(proibido, codigo)
        self.assertIn("static_server.py", codigo)
        self.assertIn("python3 -I", codigo)


class ServidorEstatico(unittest.TestCase):
    def setUp(self):
        import static_server

        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        base = Path(tmp.name)
        (base / "segredo.txt").write_text("SEGREDO")
        raiz = base / "dist"
        (raiz / "assets").mkdir(parents=True)
        (raiz / "index.html").write_text("INDICE")
        (raiz / "assets" / "app.js").write_text("JS")
        (raiz / ".env").write_text("SEGREDO")
        os.symlink(base / "segredo.txt", raiz / "atalho.txt")
        os.symlink(base, raiz / "pasta")
        self.srv = static_server.criar(raiz, porta=0, hosts_permitidos={"localhost", "127.0.0.1"})
        threading.Thread(target=self.srv.serve_forever, daemon=True).start()
        self.addCleanup(self.srv.server_close)
        self.addCleanup(self.srv.shutdown)

    def pedir(self, caminho, metodo="GET", host=None):
        porta = self.srv.server_address[1]
        c = http.client.HTTPConnection("127.0.0.1", porta, timeout=10)
        c.request(metodo, caminho, headers={"Host": host or f"127.0.0.1:{porta}"})
        r = c.getresponse()
        corpo = r.read().decode(errors="replace")
        c.close()
        return r, corpo

    def test_escuta_so_na_propria_maquina(self):
        self.assertEqual(self.srv.server_address[0], "127.0.0.1")

    def test_serve_arquivos_e_rotas_do_painel(self):
        self.assertEqual(self.pedir("/assets/app.js")[1], "JS")
        for rota in ("/", "/agents", "/tokens?x=1"):
            r, corpo = self.pedir(rota)
            self.assertEqual((r.status, corpo), (200, "INDICE"), rota)
        self.assertEqual(self.pedir("/assets/nao-existe.js")[0].status, 404)

    def test_nada_fora_da_pasta_nem_oculto(self):
        for caminho in ("/../segredo.txt", "/%2e%2e/segredo.txt", "/..%2fsegredo.txt", "/atalho.txt",
                        "/pasta/segredo.txt", "/.env", "/%2eenv", "/assets/", "//etc/passwd"):
            r, corpo = self.pedir(caminho)
            self.assertNotIn("SEGREDO", corpo, caminho)
            self.assertNotIn("root:", corpo, caminho)
            self.assertNotIn("app.js", corpo, caminho)

    def test_so_leitura_e_host_conferido(self):
        for metodo in ("POST", "PUT", "DELETE"):
            self.assertGreaterEqual(self.pedir("/", metodo)[0].status, 400, metodo)
        self.assertEqual(self.pedir("/", host="site-malicioso.example")[0].status, 403)
        r = self.pedir("/")[0]
        self.assertEqual(r.getheader("X-Content-Type-Options"), "nosniff")
        self.assertIsNone(r.getheader("Access-Control-Allow-Origin"))


if __name__ == "__main__":
    unittest.main()
