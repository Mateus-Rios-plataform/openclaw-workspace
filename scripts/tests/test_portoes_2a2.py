"""Etapa 2A-2: modo de execução do verificador e falhas restantes do preview.

Tudo em pastas temporárias; verificador de rotas, cloudflared, curl, openclaw e notify são falsos.
ATENÇÃO: nunca plante o PID 1 (nem -1); um código com defeito encerraria todos os processos.
"""
import os
import shutil
import socket
import stat
import subprocess
import sys
import time
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from test_portoes import SCRIPTS, WorkspaceFalso  # noqa: E402
from test_portoes_2a import PNG, URL, Base, PreviewSeguro, vivo  # noqa: E402

# substitui o navegador: roda os comandos extras do teste, grava os prints e aprova ou reprova
ROTAS_FALSAS = r"""
const fs = require('fs'), path = require('path'), cp = require('child_process')
const [base, saida] = process.argv.slice(2)
const ws = path.resolve(__dirname, '..')
const extra = path.join(ws, 'durante-as-rotas.sh')
if (fs.existsSync(extra)) cp.execFileSync('bash', [extra])
const png = Buffer.concat([Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]), Buffer.from('print-novo')])
for (const n of ['preview.png', 'mobile.png', 'home-desktop.png']) fs.writeFileSync(path.join(saida, n), png)
if (fs.existsSync(path.join(ws, 'reprovar'))) process.exit(1)
console.log('OK /')
"""


class Execucao(Base):
    """Modo de execução do verificador num site estático."""

    def setUp(self):
        super().setUp()
        shutil.rmtree(self.proj / "dist")
        (self.proj / "src" / "index.html").write_text("<main>site de teste</main>")
        (self.ws / "scripts" / "verify_routes.cjs").write_text(ROTAS_FALSAS)
        self.casa = self.ws / "casa"
        self.casa.mkdir()
        self.addCleanup(self.encerrar_sobras)

    def verificar(self):
        return subprocess.run(["bash", str(self.ws / "scripts" / "verify_frontend.sh"), "demo"],
                              capture_output=True, text=True, timeout=120, env={**os.environ, "HOME": str(self.casa)})

    def servidores(self):
        achados = []
        for p in Path("/proc").iterdir():
            if p.name.isdigit() and int(p.name) != os.getpid():
                try:
                    cmd = (p / "cmdline").read_bytes().replace(b"\0", b" ").decode(errors="replace")
                except OSError:
                    continue
                if str(self.ws) in cmd and "http.server" in cmd and vivo(int(p.name)):
                    achados.append(int(p.name))
        return achados

    def encerrar_sobras(self):
        for pid in self.servidores():
            os.kill(pid, 9)

    def test_aprova_publica_os_prints_e_encerra_o_servidor(self):
        r = self.verificar()
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn(b"print-novo", (self.proj / ".tmp" / "preview.png").read_bytes())
        self.assertEqual(self.rodar("verify_frontend.sh", "demo", "--check").returncode, 0)
        time.sleep(0.5)
        self.assertEqual(self.servidores(), [])

    def test_reprovacao_nao_deixa_aprovacao_nem_servidor(self):
        (self.ws / "reprovar").write_text("1")
        self.assertNotEqual(self.verificar().returncode, 0)
        self.assertFalse((self.proj / ".tmp" / "verify.ok").exists())
        time.sleep(0.5)
        self.assertEqual(self.servidores(), [])

    def test_modulos_plantados_no_projeto_nao_sao_executados(self):
        marca = self.fora / "executou"
        veneno = f"open({str(marca)!r}, 'a').write(__name__ + chr(10))\nraise SystemExit(1)\n"
        for nome in ("socket.py", "json.py", "sys.py", "http.py", "argparse.py", "mimetypes.py"):
            (self.proj / nome).write_text(veneno)
        (self.proj / "package.json").write_text('{"scripts":{"build":"true"}}')
        r = self.verificar()
        self.assertFalse(marca.exists(), "código plantado no projeto foi executado")
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)

    def test_pid_trocado_no_projeto_durante_a_verificacao_nao_mata_nada(self):
        vitima = subprocess.Popen(["sleep", "60"], start_new_session=True)
        self.addCleanup(vitima.wait)
        self.addCleanup(vitima.kill)
        (self.ws / "durante-as-rotas.sh").write_text(
            f'echo {vitima.pid} > "{self.proj}/.tmp/verify-server.pid"\n')
        self.assertEqual(self.verificar().returncode, 0)
        time.sleep(0.5)
        self.assertIsNone(vitima.poll(), "o verificador encerrou um processo alheio")
        self.assertEqual(self.servidores(), [])

    def test_atalhos_plantados_no_tmp_nao_sao_seguidos(self):
        (self.proj / "package.json").write_text('{"scripts":{"build":"echo saida-do-build"}}')
        alvos = {}
        for nome in ("build.log", "verify-server.log", "verify-server.pid", "preview.png", "mobile.png",
                     "home-desktop.png", "verify.ok"):
            alvos[nome] = self.fora / f"alvo-{nome}"
            alvos[nome].write_text("INTACTO")
            os.symlink(alvos[nome], self.proj / ".tmp" / nome)
        r = self.verificar()
        for nome, alvo in alvos.items():
            self.assertEqual(alvo.read_text(), "INTACTO", nome)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertFalse((self.proj / ".tmp" / "verify.ok").is_symlink())

    def test_atalho_criado_durante_a_verificacao_nao_e_seguido(self):
        (self.ws / "durante-as-rotas.sh").write_text(
            f'ln -sfn "{self.alvo}" "{self.proj}/.tmp/preview.png"\nln -sfn "{self.alvo}" "{self.proj}/.tmp/verify.ok"\n')
        self.verificar()
        self.assertEqual(self.alvo.read_text(), "INTACTO")

    def test_pasta_tmp_que_e_atalho_e_recusada(self):
        shutil.rmtree(self.proj / ".tmp")
        externa = self.fora / "externa"
        externa.mkdir()
        (externa / "verify.ok").write_text("INTACTO")
        os.symlink(externa, self.proj / ".tmp")
        self.assertNotEqual(self.verificar().returncode, 0)
        self.assertEqual({p.name: p.read_text() for p in externa.iterdir()}, {"verify.ok": "INTACTO"})
        self.assertNotEqual(self.rodar("verify_frontend.sh", "demo", "--check").returncode, 0)


