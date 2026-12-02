"""A4–A10: endurecimento dos scripts (preview sem src/, PID/log, DNS rebinding, npx, build isolado).
Tudo em pastas temporárias; cloudflared, curl e notify são falsos. Nunca plante o PID 1 (nem -1)."""
import json
import os
import shutil
import socket
import subprocess
import sys
import time
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import test_portoes_2a as base  # noqa: E402  (módulo: o loader não acha PreviewSeguro neste arquivo)

URL = base.URL
SCRIPTS = base.SCRIPTS


def _sem_testes_herdados(cls):
    """Mantém só os testes desta classe (a base PreviewSeguro já é testada no módulo dela)."""
    for nome in dir(base.PreviewSeguro):
        if nome.startswith("test_"):
            setattr(cls, nome, None)
    return cls


@_sem_testes_herdados
class PreviewSemSrc(base.PreviewSeguro):
    """A6: o preview público não publica src/ de um projeto com build."""

    def sem_dist(self):
        shutil.rmtree(self.proj / "dist")
        (self.proj / "src").mkdir(exist_ok=True)
        (self.proj / "src" / "index.html").write_text("<main>codigo-fonte</main>")

    def test_projeto_com_build_nao_publica_src(self):
        self.sem_dist()
        (self.proj / "package.json").write_text('{"scripts":{"build":"vite build"}}')
        self.aprovar_verificacao()
        r = self.preview()
        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
        self.assertNotIn(URL, r.stdout)
        self.assertEqual(self.sobras(), [])

    def test_site_estatico_puro_publica_src(self):
        self.sem_dist()
        self.aprovar_verificacao()
        r = self.preview()
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn(URL, r.stdout)

    def test_public_continua_valendo_com_build(self):
        self.sem_dist()
        (self.proj / "package.json").write_text('{"scripts":{"build":"vite build"}}')
        (self.proj / "public").mkdir()
        (self.proj / "public" / "index.html").write_text("<main>publico</main>")
        self.aprovar_verificacao()
        r = self.preview()
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


class PidEstadoSeguro(base.WorkspaceFalso):
    """A5: nada de PID/log previsível em /tmp; `stop` só encerra o processo que é mesmo o sentinela."""

    def setUp(self):
        super().setUp()
        shutil.copy2(SCRIPTS / "sentinel.sh", self.ws / "scripts" / "sentinel.sh")
        stub = self.ws / "scripts" / "notify.sh"
        stub.write_text("#!/usr/bin/env bash\nexit 0\n")
        stub.chmod(0o755)
        self.addCleanup(self.limpar)
        self.filhos = []

    def limpar(self):
        for p in self.filhos:
            if p.poll() is None:
                p.kill()
            p.wait()

    def pidfile(self):
        return self.ws / ".tmp" / "sentinel.pid"

    def stop(self):
        return self.rodar("sentinel.sh", "stop")

    def test_stop_nao_encerra_processo_alheio_do_pidfile(self):
        alheio = subprocess.Popen(["sleep", "60"], start_new_session=True)
        self.filhos.append(alheio)
        self.pidfile().parent.mkdir(parents=True, exist_ok=True)
        self.pidfile().write_text(f"{alheio.pid}\n")
        self.stop()
        time.sleep(0.5)
        self.assertIsNone(alheio.poll(), "o stop matou um processo que não é o sentinela")
        self.assertFalse(self.pidfile().exists())

    def test_stop_ignora_pidfile_com_lixo_ou_pid_perigoso(self):
        self.pidfile().parent.mkdir(parents=True, exist_ok=True)
        for conteudo in ("", "abc", "1", "-1", "0", "1 2", "$(touch /tmp/x)"):
            self.pidfile().write_text(conteudo)
            self.assertEqual(self.stop().returncode, 0, repr(conteudo))

    def test_stop_encerra_o_sentinela_de_verdade(self):
        real = subprocess.Popen(["bash", str(self.ws / "scripts" / "sentinel.sh"), "run", "1000"],
                                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True,
                                env={**os.environ, "HOME": str(self.ws), "OLLAMA_BASE_URL": "http://127.0.0.1:1"})
        self.filhos.append(real)
        for _ in range(100):
            if self.pidfile().exists():
                break
            time.sleep(0.1)
        self.assertTrue(self.pidfile().exists())
        self.stop()
        for _ in range(50):
            if real.poll() is not None:
                break
            time.sleep(0.1)
        self.assertIsNotNone(real.poll(), "o stop não encerrou o sentinela de verdade")

    def test_gateway_nao_usa_tmp_e_guarda_estado_em_pasta_privada(self):
        texto = (SCRIPTS / "start_gateway.sh").read_text()
        self.assertNotIn("/tmp/", texto)
        self.assertIn("mkdir -p -m 700", texto)
        self.assertIn("$HOME/.local/state}/openclaw/gateway", texto)


