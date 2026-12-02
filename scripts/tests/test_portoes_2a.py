"""Falhas graves do pacote 2: digital que falha, atalhos no portão e estado do preview.

Tudo em pastas temporárias. cloudflared, curl e notify são falsos: nada sai para a rede.
ATENÇÃO: nunca plante o PID 1 (nem -1) nestes testes; um código com defeito encerraria todos os processos.
"""
import os
import signal
import stat
import subprocess
import sys
import time
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from test_portoes import SCRIPTS, WorkspaceFalso  # noqa: E402

PNG = b"\x89PNG\r\n\x1a\n" + b"imagem-falsa"
URL = "https://abc-def-ghi.trycloudflare.com"


def vivo(pid: int) -> bool:
    try:
        return Path(f"/proc/{pid}/stat").read_text().split(") ")[1][0] != "Z"
    except OSError:
        return False


class Base(WorkspaceFalso):
    def setUp(self):
        super().setUp()
        self.fora = self.ws / "fora"          # arquivos "do operador", que nada pode tocar
        self.fora.mkdir()
        self.alvo = self.fora / "arquivo-do-operador"
        self.alvo.write_text("INTACTO")
        self.spec_path = self.spec("---\nstatus: aprovado\n---\n# corpo\n")
        self.proj = self.ws / "projetos" / "demo"
        (self.proj / "dist").mkdir()
        (self.proj / "dist" / "index.html").write_text("<main>painel</main>")
        (self.proj / ".tmp").mkdir()

    def aprovar_verificacao(self):
        r = self.rodar("verify_frontend.sh", "demo", "--fingerprint")
        self.assertEqual(r.returncode, 0, r.stderr)
        c = subprocess.run(["python3", "-I", str(self.ws / "scripts" / "carimbo.py"), "assinar", "demo", r.stdout.strip()],
                           capture_output=True, text=True, timeout=30)
        self.assertEqual(c.returncode, 0, c.stderr)
        (self.proj / ".tmp" / "verify.ok").write_text(c.stdout)

    def ilegivel(self):
        p = self.proj / "src" / "ilegivel"
        p.write_text("x")
        p.chmod(0)
        self.addCleanup(p.chmod, 0o600)


class DigitalQueFalha(Base):
    def test_check_reprova_quando_o_calculo_falha(self):
        self.ilegivel()
        for conteudo in ("", "\n", "lixo"):
            (self.proj / ".tmp" / "verify.ok").write_text(conteudo)
            self.assertNotEqual(self.rodar("verify_frontend.sh", "demo", "--check").returncode, 0, repr(conteudo))

    def test_portao_visual_fica_fechado_quando_o_calculo_falha(self):
        self.ilegivel()
        (self.proj / ".tmp" / "verify.ok").write_text("")
        self.assertNotEqual(self.rodar("gate.sh", "ui", "demo").returncode, 0)
        self.assertNotIn("ui_aprovada", self.spec_path.read_text())

    def test_aprovacao_vazia_nunca_vale(self):
        (self.proj / ".tmp" / "verify.ok").write_text("")
        self.assertNotEqual(self.rodar("verify_frontend.sh", "demo", "--check").returncode, 0)

    def test_portao_visual_abre_quando_esta_tudo_certo(self):
        self.aprovar_verificacao()
        self.assertEqual(self.rodar("verify_frontend.sh", "demo", "--check").returncode, 0)
        r = self.rodar("gate.sh", "ui", "demo")
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        texto = self.spec_path.read_text()
        self.assertEqual(texto.count("ui_aprovada: true"), 1)
        self.assertIn("data_aprovacao_ui: ", texto)