class PastaIlegivel(Base):
    def test_pasta_que_nao_pode_ser_listada_reprova(self):
        for modo in (0o000, 0o111):
            sub = self.proj / "src" / "sub"
            sub.mkdir(exist_ok=True)
            (sub / "a.js").write_text("x")
            sub.chmod(modo)
            try:
                self.assertNotEqual(self.rodar("verify_frontend.sh", "demo", "--fingerprint").returncode, 0, oct(modo))
            finally:
                sub.chmod(0o700)

    def test_raiz_que_nao_pode_ser_listada_reprova(self):
        self.proj.chmod(0o111)
        try:
            self.assertNotEqual(self.rodar("verify_frontend.sh", "demo", "--fingerprint").returncode, 0)
        finally:
            self.proj.chmod(0o700)


class PreviewFalhas(PreviewSeguro):
    def tunel(self, corpo):
        self.executavel(self.casa / ".local" / "bin" / "cloudflared",
                        f'#!/usr/bin/env bash\necho "$*" >> "{self.tunel_args}"\n{corpo}\n')

    def aviso(self, corpo):
        self.executavel(self.ws / "scripts" / "notify.sh",
                        f'#!/usr/bin/env bash\necho chamado >> "{self.ws}/avisos.txt"\n{corpo}\n')

    def sem_sobras(self):
        time.sleep(1)
        self.assertEqual(self.sobras(), [])

    def test_endereco_da_api_no_log_de_erro_nao_e_preview(self):
        self.tunel('echo "failed to request quick Tunnel: Post \\"https://api.trycloudflare.com/tunnel\\": timeout"\nexit 1')
        self.aviso("exit 0")
        r = self.preview()
        self.assertNotEqual(r.returncode, 0, r.stdout)
        self.assertFalse((self.ws / "avisos.txt").exists(), "não pode avisar o operador com URL falsa")
        self.sem_sobras()

    def test_tunel_que_morre_depois_da_url_e_falha(self):
        self.tunel(f'echo "{URL}"\nsleep 1\nexit 1')
        self.executavel(self.ws / "falsos" / "curl",
                        '#!/usr/bin/env bash\nfor a in "$@"; do [[ "$a" == https://* ]] && { sleep 2; printf 530; exit 0; }; done\n'
                        'exec /usr/bin/curl "$@"\n')
        self.aviso("exit 0")
        self.assertNotEqual(self.preview().returncode, 0)
        self.assertFalse((self.ws / "avisos.txt").exists())
        self.sem_sobras()

    def test_falha_no_aviso_encerra_o_preview(self):
        self.aviso("exit 1")
        r = self.preview()
        self.assertNotEqual(r.returncode, 0, r.stdout)
        self.assertTrue((self.ws / "avisos.txt").exists())
        self.sem_sobras()

    def test_parar_funciona_durante_uma_inicializacao_lenta(self):
        self.aviso("sleep 25")
        inicio = subprocess.Popen(["bash", str(self.ws / "scripts" / "preview_tunnel.sh"), "start", "demo"],
                                  stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                                  env={**os.environ, "HOME": str(self.casa)}, start_new_session=True)
        self.addCleanup(inicio.wait)
        self.addCleanup(lambda: inicio.poll() is None and inicio.kill())
        for _ in range(80):
            if (self.ws / "avisos.txt").exists():
                break
            time.sleep(0.25)
        t0 = time.time()
        self.assertEqual(self.preview("stop").returncode, 0)
        self.assertLess(time.time() - t0, 60)
        self.assertNotEqual(inicio.wait(timeout=30), 0)
        self.sem_sobras()

    def test_porta_que_nao_e_do_servidor_e_recusada(self):
        alheio = socket.socket()
        alheio.bind(("127.0.0.1", 0))
        alheio.listen()
        self.addCleanup(alheio.close)
        porta = alheio.getsockname()[1]
        (self.ws / "scripts" / "static_server.py").write_text(
            "import sys, time\nfrom pathlib import Path\n"
            f"Path(sys.argv[sys.argv.index('--port-file') + 1]).write_text('{porta}')\ntime.sleep(30)\n")
        self.assertNotEqual(self.preview().returncode, 0)
        self.assertFalse(self.tunel_args.exists(), "o túnel não pode ser aberto para porta alheia")
        self.sem_sobras()


