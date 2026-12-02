#!/usr/bin/env python3
"""Monta uma cópia LIMPA do workspace (e do Control Center) para publicação open source.

Uso:  python3 -I scripts/exportar_publico.py <pasta-destino> [--control-center <pasta>] [--contrato <arquivo.md>]

- Só copia arquivos versionados (git ls-files) do workspace; nunca lê .env, config/local.env com valores
  no resultado, openclaw.json, credentials/, vault/ nem o cofre.
- Descobre em tempo de execução os dados pessoais desta máquina (telefone, usuário, caminhos, IP do
  Ollama, e-mails) e os troca por marcadores. Nenhum valor pessoal fica escrito neste script.
- Ao final VERIFICA a cópia: se qualquer dado pessoal sobrar, apaga a pasta e sai com erro (sem imprimir o valor).
"""
import argparse
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
EXCLUIR_WORKSPACE = ('_desativados/', 'checklist.txt', 'plugin-skills/', 'scripts/resume_control_center.sh',
                     'scripts/retry_tdd_api.sh', 'docs/PROMPT-dashboard-visual.md')
EXCLUIR_SUFIXOS = ('.bak',)
CC_EXCLUIR_DIRS = {'node_modules', 'dist', '.tmp', '.git', 'coverage'}
CC_EXCLUIR_ARQ = {'.DS_Store'}
RAIZ_EXPR = '"$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"'


def sh(*args, cwd=None):
    return subprocess.run(args, cwd=cwd, capture_output=True, text=True, check=False).stdout


def descobrir_sensiveis():
    """Devolve {'telefone': regex, 'literais': [(texto, marcador)], 'regex': [(regex, marcador)]}."""
    literais, regexes = [], []
    # telefone: sai do valor padrão antigo em env.sh ou da variável de ambiente; nunca fica escrito aqui
    fonte = os.environ.get('WHATSAPP_TARGET', '')
    env_sh = RAIZ / 'scripts' / 'env.sh'
    if env_sh.exists():
        m = re.search(r'WHATSAPP_TARGET:-(\+?\d{10,15})', env_sh.read_text(encoding='utf-8'))
        fonte = fonte or (m.group(1) if m else '')
    digitos = re.sub(r'\D', '', fonte)
    if len(digitos) < 10:
        sys.exit('não achei o telefone do operador para limpar: exporte WHATSAPP_TARGET=+55... e rode de novo')
    if len(digitos) >= 10:
        nacional = digitos[-10:]
        ddd, ultimos8, ultimos4 = nacional[:2], nacional[-8:], nacional[-4:]
        sep = r'[\s().\-]*'
        # 1º: o número nacional inteiro; 2º: o padrão mascarado (DDD + bolinhas + 4 finais); 3º: os 8 últimos dígitos
        regexes.append((re.compile(r'(?:\+?\s*55' + sep + r')?' + sep.join(nacional)), '<WHATSAPP_OPERADOR>'))
        mascarado = (r'(?:\+?\s*55' + sep + r')?\(?' + ddd + r'\)?[\s\-]*[\u2022*xX\u00b7.]{2,}[\s\-]*[\u2022*xX\u00b7.]*[\s\-]*' + ultimos4)
        regexes.append((re.compile(mascarado), '+55 11 \u2022\u2022\u2022\u2022-0000'))
        regexes.append((re.compile(r'(?<!\d)' + sep.join(ultimos8) + r'(?!\d)'), '<WHATSAPP_OPERADOR>'))
    home = str(Path.home())
    usuario = Path.home().name
    literais.append((home, '/home/<USUARIO>'))
    if usuario:
        regexes.append((re.compile(r'(?<![A-Za-z0-9_.-])' + re.escape(usuario) + r'(?![A-Za-z0-9_.-])'), '<USUARIO>'))
    regexes.append((re.compile(r'(?<![\w.@-])/home/(?!<USUARIO>)[A-Za-z0-9_.-]+'), '/home/<USUARIO>'))
    # usuário do Windows: nome da pasta em /mnt/c/Users/<nome>
    regexes.append((re.compile(r'/mnt/c/Users/[^/\s"\'`]+'), '/mnt/c/Users/<USUARIO_WINDOWS>'))
    alvo = (RAIZ / 'projetos')
    if alvo.is_symlink():
        m = re.search(r'/mnt/c/Users/([^/]+)', os.readlink(alvo))
        if m:
            literais.append((m.group(1), '<USUARIO_WINDOWS>'))
    # IP/host do Ollama desta máquina
    local = RAIZ / 'config' / 'local.env'
    if local.exists():
        m = re.search(r'^OLLAMA_BASE_URL=(\S+)', local.read_text(encoding='utf-8'), re.M)
        if m:
            host = re.sub(r'^https?://', '', m.group(1)).split('/')[0]
            if host and not host.startswith(('127.0.0.1', 'localhost')):
                literais.append((host, '<ollama-local>:11434'))
                literais.append((host.split(':')[0], '<ollama-local>'))
    # e-mails e nome do git
    for chave in ('user.email', 'user.name'):
        v = sh('git', 'config', '--get', chave, cwd=RAIZ).strip()
        if len(v) > 3:
            literais.append((v, '<AUTOR>'))
    regexes.append((re.compile(r'[A-Za-z0-9._%+-]+@gmail\.com'), '<EMAIL>'))
    # ordem: telefone e caminhos longos antes dos curtos
    literais.sort(key=lambda t: -len(t[0]))
    return literais, regexes


