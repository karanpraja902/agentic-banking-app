import os
from pathlib import Path

import pyodbc
from dotenv import load_dotenv

load_dotenv(override=True)


def _as_sqlite_uri(value: str) -> str:
    if value.startswith("sqlite:///"):
        return value
    if value.startswith("sqlite://"):
        return value
    return ""


def _default_local_db_uri(filename: str) -> str:
    data_dir = Path(__file__).resolve().parents[2] / "data"
    data_dir.mkdir(exist_ok=True)
    return f"sqlite:///{data_dir / filename}"


def _get_connection_string(primary_name: str, legacy_name: str | None = None) -> str:
    conn_str = os.getenv(primary_name)
    if not conn_str and legacy_name:
        conn_str = os.getenv(legacy_name)
    if not conn_str:
        fallback = f" or {legacy_name}" if legacy_name else ""
        raise RuntimeError(f"Missing database connection string: set {primary_name}{fallback}.")
    return conn_str


def get_bank_database_uri() -> str:
    conn_str = os.getenv("BANK_DB_CONNECTION_URL") or os.getenv("FABRIC_SQL_CONNECTION_URL_BANK_DATA")
    if conn_str and _as_sqlite_uri(conn_str):
        return conn_str
    if os.getenv("LOCAL_SQLITE_DB", "false").lower() == "true":
        return _default_local_db_uri("banking.db")
    return "mssql+pyodbc://"


def get_agentic_database_uri() -> str:
    conn_str = os.getenv("AGENTIC_DB_CONNECTION_URL") or os.getenv("FABRIC_SQL_CONNECTION_URL")
    if conn_str and _as_sqlite_uri(conn_str):
        return conn_str
    if os.getenv("LOCAL_SQLITE_DB", "false").lower() == "true":
        return _default_local_db_uri("agentic_app.db")
    return "mssql+pyodbc://"


def is_local_sqlite_uri(database_uri: str) -> bool:
    return database_uri.startswith("sqlite:")


def fabricsql_connection_bank_db():
    """Create connection for the banking OLTP database."""
    conn_str = _get_connection_string(
        "BANK_DB_CONNECTION_URL",
        legacy_name="FABRIC_SQL_CONNECTION_URL_BANK_DATA",
    )
    return pyodbc.connect(conn_str)


def fabricsql_connection_agentic_db():
    """Create connection for the agent analytics database."""
    conn_str = _get_connection_string(
        "AGENTIC_DB_CONNECTION_URL",
        legacy_name="FABRIC_SQL_CONNECTION_URL",
    )
    return pyodbc.connect(conn_str)