class GravacaoDoPortao(Base):
    def setUp(self):
        super().setUp()
        self.spec_path.write_text("---\nstatus: pending_approval\n---\n# corpo controlado\n")

    def test_atalho_plantado_no_temporario_nao_e_seguido(self):
        os.symlink(self.alvo, self.spec_path.with_name("01-SPEC.md.tmp"))
        self.rodar("gate.sh", "plano", "demo")
        self.assertEqual(self.alvo.read_text(), "INTACTO")
        self.assertFalse(self.spec_path.is_symlink())

    def test_spec_que_e_atalho_e_recusada(self):
        externo = self.fora / "outra.md"
        externo.write_text("---\nstatus: pending_approval\n---\n")
        self.spec_path.unlink()
        os.symlink(externo, self.spec_path)
        self.assertNotEqual(self.rodar("gate.sh", "plano", "demo").returncode, 0)
        self.assertEqual(externo.read_text(), "---\nstatus: pending_approval\n---\n")

    def test_pasta_do_projeto_que_e_atalho_e_recusada(self):
        externa = self.fora / "pasta"
        externa.mkdir()
        (externa / "01-SPEC.md").write_text("---\nstatus: pending_approval\n---\n")
        os.symlink(externa, self.spec_path.parent.parent / "falso")
        self.assertNotEqual(self.rodar("gate.sh", "plano", "falso").returncode, 0)
        self.assertNotIn("aprovado_por", (externa / "01-SPEC.md").read_text())

    def test_aprovacao_completa_preserva_permissao_e_nao_deixa_temporario(self):
        self.spec_path.chmod(0o640)
        self.assertEqual(self.rodar("gate.sh", "plano", "demo").returncode, 0)
        texto = self.spec_path.read_text()
        for chave in ("status: aprovado", 'aprovado_por: "Operador"', "data_aprovacao: "):
            self.assertIn(chave, texto)
        self.assertEqual(stat.S_IMODE(self.spec_path.stat().st_mode), 0o640)
        self.assertEqual([p.name for p in self.spec_path.parent.iterdir()], ["01-SPEC.md"])

    def test_falha_de_escrita_nao_deixa_aprovacao_pela_metade(self):
        antes = self.spec_path.read_text()
        self.spec_path.parent.chmod(0o500)
        self.addCleanup(self.spec_path.parent.chmod, 0o700)
        self.assertNotEqual(self.rodar("gate.sh", "plano", "demo").returncode, 0)
        self.assertEqual(self.spec_path.read_text(), antes)

    def test_cabecalho_fechado_sem_quebra_de_linha_final(self):
        self.spec_path.write_text("---\nstatus: pending_approval\n---")
        self.assertEqual(self.rodar("gate.sh", "plano", "demo").returncode, 0)
        self.assertEqual(self.rodar("gate.sh", "check", "demo", "plano").returncode, 0)

    def test_grava_o_cabecalho_uma_unica_vez(self):
        codigo = (SCRIPTS / "gate.sh").read_text()
        self.assertEqual(codigo.count("os.replace"), 1)
        bloco = codigo[codigo.index('case "$ACT" in'):]
        self.assertEqual([bloco.split("ui)")[0].count("gravar "), bloco.split("ui)")[1].count("gravar ")], [1, 1])


