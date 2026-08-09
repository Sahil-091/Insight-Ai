"""Local filesystem storage for uploaded datasets.

This is intentionally the only place that knows *where* files live. Swap it
for a Supabase-backed implementation later (same two function signatures)
without touching any router or service that calls save_file/load_file.
"""
import os
import uuid
from pathlib import Path

STORAGE_DIR = Path(os.getenv("STORAGE_DIR", "storage/datasets"))
STORAGE_DIR.mkdir(parents=True, exist_ok=True)


def save_file(file_bytes: bytes, ext: str) -> str:
    """Persist raw file bytes to disk and return the storage path."""
    name = f"{uuid.uuid4()}{ext}"
    path = STORAGE_DIR / name
    path.write_bytes(file_bytes)
    return str(path)


def load_file(storage_path: str) -> bytes:
    return Path(storage_path).read_bytes()
