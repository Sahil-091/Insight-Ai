"""Loads uploaded files into pandas DataFrames.

Handles CSV and Excel directly, and Kaggle-style zip archives by extracting
the largest CSV/Excel file inside them (Kaggle datasets are almost always a
single primary table plus a README/license file).
"""
from __future__ import annotations

import io
import zipfile
from pathlib import Path

import pandas as pd

SUPPORTED_EXTENSIONS = {".csv", ".xlsx", ".xls", ".zip"}
MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024  # 50MB — matches the frontend's limit


class UnsupportedFileError(ValueError):
    """Raised when a file's extension or contents can't be handled."""


class FileTooLargeError(ValueError):
    """Raised when a file exceeds MAX_FILE_SIZE_BYTES."""


def validate_file(filename: str, size_bytes: int) -> str:
    """Validate extension and size. Returns the normalized, lowercase extension."""
    ext = Path(filename).suffix.lower()
    if ext not in SUPPORTED_EXTENSIONS:
        raise UnsupportedFileError(
            f'"{ext}" is not supported. Upload a CSV, Excel, or zipped Kaggle dataset.'
        )
    if size_bytes > MAX_FILE_SIZE_BYTES:
        raise FileTooLargeError("File exceeds the 50MB limit for this plan.")
    return ext


def load_dataframe(file_bytes: bytes, ext: str) -> pd.DataFrame:
    """Turn raw file bytes into a pandas DataFrame based on extension."""
    buffer = io.BytesIO(file_bytes)

    if ext == ".csv":
        return pd.read_csv(buffer)

    if ext in (".xlsx", ".xls"):
        return pd.read_excel(buffer)

    if ext == ".zip":
        return _load_from_zip(buffer)

    raise UnsupportedFileError(f'Cannot load files with extension "{ext}".')


def _load_from_zip(buffer: io.BytesIO) -> pd.DataFrame:
    with zipfile.ZipFile(buffer) as zf:
        data_files = [
            name
            for name in zf.namelist()
            if name.lower().endswith((".csv", ".xlsx", ".xls")) and "__MACOSX" not in name
        ]
        if not data_files:
            raise UnsupportedFileError("No CSV or Excel file found inside the zip archive.")

        # Kaggle archives are usually one primary table plus small metadata
        # files — the largest data file inside is almost always the dataset.
        largest = max(data_files, key=lambda name: zf.getinfo(name).file_size)
        with zf.open(largest) as f:
            inner_bytes = f.read()

        inner_ext = Path(largest).suffix.lower()
        return load_dataframe(inner_bytes, inner_ext)
