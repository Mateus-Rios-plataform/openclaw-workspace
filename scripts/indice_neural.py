#!/usr/bin/env python3
"""Gera 03-Base-Conhecimento/04-MOCs-Mapas/_INDEX_NEURAL.md: uma linha por nota técnica.

Determinístico (não usa modelo). Nunca entra em 99-Cofre-Privado, .obsidian ou .trash.
O índice precisa caber na janela de 8192 tokens do Ollama, por isso ficam de fora
sessões, planos arquivados/propostos e cópias de documentação do repositório.
"""
import collections
import datetime
import os
import re
from pathlib import Path

VAULT = Path(__file__).resolve().parent.parent / "vault"
OUT = VAULT / "03-Base-Conhecimento" / "04-MOCs-Mapas" / "_INDEX_NEURAL.md"
ROOTS = ["01-Contexto-Global", "02-Projetos-Ativos", "03-Base-Conhecimento"]
BLOCKED = {"99-Cofre-Privado", ".obsidian", ".trash"}
SKIP_DIRS = {"Sessoes", "Planos-Arquivados", "Planos-Propostos", "Documentacao-Repo", "00-Inbox-Bruta"}
GENERIC_TAGS = {"indice", "contexto-global"}
TOKEN_BUDGET = 8192


def list_notes() -> list[Path]:
    notes = []
    for root in ROOTS:
        for base, dirs, files in os.walk(VAULT / root):
            # poda antes de descer: pastas bloqueadas nunca são abertas
            dirs[:] = sorted(d for d in dirs if d not in BLOCKED and d not in SKIP_DIRS)
            notes += [Path(base) / f for f in sorted(files) if f.endswith(".md")]
    return [n for n in notes if n.name != OUT.name]


def read_tags(path: Path) -> list[str]:
    text = path.read_text(encoding="utf-8", errors="ignore").lstrip("﻿").replace("\r\n", "\n")
    m = re.match(r"^---\n(.*?)\n---", text, re.S)
    if not m:
        return []
    fm = m.group(1)
    inline = re.search(r"^tags:\s*\[(.*?)\]", fm, re.M)
    if inline:
        raw = inline.group(1).split(",")
    else:
        block = re.search(r"^tags:\s*\n((?:\s*-\s*.+\n?)+)", fm, re.M)
        raw = re.findall(r"-\s*(.+)", block.group(1)) if block else []
    tags = [t.strip().strip("\"'").lstrip("#") for t in raw]
    return [t for t in tags if re.fullmatch(r"[\w/-]+", t) and not t.startswith("projeto/") and t not in GENERIC_TAGS][:3]


def group_of(path: Path) -> str:
    parts = path.relative_to(VAULT).parts
    if parts[0] == "02-Projetos-Ativos" and len(parts) > 2:
        return f"Projeto: {parts[1]}"
    return {"01-Contexto-Global": "Contexto Global", "03-Base-Conhecimento": "Base de Conhecimento"}.get(parts[0], parts[0])


def main() -> None:
    notes = list_notes()
    # nomes repetidos (00-Indice, Modulo-Frontend...) precisam do caminho para o link não ficar ambíguo.
    # A contagem considera o vault inteiro permitido, não só o que entra no índice.
    stems = collections.Counter()
    for base, dirs, files in os.walk(VAULT):
        dirs[:] = [d for d in dirs if d not in BLOCKED]
        stems.update(f[:-3].lower() for f in files if f.endswith(".md"))

    groups = collections.defaultdict(list)
    for n in notes:
        rel = n.relative_to(VAULT).with_suffix("").as_posix()
        link = n.stem if stems[n.stem.lower()] == 1 else f"{rel}|{n.stem}"
        tags = " ".join(f"#{t}" for t in read_tags(n))
        groups[group_of(n)].append(f"- [[{link}]] {tags}".rstrip())

    order = sorted(groups, key=lambda g: (g.startswith("Projeto:"), g != "Contexto Global", g))
    body = "".join(f"\n## {g}\n" + "\n".join(groups[g]) + "\n" for g in order)
    header = (f"---\ntipo: indice\nprojeto: global\ntags: [indice, moc]\n"
              f"atualizado: {datetime.date.today().isoformat()}\n---\n# Índice Neural\n\n"
              "Gerado por `scripts/indice_neural.py`. Não editar à mão.\n"
              "Relacionado: [[Convencoes-Codigo]], [[Preferencias-Desenvolvimento]]\n")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(header + body, encoding="utf-8")
    tokens = len(header + body) // 4
    print(f"{sum(map(len, groups.values()))} notas em {len(groups)} grupos; ~{tokens} tokens (limite {TOKEN_BUDGET})")
    if tokens > TOKEN_BUDGET * 0.75:
        print("AVISO: o índice passa de 75% da janela; o tutor deve carregar só o grupo relevante.")


if __name__ == "__main__":
    main()
