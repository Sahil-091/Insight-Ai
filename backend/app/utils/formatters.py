"""Small formatting helpers shared across services."""


def format_bytes(size: float) -> str:
    """Human-readable file size, e.g. 2411724 -> '2.3 MB'."""
    for unit in ("B", "KB", "MB", "GB"):
        if size < 1024:
            return f"{int(size)} {unit}" if unit == "B" else f"{size:.1f} {unit}"
        size /= 1024
    return f"{size:.1f} TB"


def severity_weight(severity: str) -> int:
    """Sort key so high-severity cleaning issues surface before low ones."""
    return {"high": 0, "medium": 1, "low": 2}.get(severity, 3)