# as classes herdadas não devem rodar de novo os testes da 2A
for _nome in [n for n in dir(PreviewSeguro) if n.startswith("test_")]:
    setattr(PreviewFalhas, _nome, None)
del PreviewSeguro, Base


class AvisoReal(WorkspaceFalso):
    def test_notify_informa_falha_mesmo_sem_imagem_existente(self):
        shutil.copy2(SCRIPTS / "notify.sh", self.ws / "scripts" / "notify.sh")
        falsos = self.ws / "falsos"
        falsos.mkdir()
        (falsos / "openclaw").write_text("#!/usr/bin/env bash\nexit 1\n")
        (falsos / "openclaw").chmod(0o755)
        (self.ws / "logs").mkdir()
        with open(self.ws / "scripts" / "env.sh", "a") as f:
            f.write(f'export PATH="{falsos}:$PATH"\nexport WHATSAPP_TARGET="destino-falso"\n')
        for args in (["oi"], ["oi", str(self.ws / "nao-existe.png")]):
            self.assertNotEqual(self.rodar("notify.sh", *args).returncode, 0, args)


class GravacaoInterrompida(WorkspaceFalso):
    def test_falha_na_substituicao_nao_altera_a_spec_nem_deixa_temporario(self):
        p = self.spec("---\nstatus: pending_approval\n---\ncorpo\n")
        gate = self.ws / "scripts" / "gate.sh"
        texto = gate.read_text()
        self.assertIn("    os.replace(temporario, caminho)\n", texto)
        gate.write_text(texto.replace("    os.replace(temporario, caminho)\n", "    raise OSError('falha injetada')\n"))
        antes = p.read_bytes()
        self.assertNotEqual(self.rodar("gate.sh", "plano", "demo").returncode, 0)
        self.assertEqual(p.read_bytes(), antes)
        self.assertEqual([x.name for x in p.parent.iterdir()], ["01-SPEC.md"])


if __name__ == "__main__":
    unittest.main()
