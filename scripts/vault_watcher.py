import time
import threading
from pathlib import Path
from watchdog.observers.polling import PollingObserver
from watchdog.events import FileSystemEventHandler
import lancedb
from obsidian_rag_engine import VAULT_DIR, DB_DIR, BLOCKED_FOLDERS, parse_markdown_chunks, get_embedding

DEBOUNCE_SECONDS = 3.0
# O watcher SOMENTE indexa. Ele não move arquivos nem inicia processos ou agentes:
# a liberação de trabalho passa exclusivamente pelos portões (scripts/gate.sh) com aprovação do operador.
EXTRA_BLOCKED = set(BLOCKED_FOLDERS) | {"_staging"}

pending_timers: dict[str, threading.Timer] = {}
db_lock = threading.Lock()


def sync_single_file(file_path: Path):
    if not file_path.exists() or file_path.suffix.lower() != ".md":
        return

    if any(blocked in file_path.parts for blocked in EXTRA_BLOCKED):
        return

    rel_path = str(file_path.relative_to(VAULT_DIR))
    try:
        chunks = parse_markdown_chunks(file_path)
        for chunk in chunks:
            chunk["vector"] = get_embedding(chunk["text"])

        with db_lock:
            db = lancedb.connect(str(DB_DIR))
            if "obsidian_chunks" not in db.list_tables().tables:
                if chunks:
                    db.create_table("obsidian_chunks", data=chunks)
                return

            table = db.open_table("obsidian_chunks")
            safe_rel = rel_path.replace("'", "''")
            table.delete(f"path = '{safe_rel}'")
            if chunks:
                table.add(chunks)

        print(f"[SYNC OK] {rel_path} ({len(chunks)} blocos atualizados)")
    except Exception as exc:
        print(f"[SYNC ERRO] {rel_path}: {exc}")


def remove_deleted_file(file_path: Path):
    if any(blocked in file_path.parts for blocked in EXTRA_BLOCKED):
        return
    try:
        rel_path = str(file_path.relative_to(VAULT_DIR))
    except ValueError:
        return
    with db_lock:
        db = lancedb.connect(str(DB_DIR))
        if "obsidian_chunks" in db.list_tables().tables:
            table = db.open_table("obsidian_chunks")
            safe_rel = rel_path.replace("'", "''")
            table.delete(f"path = '{safe_rel}'")
            print(f"[DELETE OK] {rel_path} removido do índice")


class VaultEventHandler(FileSystemEventHandler):
    def _schedule(self, path_str: str):
        path = Path(path_str)
        if path.suffix.lower() != ".md":
            return
        if path_str in pending_timers:
            pending_timers[path_str].cancel()
        timer = threading.Timer(DEBOUNCE_SECONDS, sync_single_file, args=[path])
        pending_timers[path_str] = timer
        timer.start()

    def on_modified(self, event):
        if not event.is_directory:
            self._schedule(event.src_path)

    def on_created(self, event):
        if not event.is_directory:
            self._schedule(event.src_path)

    def on_deleted(self, event):
        if not event.is_directory and event.src_path.endswith(".md"):
            remove_deleted_file(Path(event.src_path))


if __name__ == "__main__":
    # PollingObserver funciona de forma confiável sobre pastas montadas do Windows (/mnt/c)
    observer = PollingObserver(timeout=2.0)
    observer.schedule(VaultEventHandler(), str(VAULT_DIR), recursive=True)
    observer.start()
    print(f"Watcher ativo monitorando {VAULT_DIR} (somente índice RAG)...")
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        observer.stop()
    observer.join()
