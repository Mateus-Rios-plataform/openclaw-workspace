"""Etapa 2A-3: os cinco itens de fechamento. Pastas temporárias; navegador, cloudflared e notify falsos.
ATENÇÃO: nunca plante o PID 1 (nem -1)."""
import os
import signal
import subprocess
import sys
import time
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from test_portoes_2a import PNG, URL, PreviewSeguro  # noqa: E402
from test_portoes_2a2 import Execucao  # noqa: E402


class Aprovacao(Execucao):
    def iniciar(self):
        return subprocess.Popen(["bash", str(self.ws / "scripts" / "verify_frontend.sh"), "demo"],
                                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                                env={**os.environ, "HOME": str(self.casa)})

    def valida(self):
        return self.rodar("verify_frontend.sh", "demo", "--check").returncode == 0

    # item 1
    def test_aprovacao_antiga_nao_sobrevive_a_reprovacao_mais_recente(self):
        (self.ws / "durante-as-rotas.sh").write_text(
            f'if [[ ! -f "{self.ws}/primeira" ]]; then touch "{self.ws}/primeira"; sleep 4; '
            f'else touch "{self.ws}/reprovar"; fi\n')
        a = self.iniciar()
        self.addCleanup(a.wait)
        for _ in range(100):
            if (self.ws / "primeira").exists():
                break
            time.sleep(0.1)
        b = self.verificar()
        self.assertEqual((a.wait(timeout=60), b.returncode != 0), (0, True))
        self.assertFalse(self.valida())

    # item 3
    def test_arquivo_alterado_durante_o_teste_das_rotas_reprova(self):
        (self.ws / "durante-as-rotas.sh").write_text(
            f'echo "<main>nunca testado</main>" > "{self.proj}/src/index.html"\n')
        r = self.verificar()
        self.assertNotEqual(r.returncode, 0, r.stdout)
        self.assertIn("mudou durante", r.stdout)
        self.assertFalse(self.valida())

    # item 4
    def rotas(self, conteudo):
        (self.proj / ".verify-routes").write_text(conteudo)
        return self.verificar()

    def test_lista_de_rotas_que_e_atalho_e_recusada_sem_mostrar_conteudo(self):
        segredo = self.fora / "historico"
        segredo.write_text("/usr/bin/ferramenta --senha MARCADOR-SECRETO\n")
        for criar in (os.symlink, os.link):
            (self.proj / ".verify-routes").unlink(missing_ok=True)
            criar(segredo, self.proj / ".verify-routes")
            r = self.verificar()
            self.assertNotEqual(r.returncode, 0)
            self.assertNotIn("MARCADOR-SECRETO", r.stdout + r.stderr)
        (self.proj / ".verify-routes").unlink()
        os.symlink(self.fora / "nao-existe", self.proj / ".verify-routes")
        self.assertNotEqual(self.verificar().returncode, 0, "atalho quebrado não pode virar a rota padrão")

    def test_linha_invalida_reprova_sem_repetir_o_conteudo(self):
        for linha in ("logs", "/a b MARCADOR", "/x?y=MARCADOR", "/" + "a" * 300, "/<script>"):
            r = self.rotas("/\n" + linha + "\n")
            self.assertNotEqual(r.returncode, 0, linha)
            self.assertNotIn("MARCADOR", r.stdout + r.stderr)

    def test_quantidade_e_tamanho_sao_limitados(self):
        self.assertNotEqual(self.rotas("".join(f"/r{i}\n" for i in range(60))).returncode, 0)
        self.assertNotEqual(self.rotas("/\n" + "# x\n" * 5000).returncode, 0)

    def test_lista_valida_com_bom_crlf_espacos_e_comentarios_e_aceita(self):
        (self.proj / ".verify-routes").write_bytes("﻿/\r\n# comentário\r\n\r\n  /agents  \r\n/logs".encode())
        r = self.verificar()
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


