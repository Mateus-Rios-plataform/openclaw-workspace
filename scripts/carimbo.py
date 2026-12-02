#!/usr/bin/env python3
"""Carimbo assinado da verificação do front-end (HMAC-SHA256).

  carimbo.py assinar  <slug> <digital>            imprime o carimbo (cria a chave na primeira vez)
  carimbo.py conferir <slug> <digital> <arquivo>  exit 0 só se o arquivo tem o carimbo certo

O carimbo amarra o slug e a digital do projeto a uma chave que o verificador guarda. Só gravar o hash
(o que `verify_frontend.sh --fingerprint` imprime) deixa de bastar. A chave fica em
$OPENCLAW_VERIFY_KEY ou em ~/.config/openclaw/verify.key (pasta 0700, arquivo 0600).

LIMITE: se um agente roda com o mesmo usuário do Linux e tem `exec` ou leitura livre de ~/.config, ele
consegue ler a chave. Para impedir isso, a chave precisa pertencer a outro usuário (ver docs/SEGURANCA.md).
Falha fechada: chave ausente na conferência, atalho, dono errado ou permissão aberta recusam tudo.
"""
import hashlib
import hmac
import os
import re
import secrets
import stat
import sys

PREFIXO = "v1:"
TAMANHO_CHAVE = 32


def erro(msg):
    print(f"carimbo: {msg}", file=sys.stderr)
    sys.exit(1)


def caminho_chave():
    return os.environ.get("OPENCLAW_VERIFY_KEY") or os.path.join(os.path.expanduser("~"), ".config", "openclaw", "verify.key")


def abrir_chave():
    """Lê a chave se ela for um arquivo comum, nosso, 0600 e sem atalho."""
    try:
        fd = os.open(caminho_chave(), os.O_RDONLY | os.O_NOFOLLOW)
    except OSError:
        return None
    with os.fdopen(fd, "rb") as f:
        info = os.fstat(f.fileno())
        if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1 or info.st_uid != os.getuid():
            erro("a chave não é um arquivo comum do seu usuário")
        if stat.S_IMODE(info.st_mode) & 0o077:
            erro("a chave está com permissão aberta (use chmod 600)")
        chave = f.read(1024)
    if len(chave) < TAMANHO_CHAVE:
        erro("a chave é curta demais")
    return chave


def criar_chave():
    caminho = caminho_chave()
    pasta = os.path.dirname(caminho)
    os.makedirs(pasta, mode=0o700, exist_ok=True)
    try:
        fd = os.open(caminho, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
    except FileExistsError:
        erro("a chave já existe mas não pôde ser usada")
    with os.fdopen(fd, "wb") as f:
        f.write(secrets.token_bytes(TAMANHO_CHAVE))
        f.flush()
        os.fsync(f.fileno())


def validar(slug, digital):
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", slug):
        erro("slug inválido")
    if not re.fullmatch(r"[0-9a-f]{64}", digital):
        erro("digital inválida")


def calcular(chave, slug, digital):
    msg = b"openclaw-verify-v1\0" + slug.encode() + b"\0" + digital.encode()
    return PREFIXO + hmac.new(chave, msg, hashlib.sha256).hexdigest()


def main(argv):
    if len(argv) >= 4 and argv[1] == "assinar":
        _, _, slug, digital = argv[:4]
        validar(slug, digital)
        chave = abrir_chave()
        if chave is None:
            criar_chave()
            chave = abrir_chave()
        if chave is None:
            erro("não foi possível usar a chave")
        print(calcular(chave, slug, digital))
        return 0
    if len(argv) >= 5 and argv[1] == "conferir":
        _, _, slug, digital, arquivo = argv[:5]
        validar(slug, digital)
        chave = abrir_chave()
        if chave is None:
            erro("chave ausente: nenhuma verificação vale")
        try:
            fd = os.open(arquivo, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
            with os.fdopen(fd, "rb") as f:
                info = os.fstat(f.fileno())
                if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1:
                    erro("o carimbo não é um arquivo comum")
                lido = f.read(257)
        except OSError:
            erro("carimbo ilegível ou atalho")
        if len(lido) > 256:
            erro("carimbo grande demais")
        esperado = calcular(chave, slug, digital).encode()
        return 0 if hmac.compare_digest(lido.strip(), esperado) else 1
    print(__doc__, file=sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv))