def limpar_texto(texto, nome, literais, regexes):
    if nome.endswith('.sh'):
        texto = re.sub(r'"/home/[^/"]+/openclaw-workspace/projetos/openclaw-control-center"',
                       '"$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"', texto)
        texto = re.sub(r'"/home/[^/"]+/openclaw-workspace"', RAIZ_EXPR, texto)
        texto = re.sub(r'(?m)^(\s*cd )/home/[^/\s]+/openclaw-workspace\b', lambda m: m.group(1) + RAIZ_EXPR, texto)
    if nome == '.gitignore':
        # na cópia pública o Control Center é versionado; os demais projetos continuam fora
        texto = re.sub(r'(?m)^projetos\s*$', 'projetos/*\n!projetos/openclaw-control-center', texto)
        # pastas de estado só valem na raiz (src/components/agents e src/components/logs são código)
        texto = re.sub(r'(?m)^(credentials|client|control|agents|state|tmp|cache|logs|media|npm|vault-local)/\s*$', r'/\1/', texto)
        if '*.bak' not in texto:
            texto += '\n# backups\n*.bak\n'
    if nome == 'scripts/env.sh':
        texto = re.sub(r'(?m)^export WHATSAPP_TARGET=.*$',
                       'if [[ -z "${WHATSAPP_TARGET:-}" && -f "$WORKSPACE/config/local.env" ]]; then\n'
                       '  WHATSAPP_TARGET="$(sed -n \'s/^WHATSAPP_TARGET=//p\' "$WORKSPACE/config/local.env" | tail -1)"\n'
                       'fi\n'
                       'export WHATSAPP_TARGET="${WHATSAPP_TARGET:-}"   # defina em config/local.env (nunca no Git)',
                       texto)
    texto = re.sub(r'(?<![\w.@-])/home/[^/\s"\']+/openclaw-workspace', '<WORKSPACE_DIR>', texto)
    for padrao, marcador in regexes[:3]:  # telefone primeiro (nacional, mascarado, 8 últimos)
        texto = padrao.sub(marcador, texto)
    for valor, marcador in literais:
        texto = texto.replace(valor, marcador)
    for padrao, marcador in regexes[3:]:
        texto = padrao.sub(marcador, texto)
    if nome == 'openclaw.example.json':
        texto = re.sub(r'("whatsapp:<WHATSAPP_OPERADOR>"),(\s*)"whatsapp:<WHATSAPP_OPERADOR>"', r'\1', texto)
    return texto


def ajustar_modo(origem, destino):
    # drvfs/WSL marca tudo como 777: só scripts ficam executáveis; o resto vira 644
    executavel = origem.suffix in ('.sh', '.py', '.cjs') and os.access(origem, os.X_OK)
    destino.chmod(0o755 if executavel else 0o644)


def copiar(origem, destino, nome, literais, regexes):
    destino.parent.mkdir(parents=True, exist_ok=True)
    dados = origem.read_bytes()
    if nome == 'scripts/exportar_publico.py':  # as expressões regulares dele não podem ser reescritas
        destino.write_bytes(dados)
        ajustar_modo(origem, destino)
        return
    try:
        texto = dados.decode('utf-8')
    except UnicodeDecodeError:
        destino.write_bytes(dados)
        ajustar_modo(origem, destino)
        return
    destino.write_text(limpar_texto(texto, nome, literais, regexes), encoding='utf-8')
    ajustar_modo(origem, destino)


