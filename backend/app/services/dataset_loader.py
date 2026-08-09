"""Re-loads a previously-uploaded Dataset's DataFrame on demand.

Endpoints are stateless between requests by design: the DataFrame itself is
never cached in memory, only the small JSON profile is (on the Dataset row).
This keeps the API horizontally scalable without needing sticky sessions.
An optional Redis cache in front of this function is the natural next
optimization if re-parsing large files on every request becomes a bottleneck.
"""
import pandas as pd

from app.services import file_loader, storage


def load_dataframe_for(dataset) -> pd.DataFrame:
    raw = storage.load_file(dataset.storage_path)
    ext = f".{dataset.file_type}"
    return file_loader.load_dataframe(raw, ext)
