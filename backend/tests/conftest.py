import os
import sys
import tempfile
import pytest

# Ensure workspace root is in sys.path
ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
sys.path.insert(0, ROOT_DIR)

# A2: Isolate tests from dev database (skyb.db) by forcing a temporary SQLite DB before importing backend.db
_temp_db_file = os.path.join(tempfile.gettempdir(), f"skyb_pytest_isolated_{os.getpid()}.db")
os.environ["DATABASE_URL"] = f"sqlite:///{_temp_db_file}"

from sqlalchemy import text
from backend.db import engine, Base

# Abort immediately if engine points to the dev database
if "skyb.db" in str(engine.url):
    pytest.exit(f"ABORT: Test engine URL points to dev database ({engine.url})!", returncode=1)


@pytest.fixture(scope="session", autouse=True)
def isolated_test_database():
    """Creates and seeds an isolated temporary database for the entire pytest session."""
    with engine.connect() as conn:
        print(f"\n[DATABASE CONNECTION TEST INFO]")
        print(f"engine.url.drivername: {engine.url.drivername}")
        print(f"engine.url: {engine.url}")
        if "sqlite" in engine.url.drivername:
            ver = conn.execute(text("SELECT sqlite_version();")).scalar()
            print(f"SQLite version: {ver}")
        else:
            ver = conn.execute(text("SELECT version();")).scalar()
            print(f"SELECT version(): {ver}")

    from backend.seed import seed_database
    seed_database()

    yield

    engine.dispose()
    if os.path.exists(_temp_db_file):
        try:
            os.remove(_temp_db_file)
        except OSError:
            pass
