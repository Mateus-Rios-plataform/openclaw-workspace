import os
import re
import json
import argparse
from pathlib import Path
import requests
import yaml
import lancedb
from rank_bm25 import BM25Okapi
import ipaddress
from urllib.parse import urlparse

# RAG 100% local (Zero-Trust): nenhuma chamada a serviços de nuvem e nenhuma leitura de .env.

VAULT_DIR = Path(__file__).resolve().parent.parent / "vault"
DB_DIR = Path(__file__).resolve().parent.parent / ".rag_db"
LOCAL_ENV = Path(__file__).resolve().parent.parent / "config" / "local.env"


def _ollama_url() -> str:
    """Variável de ambiente, depois config/local.env (fora do Git), depois localhost."""
    if os.getenv("OLLAMA_BASE_URL"):
        return os.environ["OLLAMA_BASE_URL"]
    if LOCAL_ENV.is_file():
        for line in LOCAL_ENV.read_text(encoding="utf-8").splitlines():
            if line.startswith("OLLAMA_BASE_URL="):
                return line.split("=", 1)[1].strip()
    return "http://127.0.0.1:11434"


OLLAMA_URL = _ollama_url()
BLOCKED_FOLDERS = {"99-Cofre-Privado", ".obsidian", ".trash"}


def ensure_local(url: str) -> None:
    """Impede que o conteúdo do vault seja enviado para fora da máquina/rede privada."""
    host = urlparse(url).hostname or ""
    if host == "localhost":
        return
    try:
        ip = ipaddress.ip_address(host)
    except ValueError:
        raise SystemExit("RAG bloqueado: OLLAMA_BASE_URL precisa ser localhost ou IP privado.")
    if not (ip.is_loopback or ip.is_private):
        raise SystemExit("RAG bloqueado: OLLAMA_BASE_URL aponta para um endereço público.")


def get_embedding(text: str) -> list[float]:
    ensure_local(OLLAMA_URL)
    session = requests.Session()
    session.trust_env = False  # ignora proxies do ambiente
    resp = session.post(
        f"{OLLAMA_URL}/api/embeddings",
        json={"model": "nomic-embed-text", "prompt": text},
        timeout=120,
    )
    resp.raise_for_status()
    return resp.json()["embedding"]


def parse_markdown_chunks(file_path: Path) -> list[dict]:
    raw = file_path.read_text(encoding="utf-8", errors="ignore")
    frontmatter = {}
    body = raw

    if raw.startswith("---"):
        parts = raw.split("---", 2)
        if len(parts) == 3:
            try:
                frontmatter = yaml.safe_load(parts[1]) or {}
            except Exception:
                frontmatter = {}
            body = parts[2]

    rel_path = str(file_path.relative_to(VAULT_DIR))
    scope = "global"
    if rel_path.startswith("02-Projetos-Ativos"):
        scope = Path(rel_path).parts[1] if len(Path(rel_path).parts) > 1 else "projetos"

    sections = re.split(r"(?m)^(#{1,3}\s+.+)$", body)
    chunks = []
    current_header = file_path.stem

    for part in sections:
        part = part.strip()
        if not part:
            continue
        if re.match(r"^#{1,3}\s+", part):
            current_header = part.lstrip("#").strip()
        else:
            wikilinks = re.findall(r"\[\[([^\]]+)\]\]", part)
            enriched_text = f"[Nota: {file_path.stem} | Seção: {current_header} | Escopo: {scope}]\n{part[:1800]}"
            chunks.append({
                "id": f"{rel_path}::{current_header}::{len(chunks)}",
                "path": rel_path,
                "note_name": file_path.stem,
                "section": current_header,
                "scope": scope,
                "tags": ",".join(str(t) for t in frontmatter.get("tags", [])),
                "wikilinks": json.dumps(wikilinks, ensure_ascii=False),
                "text": enriched_text,
            })
    return chunks


def build_index():
    all_records = []
    for base, dirs, files in os.walk(VAULT_DIR):
        # pastas bloqueadas são podadas antes de serem abertas: nem os nomes são listados
        dirs[:] = [d for d in dirs if d not in BLOCKED_FOLDERS]
        for md_file in (Path(base) / f for f in sorted(files) if f.endswith(".md")):
            print(f"Indexando: {md_file.name}")
            for chunk in parse_markdown_chunks(md_file):
                chunk["vector"] = get_embedding(chunk["text"])
                all_records.append(chunk)

    db = lancedb.connect(str(DB_DIR))
    if all_records:
        db.create_table("obsidian_chunks", data=all_records, mode="overwrite")
    print(f"Indexação concluída: {len(all_records)} blocos indexados com segurança.")


def rerank_local(candidates: list[dict], top_n: int = 4, k: int = 60) -> list[dict]:
    """Funde a ordem semântica (vetorial) com a ordem por palavras (BM25): Reciprocal Rank Fusion.
    Os candidatos chegam já ordenados por similaridade vetorial."""
    by_bm25 = sorted(range(len(candidates)), key=lambda i: candidates[i]["bm25"], reverse=True)
    bm25_rank = {idx: pos for pos, idx in enumerate(by_bm25)}
    best = 2 / (k + 1)
    for i, doc in enumerate(candidates):
        fused = 1 / (k + 1 + i)
        if doc["bm25"] > 0:
            fused += 1 / (k + 1 + bm25_rank[i])
        doc["score"] = round(fused / best, 3)  # posição relativa, não é probabilidade
    return sorted(candidates, key=lambda d: d["score"], reverse=True)[:top_n]


def _sql(valor: str) -> str:
    return valor.replace("'", "''")


def filtro_de_escopo(project_scope: str) -> str | None:
    """'all' busca no vault inteiro (tutor local); senão, notas globais mais as do projeto."""
    if project_scope == "all":
        return None
    return f"scope = 'global' OR scope = '{_sql(project_scope)}'"


def buscar(query: str, where: str | None, top_n: int = 4, candidatos: int = 15) -> list[dict] | None:
    """Devolve trechos ordenados; None se o índice ainda não existe."""
    db = lancedb.connect(str(DB_DIR))
    if "obsidian_chunks" not in db.list_tables().tables:
        return None
    consulta = db.open_table("obsidian_chunks").search(get_embedding(query))
    if where:
        consulta = consulta.where(where)
    vec_hits = consulta.limit(candidatos).to_list()
    if not vec_hits:
        return []

    bm25 = BM25Okapi([doc["text"].lower().split() for doc in vec_hits])
    for doc, nota in zip(vec_hits, bm25.get_scores(query.lower().split())):
        doc["bm25"] = float(nota)

    return [{
        "nota": r["note_name"],
        "secao": r["section"],
        "caminho": r["path"],
        "score": r.get("score", 1.0),
        "wikilinks_relacionados": json.loads(r["wikilinks"]),
        "conteudo": r["text"],
    } for r in rerank_local(vec_hits, top_n=top_n)]


def search(query: str, project_scope: str = "global"):
    resultados = buscar(query, filtro_de_escopo(project_scope))
    if resultados is None:
        status = "EMPTY_INDEX"
    else:
        status = "OK" if resultados else "NENHUM_DOCUMENTO_VALIDADO_NO_VAULT"
    print(json.dumps({"status": status, "results": resultados or []}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--index", action="store_true", help="Reindexa o Vault do Obsidian")
    parser.add_argument("--query", type=str, help="Consulta semântica + híbrida")
    parser.add_argument("--project", type=str, default="global", help="Pasta do projeto ativo, ou all para o vault inteiro")
    args = parser.parse_args()

    if args.index:
        build_index()
    elif args.query:
        search(args.query, args.project)
