import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import pytest  # noqa: E402

from app.config.settings import settings  # noqa: E402


@pytest.fixture(autouse=True)
def isolated_data_dir(monkeypatch):
    """Every test gets its own empty database so tests never touch real data."""
    with tempfile.TemporaryDirectory() as tmp:
        monkeypatch.setattr(settings, "DATA_DIR", Path(tmp))
        from app.services.auth_service import reset_rate_limits

        reset_rate_limits()
        yield