class PesquisaSemRebinding(unittest.TestCase):
    """A7: o nome é resolvido uma vez, o IP conferido é o IP usado na conexão."""

    def setUp(self):
        sys.path.insert(0, str(SCRIPTS))
        import pesquisar
        self.pesquisar = pesquisar
        self.addCleanup(lambda: setattr(socket, "getaddrinfo", self.original))
        self.original = socket.getaddrinfo

    def dns_que_troca(self):
        """1ª resposta pública, 2ª em diante o endereço interno (ataque de DNS rebinding)."""
        chamadas = []

        def falso(host, porta, *a, **k):
            if host == "rebind.exemplo.com":
                chamadas.append(host)
                ip = "93.184.216.34" if len(chamadas) == 1 else "127.0.0.1"
                return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", (ip, porta or 0))]
            return self.original(host, porta, *a, **k)

        socket.getaddrinfo = falso
        return chamadas

    def test_a_conexao_usa_o_ip_que_foi_conferido(self):
        chamadas = self.dns_que_troca()
        usados = []

        class SessaoFalsa:
            trust_env = True

            def get(self, url, **kw):
                ips = {i[4][0] for i in socket.getaddrinfo("rebind.exemplo.com", 443)}
                usados.append(ips)
                raise RuntimeError("parar aqui: só importa o IP usado")

        import requests
        original_session = requests.Session
        requests.Session = SessaoFalsa
        self.addCleanup(lambda: setattr(requests, "Session", original_session))
        with self.assertRaises(RuntimeError):
            self.pesquisar.baixar("https://rebind.exemplo.com/x")
        self.assertEqual(usados, [{"93.184.216.34"}], "a conexão foi para outro IP que não o conferido")
        self.assertEqual(len(chamadas), 1, "o nome foi resolvido mais de uma vez para a mesma consulta")

    def test_o_ip_fixo_vale_so_dentro_do_bloco(self):
        self.dns_que_troca()
        with self.pesquisar.dns_fixo("rebind.exemplo.com", ["93.184.216.34"]):
            self.assertEqual(socket.getaddrinfo("rebind.exemplo.com", 80)[0][4][0], "93.184.216.34")
        self.assertIs(socket.getaddrinfo.__name__, "falso")

    def test_ip_interno_ou_misto_continua_recusado(self):
        for ips in (["127.0.0.1"], ["93.184.216.34", "10.0.0.5"], ["::1"], []):
            with self.assertRaises(ValueError, msg=str(ips)):
                self.pesquisar.destino_publico("https://parece-publico.com/x", resolver=lambda h, i=ips: i)


class SemNpxSemVersao(base.WorkspaceFalso):
    """A9/A10: nada de `npx` baixando ferramenta sem versão; o verificador usa o que o projeto instalou."""

    def setUp(self):
        super().setUp()
        self.spec("---\nstatus: aprovado\n---\n")
        self.proj = self.ws / "projetos" / "demo"
        (self.proj / "dist").mkdir()
        (self.proj / "dist" / "index.html").write_text("<main>ok</main>")
        (self.proj / "package.json").write_text('{"devDependencies":{"vite":"5.0.0"}}')

    def test_verificador_nao_usa_npx(self):
        codigo = "\n".join(l for l in (SCRIPTS / "verify_frontend.sh").read_text().splitlines()
                           if not l.lstrip().startswith("#"))
        self.assertNotIn("npx", codigo)

    def test_sem_vite_instalado_no_projeto_reprova_sem_baixar_nada(self):
        r = self.rodar("verify_frontend.sh", "demo")
        self.assertNotEqual(r.returncode, 0, r.stdout)
        self.assertIn("vite", r.stdout.lower())
        self.assertIn("npm install", r.stdout)

    def test_playwright_fixado_em_versao_exata(self):
        arquivo = SCRIPTS.parent / ".tools" / "package.json"
        if not arquivo.exists():
            self.skipTest(".tools/ não faz parte da cópia pública")
        pacote = json.loads(arquivo.read_text())
        versao = pacote["dependencies"]["playwright"]
        self.assertRegex(versao, r"^\d+\.\d+\.\d+$", "playwright precisa de versão exata, sem ^ ou ~")

    def test_skill_de_screenshot_nao_usa_npx(self):
        arquivo = SCRIPTS.parent / "skills" / "headless-screenshot-capture" / "SKILL.md"
        if not arquivo.exists():
            self.skipTest("a skill não está nesta cópia")
        texto = arquivo.read_text()
        self.assertNotIn("npx", texto)


