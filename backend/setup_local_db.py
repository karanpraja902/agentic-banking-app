import os
import re
import sqlite3
from pathlib import Path

os.environ["LOCAL_SQLITE_DB"] = "true"
os.environ.setdefault("ENABLE_DOCUMENT_RAG", "false")

from agent_analytics import app as analytics_app, db as analytics_db
from banking_app import Account, Transaction, User, app as banking_app, db as banking_db
from chat_data_model import initialize_agent_definitions, initialize_tool_definitions

ROOT_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT_DIR / "data"
BANKING_DB_PATH = DATA_DIR / "banking.db"
SCHEMA_PATH = ROOT_DIR / "Data_Ingest" / "schema.sql"


def _extract_insert_statements(sql_text: str) -> list[str]:
    pattern = re.compile(
        r"INSERT\s+INTO\s+(users|accounts|transactions)\s*\([^)]+\)\s*VALUES\s*.*?;",
        flags=re.IGNORECASE | re.DOTALL,
    )
    return [match.group(0) for match in pattern.finditer(sql_text)]


def seed_banking_data() -> None:
    with banking_app.app_context():
        banking_db.create_all()
        if User.query.first() or Account.query.first() or Transaction.query.first():
            print("Banking database already has data; skipping seed.")
            return

    sql_text = SCHEMA_PATH.read_text()
    insert_statements = _extract_insert_statements(sql_text)
    if len(insert_statements) != 3:
        raise RuntimeError(f"Expected 3 seed INSERT statements, found {len(insert_statements)}.")

    conn = sqlite3.connect(BANKING_DB_PATH)
    try:
        conn.execute("PRAGMA foreign_keys = ON")
        for statement in insert_statements:
            conn.executescript(statement)
        conn.commit()
    finally:
        conn.close()

    print("Seeded banking database.")


def setup_analytics_data() -> None:
    with analytics_app.app_context():
        analytics_db.create_all()
        initialize_tool_definitions()
        initialize_agent_definitions()
    print("Initialized analytics database.")


def main() -> None:
    DATA_DIR.mkdir(exist_ok=True)
    seed_banking_data()
    setup_analytics_data()
    print(f"Local banking DB: {BANKING_DB_PATH}")
    print(f"Local analytics DB: {DATA_DIR / 'agentic_app.db'}")


if __name__ == "__main__":
    main()
