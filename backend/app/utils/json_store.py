"""Thread-safe, atomic local JSON storage with automatic backup support."""
import json
import os
import shutil
import threading
from pathlib import Path
from typing import Any, Callable
from app.config import DATA_DIR


class JsonStore:
    """Manages persistent JSON files safely using per-file locks and atomic writes."""

    def __init__(self, data_dir: Path = DATA_DIR):
        self.data_dir = Path(data_dir)
        self.backup_dir = self.data_dir / "backups"
        self.data_dir.mkdir(parents=True, exist_ok=True)
        self.backup_dir.mkdir(parents=True, exist_ok=True)
        self._locks: dict[str, threading.RLock] = {}
        self._meta_lock = threading.Lock()

    def _get_lock(self, filename: str) -> threading.RLock:
        with self._meta_lock:
            if filename not in self._locks:
                self._locks[filename] = threading.RLock()
            return self._locks[filename]

    def _path(self, filename: str) -> Path:
        return self.data_dir / filename

    def read(self, filename: str, default: Any = None) -> Any:
        lock = self._get_lock(filename)
        path = self._path(filename)
        with lock:
            if not path.exists():
                return [] if default is None else default
            try:
                content = path.read_text(encoding="utf-8").strip()
                if not content:
                    return [] if default is None else default
                return json.loads(content)
            except json.JSONDecodeError as exc:
                backup_path = self.backup_dir / f"{path.stem}.bak.json"
                if backup_path.exists():
                    return json.loads(backup_path.read_text(encoding="utf-8"))
                raise RuntimeError(f"Corrupted JSON store {filename}: {exc}") from exc

    def write(self, filename: str, data: Any) -> None:
        lock = self._get_lock(filename)
        path = self._path(filename)
        tmp_path = self._path(f"{filename}.tmp")
        backup_path = self.backup_dir / f"{path.stem}.bak.json"

        with lock:
            if path.exists():
                shutil.copy2(path, backup_path)
            serialized = json.dumps(data, indent=2, ensure_ascii=False)
            with open(tmp_path, "w", encoding="utf-8") as f:
                f.write(serialized)
                f.flush()
                os.fsync(f.fileno())
            os.replace(tmp_path, path)

    def update(self, filename: str, updater: Callable[[Any], Any], default: Any = None) -> Any:
        lock = self._get_lock(filename)
        with lock:
            current = self.read(filename, default=default)
            updated = updater(current)
            self.write(filename, updated)
            return updated


store = JsonStore()