class BuildIsolado(unittest.TestCase):
    """A4: `npm run build` roda sem rede, sem a pasta pessoal, sem variáveis de ambiente e só grava no projeto."""

    def setUp(self):
        import tempfile
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.raiz = Path(tmp.name)
        self.casa = self.raiz / "casa"
        (self.casa / ".ssh").mkdir(parents=True)
        (self.casa / ".ssh" / "chave").write_text("SEGREDO-DA-CASA")
        self.proj = self.raiz / "projetos" / "demo"
        self.proj.mkdir(parents=True)
        self.fora = self.raiz / "fora.txt"
        self.escutas = []

    def build(self, js, extra_env=None, script=None):
        (self.proj / "build.js").write_text(js)
        (self.proj / "package.json").write_text('{"scripts":{"build":"node build.js"}}')
        env = {**os.environ, "HOME": str(self.casa), **(extra_env or {})}
        return subprocess.run(["bash", str(script or SCRIPTS / "build_isolado.sh"), str(self.proj)],
                              capture_output=True, text=True, timeout=120, env=env)

    def test_build_comum_funciona_e_grava_no_projeto(self):
        r = self.build('require("fs").mkdirSync("dist",{recursive:true});require("fs").writeFileSync("dist/index.html","<main>ok</main>")')
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertEqual((self.proj / "dist" / "index.html").read_text(), "<main>ok</main>")

    def test_nao_enxerga_a_pasta_pessoal_nem_o_resto_da_maquina(self):
        js = (f'const fs=require("fs");let r="oculto";'
              f'try{{r=fs.readFileSync({str(self.casa / ".ssh" / "chave")!r},"utf8")}}catch(e){{}}'
              f'fs.writeFileSync("achado.txt",r)')
        self.assertEqual(self.build(js).returncode, 0)
        self.assertEqual((self.proj / "achado.txt").read_text(), "oculto")

    def test_nao_grava_fora_do_projeto(self):
        # o /tmp do isolamento é próprio (some no fim): gravar lá é inofensivo; o que importa é o arquivo REAL
        js = (f'const fs=require("fs");let r="negado";'
              f'try{{fs.writeFileSync({str(self.fora)!r},"x")}}catch(e){{}}'
              f'try{{fs.writeFileSync("/usr/bin/intruso","x");r="gravou-em-usr"}}catch(e){{}}'
              f'try{{fs.writeFileSync({str(self.casa / "invasor")!r},"x")}}catch(e){{}}'
              f'fs.writeFileSync("resultado.txt",r)')
        self.assertEqual(self.build(js).returncode, 0)
        self.assertEqual((self.proj / "resultado.txt").read_text(), "negado")
        self.assertFalse(self.fora.exists())
        self.assertFalse((self.casa / "invasor").exists())
        self.assertFalse(Path("/usr/bin/intruso").exists())

    def test_variaveis_de_ambiente_do_verificador_nao_vazam(self):
        js = 'require("fs").writeFileSync("env.txt", String(process.env.OPENCLAW_SEGREDO_TESTE))'
        self.assertEqual(self.build(js, {"OPENCLAW_SEGREDO_TESTE": "token-xyz"}).returncode, 0)
        self.assertEqual((self.proj / "env.txt").read_text(), "undefined")

    def test_sem_rede_nem_para_o_localhost_da_maquina(self):
        import threading
        servidor = socket.socket()
        servidor.bind(("127.0.0.1", 0))
        servidor.listen(5)
        servidor.settimeout(3)
        self.addCleanup(servidor.close)
        recebidas = []

        def aceitar():
            try:
                c, _ = servidor.accept()
                recebidas.append(1)
                c.close()
            except OSError:
                pass

        t = threading.Thread(target=aceitar)
        t.start()
        porta = servidor.getsockname()[1]
        js = (f'const s=require("net").connect({porta},"127.0.0.1");'
              f's.on("connect",()=>{{require("fs").writeFileSync("rede.txt","conectou");s.destroy()}});'
              f's.on("error",()=>require("fs").writeFileSync("rede.txt","sem rede"))')
        self.assertEqual(self.build(js).returncode, 0)
        t.join()
        self.assertEqual((self.proj / "rede.txt").read_text(), "sem rede")
        self.assertEqual(recebidas, [])

    def test_falha_do_build_devolve_codigo_de_erro(self):
        self.assertNotEqual(self.build("process.exit(3)").returncode, 0)

    def test_sem_bwrap_o_build_nao_roda_e_diz_como_liberar(self):
        r = self.build('require("fs").writeFileSync("rodou.txt","x")', {"OPENCLAW_BWRAP": "/nao/existe/bwrap"})
        self.assertEqual(r.returncode, 97, r.stdout + r.stderr)
        self.assertIn("OPENCLAW_BUILD_SEM_ISOLAMENTO", r.stderr)
        self.assertFalse((self.proj / "rodou.txt").exists())

    def test_liberar_sem_isolamento_roda_avisando(self):
        r = self.build('require("fs").writeFileSync("rodou.txt","x")',
                       {"OPENCLAW_BWRAP": "/nao/existe/bwrap", "OPENCLAW_BUILD_SEM_ISOLAMENTO": "1"})
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn("SEM ISOLAMENTO", r.stderr)
        self.assertTrue((self.proj / "rodou.txt").exists())

    def test_verificador_usa_o_build_isolado(self):
        codigo = "\n".join(l for l in (SCRIPTS / "verify_frontend.sh").read_text().splitlines()
                           if not l.lstrip().startswith("#"))
        self.assertIn("build_isolado.sh", codigo)
        self.assertNotIn("timeout 600 npm run build", codigo)


if __name__ == "__main__":
    unittest.main()