class Parada(PreviewSeguro):
    def iniciar(self):
        p = subprocess.Popen(["bash", str(self.ws / "scripts" / "preview_tunnel.sh"), "start", "demo"],
                             stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                             env={**os.environ, "HOME": str(self.casa)}, start_new_session=True)
        self.addCleanup(p.wait)
        self.addCleanup(lambda: p.poll() is None and os.killpg(p.pid, signal.SIGKILL))
        return p

    def esperar(self, arquivo):
        for _ in range(120):
            if arquivo.exists():
                return
            time.sleep(0.1)
        self.fail(f"não apareceu: {arquivo.name}")

    def aviso(self, corpo):
        self.executavel(self.ws / "scripts" / "notify.sh",
                        f'#!/usr/bin/env bash\necho chamado >> "{self.ws}/avisos.txt"\n{corpo}\n')

    # item 2
    def test_parar_no_comeco_da_inicializacao_nao_abre_tunel_nem_avisa(self):
        self.executavel(self.ws / "scripts" / "gate.sh",
                        f'#!/usr/bin/env bash\ntouch "{self.ws}/no-portao"; sleep 5; exit 0\n')
        self.aviso("exit 0")
        inicio = self.iniciar()
        self.esperar(self.ws / "no-portao")
        self.assertEqual(self.preview("stop").returncode, 0)
        self.assertNotEqual(inicio.wait(timeout=30), 0)
        self.assertFalse(self.tunel_args.exists(), "o túnel foi aberto depois do pedido de parada")
        self.assertFalse((self.ws / "avisos.txt").exists())
        time.sleep(1)
        self.assertEqual(self.sobras(), [])

    # item 5
    def test_segundo_sinal_nao_interrompe_a_limpeza(self):
        # o túnel falso ignora TERM: a limpeza demora e o segundo sinal chega no meio dela
        self.executavel(self.casa / ".local" / "bin" / "cloudflared",
                        f'#!/usr/bin/env bash\ntrap "" TERM\necho "$*" >> "{self.tunel_args}"\necho "{URL}"\n'
                        'while true; do sleep 1; done\n')
        (self.proj / ".tmp" / "preview.png").write_bytes(PNG)
        self.aviso("sleep 3")
        inicio = self.iniciar()
        self.esperar(self.ws / "avisos.txt")
        inicio.send_signal(signal.SIGTERM)
        time.sleep(4)  # o aviso termina e a limpeza começa
        inicio.send_signal(signal.SIGTERM)
        self.assertNotEqual(inicio.wait(timeout=40), 0)
        time.sleep(1.5)
        self.assertEqual(self.sobras(), [], "sobrou processo após o segundo sinal")
        self.assertEqual(list((self.ws / "media" / "outbound").glob("*.png")), [], "sobrou cópia de imagem")


class SinalDuranteACopia(Parada):
    """O sinal chega enquanto a imagem está sendo copiada para media/outbound."""

    def atrasar_copia(self, quando):
        # python falso: só a chamada que copia o print (python3 -I - <projeto> preview|mobile ...) é atrasada
        pausa = f'touch "{self.ws}/copiando"; sleep 3'
        antes, depois = (pausa, ":") if quando == "antes" else (":", pausa)
        self.executavel(self.ws / "falsos" / "python3",
                        '#!/usr/bin/env bash\n'
                        'if [[ "$2" == "-" && "$3" == */projetos/demo && "$4" == "preview" ]]; then\n'
                        f'  {antes}; /usr/bin/python3 "$@"; rc=$?; {depois}; exit $rc\nfi\n'
                        'exec /usr/bin/python3 "$@"\n')

    def cenario(self, quando, parar):
        for nome in ("preview", "mobile"):
            (self.proj / ".tmp" / f"{nome}.png").write_bytes(PNG)
        self.atrasar_copia(quando)
        self.aviso("exit 0")
        inicio = self.iniciar()
        self.esperar(self.ws / "copiando")
        parar(inicio)
        self.assertNotEqual(inicio.wait(timeout=40), 0)
        time.sleep(4)  # tempo para uma cópia atrasada terminar de gravar
        self.assertEqual(sorted(p.name for p in (self.ws / "media" / "outbound").glob("*.png")), [])
        self.assertFalse((self.ws / "avisos.txt").exists(), "não pode avisar depois do pedido de parada")
        self.assertEqual(self.sobras(), [])

    def pelo_stop(self, _inicio):
        self.assertEqual(self.preview("stop").returncode, 0)

    def test_stop_antes_de_a_imagem_ser_criada(self):
        self.cenario("antes", self.pelo_stop)

    def test_stop_depois_de_criada_e_antes_de_registrada(self):
        self.cenario("depois", self.pelo_stop)

    def test_sinal_para_o_grupo_todo_durante_a_copia(self):
        self.cenario("depois", lambda inicio: os.killpg(inicio.pid, signal.SIGTERM))


for _nome in [n for n in dir(Parada) if n.startswith("test_") and n in vars(Parada)]:
    setattr(SinalDuranteACopia, _nome, None)

# não repetir aqui os testes herdados das outras etapas
for _classe, _base in ((Aprovacao, Execucao), (Parada, PreviewSeguro)):
    for _nome in [n for n in dir(_base) if n.startswith("test_")]:
        setattr(_classe, _nome, None)
del Execucao, PreviewSeguro, _classe, _base, _nome

if __name__ == "__main__":
    unittest.main()