def exportar_workspace(dest, literais, regexes):
    arquivos = sh('git', 'ls-files', '-z', '--cached', '--others', '--exclude-standard', cwd=RAIZ).split('\0')
    copiados = 0
    for rel in filter(None, arquivos):
        if rel.startswith(EXCLUIR_WORKSPACE) or rel.endswith(EXCLUIR_SUFIXOS) or rel in EXCLUIR_WORKSPACE:
            continue
        origem = RAIZ / rel
        if origem.is_symlink():
            alvo = os.readlink(origem)
            if alvo.rstrip('/').endswith('openclaw-workspace/skills'):
                profundidade = rel.count('/')
                (dest / rel).parent.mkdir(parents=True, exist_ok=True)
                os.symlink('../' * profundidade + 'skills', dest / rel)
                copiados += 1
            continue  # demais links apontam para fora do repositório: não publicar
        if not origem.is_file():
            continue
        copiar(origem, dest / rel, rel, literais, regexes)
        copiados += 1
    return copiados


def exportar_control_center(dest, pasta, literais, regexes):
    copiados = 0
    base = Path(pasta).resolve()
    for atual, dirs, arqs in os.walk(base):
        dirs[:] = [d for d in dirs if d not in CC_EXCLUIR_DIRS]
        for a in arqs:
            origem = Path(atual) / a
            if a in CC_EXCLUIR_ARQ or a.endswith(('.log', '.bak')) or origem.is_symlink():
                continue
            rel = origem.relative_to(base).as_posix()
            copiar(origem, dest / 'projetos' / 'openclaw-control-center' / rel,
                   'projetos/openclaw-control-center/' + rel, literais, regexes)
            copiados += 1
    return copiados


def verificar(dest, literais, regexes):
    """Procura qualquer resto de dado pessoal na cópia. Não imprime o valor, só arquivo:linha e o tipo."""
    achados = []
    padroes = [(p, 'telefone (inteiro ou parcial)') for p, _ in regexes[:3]]
    padroes += [(re.compile(re.escape(v)), 'valor pessoal') for v, _ in literais if len(v) >= 4]
    padroes.append((re.compile(r'(?<![\w.@-])/home/(?!<USUARIO>)[A-Za-z0-9_.-]+'), 'caminho /home'))
    padroes.append((re.compile(r'/mnt/c/Users/(?!<USUARIO_WINDOWS>)[^/\s"\']+'), 'caminho Windows'))
    padroes.append((re.compile(r'[A-Za-z0-9._%+-]+@gmail\.com'), 'e-mail'))
    for caminho in dest.rglob('*'):
        rel = caminho.relative_to(dest).as_posix()
        if caminho.is_symlink():
            alvo = os.readlink(caminho)
            if alvo.startswith('/'):
                achados.append((rel, 0, 'symlink absoluto'))
            continue
        if not caminho.is_file():
            continue
        for padrao, tipo in padroes:
            if padrao.search(rel):
                achados.append((rel, 0, tipo + ' no nome'))
        try:
            linhas = caminho.read_text(encoding='utf-8').splitlines()
        except (UnicodeDecodeError, OSError):
            continue
        for n, linha in enumerate(linhas, 1):
            for padrao, tipo in padroes:
                # o exportador contém as próprias expressões de caminho; só os valores pessoais valem para ele
                if rel == 'scripts/exportar_publico.py' and tipo in ('caminho /home', 'caminho Windows', 'e-mail'):
                    continue
                if padrao.search(linha):
                    achados.append((rel, n, tipo))
    return achados


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('destino')
    ap.add_argument('--control-center', default=str(RAIZ / 'projetos' / 'openclaw-control-center'))
    ap.add_argument('--contrato', default=None, help='contrato da API (markdown) a copiar para docs/control-center/')
    args = ap.parse_args()
    dest = Path(args.destino).expanduser().resolve()
    if dest.exists() and any(dest.iterdir()):
        sys.exit('destino existe e não está vazio; escolha outra pasta')
    dest.mkdir(parents=True, exist_ok=True)
    literais, regexes = descobrir_sensiveis()
    n1 = exportar_workspace(dest, literais, regexes)
    n2 = exportar_control_center(dest, args.control_center, literais, regexes) if Path(args.control_center).is_dir() else 0
    if args.contrato and Path(args.contrato).is_file():
        copiar(Path(args.contrato), dest / 'docs' / 'control-center' / 'API-CONTRATO.md', 'API-CONTRATO.md', literais, regexes)
    achados = verificar(dest, literais, regexes)
    if achados:
        for rel, n, tipo in achados[:50]:
            print(f'RESTO PESSOAL: {rel}:{n} ({tipo})', file=sys.stderr)
        shutil.rmtree(dest)
        sys.exit(f'{len(achados)} resto(s) de dado pessoal; a cópia foi apagada')
    print(f'ok: {n1} arquivos do workspace, {n2} do Control Center em {dest}')


if __name__ == '__main__':
    main()
