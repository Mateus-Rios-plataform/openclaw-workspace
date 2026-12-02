#!/usr/bin/env python3
"""Servidor estático somente leitura, para o painel e para o preview.

Não executa nada da pasta servida, escuta apenas em 127.0.0.1, não lista diretórios, não entrega
arquivos ocultos nem nada que resolva para fora da raiz (inclusive por atalho).
Uso: python3 -I static_server.py --root DIR [--port N] [--port-file F] [--local-hosts]
"""
import argparse
import mimetypes
import os
import shutil
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote

HOSTS_LOCAIS = {"localhost", "127.0.0.1"}


def dentro(raiz: str, caminho: str) -> bool:
    return caminho == raiz or caminho.startswith(raiz + os.sep)


def criar(raiz: Path, porta: int = 0, hosts_permitidos: set[str] | None = None) -> ThreadingHTTPServer:
    base = os.path.realpath(raiz)

    class Pedido(BaseHTTPRequestHandler):
        server_version, sys_version, timeout = "estatico", "", 30

        def log_message(self, *args):
            pass

        def do_GET(self):
            self.responder(corpo=True)

        def do_HEAD(self):
            self.responder(corpo=False)

        def abrir(self, relativo: str):
            """Abre e confere o destino REAL do arquivo já aberto (resiste a troca de atalho no meio)."""
            try:
                fd = os.open(os.path.join(base, relativo), os.O_RDONLY | os.O_NONBLOCK)
            except OSError:
                return None
            real = os.path.realpath(f"/proc/self/fd/{fd}")
            partes = os.path.relpath(real, base).split(os.sep)
            if not dentro(base, real) or not os.path.isfile(real) or any(
                    p.startswith(".") or p == "node_modules" for p in partes):
                os.close(fd)
                return None
            return os.fdopen(fd, "rb"), real

        def responder(self, corpo: bool):
            if hosts_permitidos is not None:
                host = (self.headers.get("Host") or "").rsplit(":", 1)[0].lower()
                if host not in hosts_permitidos:  # bloqueia DNS rebinding contra o painel local
                    return self.send_error(403)
            caminho = unquote(self.path.split("?", 1)[0].split("#", 1)[0])
            partes = [p for p in caminho.split("/") if p]
            if "\0" in caminho or "\\" in caminho or any(p.startswith(".") or p == "node_modules" for p in partes):
                return self.send_error(404)
            relativo = "/".join(partes) or "index.html"
            achado = self.abrir(relativo)
            if achado is None:
                alvo = os.path.realpath(os.path.join(base, relativo))
                # rotas do painel (sem extensão) recebem o index.html; arquivo ausente ou externo é 404
                if not dentro(base, alvo) or "." in (partes[-1] if partes else ""):
                    return self.send_error(404)
                achado = self.abrir("index.html")
                if achado is None:
                    return self.send_error(404)
            arquivo, real = achado
            with arquivo:
                self.send_response(200)
                self.send_header("Content-Type", mimetypes.guess_type(real)[0] or "application/octet-stream")
                self.send_header("Content-Length", str(os.fstat(arquivo.fileno()).st_size))
                self.send_header("X-Content-Type-Options", "nosniff")
                self.send_header("Referrer-Policy", "no-referrer")
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                if corpo:
                    shutil.copyfileobj(arquivo, self.wfile)

    return ThreadingHTTPServer(("127.0.0.1", porta), Pedido)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--root", required=True)
    ap.add_argument("--port", type=int, default=0)
    ap.add_argument("--port-file", help="grava a porta escolhida depois de começar a escutar")
    ap.add_argument("--local-hosts", action="store_true", help="aceita apenas Host localhost/127.0.0.1")
    args = ap.parse_args()
    if not (Path(args.root) / "index.html").is_file():
        print("raiz sem index.html")
        return 1
    servidor = criar(Path(args.root), args.port, HOSTS_LOCAIS if args.local_hosts else None)
    if args.port_file:
        Path(args.port_file).write_text(str(servidor.server_address[1]))
    print(f"servindo em 127.0.0.1:{servidor.server_address[1]}", flush=True)
    servidor.serve_forever()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