class PreviewSeguro(Base):
    def setUp(self):
        super().setUp()
        self.aprovar_verificacao()
        self.casa = self.ws / "casa"
        bin_ = self.casa / ".local" / "bin"
        falsos = self.ws / "falsos"
        bin_.mkdir(parents=True)
        falsos.mkdir()
        self.tunel_args = self.ws / "tunel-args.txt"
        self.executavel(bin_ / "cloudflared",
                        f'#!/usr/bin/env bash\necho "$*" >> "{self.tunel_args}"\n'
                        f'[[ -f "{self.ws}/tunel-quebrado" ]] && exit 1\necho "{URL}"\nsleep 120\n')
        self.executavel(falsos / "curl",
                        '#!/usr/bin/env bash\nfor a in "$@"; do [[ "$a" == https://* ]] && { printf 200; exit 0; }; done\n'
                        'exec /usr/bin/curl "$@"\n')
        self.executavel(self.ws / "scripts" / "notify.sh",
                        f'#!/usr/bin/env bash\nshift; for f in "$@"; do echo "$f" >> "{self.ws}/enviados.txt"; '
                        f'cat "$f" >> "{self.ws}/conteudo-enviado.bin"; done\n')
        (self.ws / "scripts" / "static_server.py").write_bytes((SCRIPTS / "static_server.py").read_bytes())
        with open(self.ws / "scripts" / "env.sh", "a") as f:
            f.write(f'export PATH="{falsos}:$PATH"\n')
        self.addCleanup(self.encerrar_sobras)

    @staticmethod
    def executavel(caminho, texto):
        caminho.write_text(texto)
        caminho.chmod(0o755)

    def sobras(self):
        achados = []
        for p in Path("/proc").iterdir():
            if p.name.isdigit() and int(p.name) != os.getpid():
                try:
                    cmd = (p / "cmdline").read_bytes().decode(errors="replace")
                except OSError:
                    continue
                if str(self.ws) in cmd and ("static_server.py" in cmd or "cloudflared" in cmd) and vivo(int(p.name)):
                    achados.append(int(p.name))
        return achados

    def encerrar_sobras(self):
        for pid in self.sobras():
            try:
                os.killpg(pid, signal.SIGKILL)
            except OSError:
                try:
                    os.kill(pid, signal.SIGKILL)
                except OSError:
                    pass

    def preview(self, acao="start"):
        return subprocess.run(["bash", str(self.ws / "scripts" / "preview_tunnel.sh"), acao, "demo"],
                              capture_output=True, text=True, timeout=90, env={**os.environ, "HOME": str(self.casa)})

    def estado(self):
        return self.casa / ".local" / "state" / "openclaw" / "preview" / "demo"

    def vitima(self):
        p = subprocess.Popen(["sleep", "60"], start_new_session=True)
        self.addCleanup(p.wait)
        self.addCleanup(p.kill)
        return p.pid

    def enviado(self):
        f = self.ws / "conteudo-enviado.bin"
        return f.read_bytes() if f.exists() else b""

    def test_estado_fica_fora_do_projeto_e_stop_encerra_tudo(self):
        r = self.preview()
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn(URL, r.stdout)
        self.assertEqual(sorted(p.name for p in (self.proj / ".tmp").iterdir()), ["verify.ok"])
        self.assertEqual(stat.S_IMODE(self.estado().stat().st_mode), 0o700)
        self.assertGreaterEqual(len(self.sobras()), 1)
        self.assertEqual(self.preview("stop").returncode, 0)
        time.sleep(1)
        self.assertEqual(self.sobras(), [])

    def test_porta_plantada_no_projeto_e_ignorada(self):
        (self.proj / ".tmp" / "server.port").write_text("18789")
        r = self.preview()
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        argumentos = self.tunel_args.read_text()
        self.assertNotIn("18789", argumentos)
        porta = (self.estado() / "server.port").read_text().strip()
        self.assertIn(f"http://127.0.0.1:{porta}", argumentos)

    def test_pid_plantado_no_projeto_nao_mata_nada(self):
        alvo = self.vitima()
        for nome in ("server.pid", "tunnel.pid"):
            (self.proj / ".tmp" / nome).write_text(str(alvo))
        self.preview("stop")
        r = self.preview()
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.preview("stop")
        self.assertTrue(vivo(alvo))

    def test_pid_estranho_no_estado_nao_e_encerrado(self):
        alvo = self.vitima()
        self.estado().mkdir(parents=True)
        for valor in (str(alvo), "0", "abc", ""):
            (self.estado() / "server.pid").write_text(valor)
            (self.estado() / "tunnel.pid").write_text(valor)
            self.assertEqual(self.preview("stop").returncode, 0, repr(valor))
            self.assertTrue(vivo(alvo), repr(valor))

    def test_falha_do_tunel_nao_deixa_processo_aberto(self):
        (self.ws / "tunel-quebrado").write_text("1")
        self.assertNotEqual(self.preview().returncode, 0)
        time.sleep(1)
        self.assertEqual(self.sobras(), [])

    def test_envia_apenas_png_verdadeiro(self):
        (self.proj / ".tmp" / "preview.png").write_bytes(PNG)
        (self.proj / ".tmp" / "mobile.png").write_text("isto nao e uma imagem: SEGREDO")
        self.assertEqual(self.preview().returncode, 0)
        self.assertIn(b"imagem-falsa", self.enviado())
        self.assertNotIn(b"SEGREDO", self.enviado())

    def test_print_que_e_atalho_nao_e_enviado(self):
        segredo = self.fora / "chave"
        segredo.write_bytes(PNG + b"SEGREDO")
        os.symlink(segredo, self.proj / ".tmp" / "preview.png")
        self.assertEqual(self.preview().returncode, 0)
        self.assertNotIn(b"SEGREDO", self.enviado())

    def test_pasta_de_prints_que_aponta_para_fora_nao_e_lida(self):
        self.preview("stop")
        externa = self.fora / "prints"
        externa.mkdir()
        (externa / "preview.png").write_bytes(PNG + b"SEGREDO")
        (externa / "verify.ok").write_text((self.proj / ".tmp" / "verify.ok").read_text())
        (self.proj / ".tmp" / "verify.ok").unlink()
        (self.proj / ".tmp").rmdir()
        os.symlink(externa, self.proj / ".tmp")
        self.assertEqual(self.preview().returncode, 5, "pasta .tmp que é atalho deve invalidar a aprovação")
        self.assertNotIn(b"SEGREDO", self.enviado())

    def test_atalho_na_caixa_de_saida_nao_sobrescreve_arquivo(self):
        saida = self.ws / "media" / "outbound"
        saida.mkdir(parents=True)
        os.symlink(self.alvo, saida / "demo-preview.png")
        (self.proj / ".tmp" / "preview.png").write_bytes(PNG)
        self.assertEqual(self.preview().returncode, 0)
        self.assertEqual(self.alvo.read_text(), "INTACTO")


if __name__ == "__main__":
    unittest.main()
