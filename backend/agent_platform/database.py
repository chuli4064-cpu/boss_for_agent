from __future__ import annotations

import base64
import hashlib
import json
import os
import re
import time
from datetime import date, datetime, timezone
from decimal import Decimal
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, unquote, urlparse
from uuid import uuid4

from .audit import AuditLogService


MAX_PREVIEW_ROWS = 100
DEFAULT_PREVIEW_ROWS = 20
MAX_QUERY_ROWS = 1000
FORBIDDEN_SQL_KEYWORDS = {
    "INSERT",
    "UPDATE",
    "DELETE",
    "DROP",
    "ALTER",
    "TRUNCATE",
    "CREATE",
    "GRANT",
    "REVOKE",
    "EXEC",
    "MERGE",
    "CALL",
}


class DatabaseError(ValueError):
    pass


class DatabaseConnectionError(DatabaseError):
    def __init__(self, message: str, error_code: str = "CONNECTION_ERROR") -> None:
        super().__init__(message)
        self.error_code = error_code


class DatabaseIntegrationService:
    def __init__(self, store_path: Path, audit_log: AuditLogService) -> None:
        self.store_path = store_path
        self.audit_log = audit_log
        self._pools: dict[str, Any] = {}
        self.store_path.parent.mkdir(parents=True, exist_ok=True)
        if not self.store_path.exists():
            self._write_store(self._empty_store())

    def bootstrap_from_environment(self) -> dict[str, Any] | None:
        database_url = os.environ.get("FILL_AGENT_DATABASE_URL", "").strip()
        if not database_url:
            return None
        payload = self._payload_from_database_url(database_url)
        payload.setdefault("name", os.environ.get("FILL_AGENT_DATABASE_NAME", "Fill Agent PostgreSQL"))
        payload.setdefault("description", "通过 FILL_AGENT_DATABASE_URL 自动注册的 PostgreSQL 数据源")
        return self.upsert_connection(payload)

    def stats(self) -> dict[str, Any]:
        store = self._read_store()
        connections = store["connections"]
        today = datetime.now(timezone.utc).date()
        today_queries = [
            item for item in store["query_logs"]
            if self._date_from_iso(str(item.get("created_at", ""))) == today
        ]
        return {
            "totalConnections": len(connections),
            "onlineConnections": len([item for item in connections if item.get("status") == "online"]),
            "totalTables": len(store["tables"]),
            "todayQueries": len(today_queries),
            "errorConnections": len([item for item in connections if item.get("status") == "error"]),
        }

    def list_connections(self) -> list[dict[str, Any]]:
        store = self._read_store()
        return [self._connection_summary(item, store) for item in store["connections"]]

    def get_connection(self, connection_id: str) -> dict[str, Any]:
        store = self._read_store()
        return self._connection_detail(self._get_connection(store, connection_id), store)

    def create_connection(self, payload: dict[str, Any]) -> dict[str, Any]:
        return self._save_connection(payload, upsert=False)

    def upsert_connection(self, payload: dict[str, Any]) -> dict[str, Any]:
        return self._save_connection(payload, upsert=True)

    def _save_connection(self, payload: dict[str, Any], upsert: bool) -> dict[str, Any]:
        store = self._read_store()
        db_type = str(payload.get("type", "")).lower()
        if db_type not in {"mysql", "postgresql", "postgres"}:
            raise DatabaseError("数据库类型必须是 mysql 或 postgresql")
        name = str(payload.get("name", "")).strip()
        host = str(payload.get("host", "")).strip()
        database_name = str(payload.get("database", "")).strip()
        username = str(payload.get("username", "")).strip()
        password = str(payload.get("password", ""))
        if not name or not host or not database_name or not username:
            raise DatabaseError("name、host、database、username 不能为空")

        now = self._now()
        connection_values = {
            "name": name,
            "type": "postgresql" if db_type == "postgres" else db_type,
            "host": host,
            "port": int(payload.get("port", 5432 if db_type.startswith("postgres") else 3306)),
            "database": database_name,
            "username": username,
            "encrypted_password": self._encrypt_secret(password),
            "sslEnabled": bool(payload.get("sslEnabled", False)),
            "poolSize": int(payload.get("poolSize", 10)),
            "timeout": int(payload.get("timeout", 30)),
            "owner": str(payload.get("owner", "Admin")),
            "description": str(payload.get("description", "")),
        }
        if upsert:
            existing = self._find_connection(
                store,
                connection_values["type"],
                connection_values["host"],
                int(connection_values["port"]),
                connection_values["database"],
                connection_values["username"],
            )
            if existing:
                self._discard_pools(connection_values)
                existing.update(connection_values)
                existing["updated_at"] = now
                self._write_store(store)
                self.audit_log.record("database_connection_upserted", {"connection_id": existing["id"], "type": existing["type"]})
                return self._connection_detail(existing, store)

        connection = {
            "id": f"db_{uuid4().hex[:8]}",
            **connection_values,
            "status": "unknown",
            "created_at": now,
            "updated_at": now,
            "lastTestAt": "",
            "lastSyncAt": "",
        }
        store["connections"].append(connection)
        self._write_store(store)
        event_type = "database_connection_upserted" if upsert else "database_connection_created"
        self.audit_log.record(event_type, {"connection_id": connection["id"], "type": connection["type"]})
        return self._connection_detail(connection, store)

    def test_connection(self, payload: dict[str, Any]) -> dict[str, Any]:
        started = time.perf_counter()
        config = self._config_from_payload(payload)
        try:
            detected_tables = self._count_remote_tables(config)
        except DatabaseConnectionError as exc:
            return {"success": False, "errorCode": exc.error_code, "message": str(exc)}
        except Exception as exc:  # pragma: no cover - depends on external database driver/runtime
            return {"success": False, "errorCode": "CONNECTION_ERROR", "message": str(exc)}

        latency = round((time.perf_counter() - started) * 1000)
        connection_id = str(payload.get("id", ""))
        if connection_id:
            store = self._read_store()
            connection = self._get_connection(store, connection_id)
            connection["status"] = "online"
            connection["lastTestAt"] = self._now()
            connection["updated_at"] = connection["lastTestAt"]
            self._write_store(store)
        return {
            "success": True,
            "latency": latency,
            "message": "连接成功",
            "database": config["database"],
            "detectedTables": detected_tables,
        }

    def sync_schema(self, connection_id: str) -> dict[str, Any]:
        store = self._read_store()
        connection = self._get_connection(store, connection_id)
        started = time.perf_counter()
        try:
            tables, columns = self._read_remote_schema(self._stored_config(connection))
        except DatabaseConnectionError as exc:
            connection["status"] = "error"
            self._write_store(store)
            raise DatabaseError(str(exc)) from exc

        now = self._now()
        store["tables"] = [item for item in store["tables"] if item["connectionId"] != connection_id]
        store["columns"] = [item for item in store["columns"] if item["connectionId"] != connection_id]
        for table in tables:
            table["connectionId"] = connection_id
            table["lastSyncAt"] = now
        for column in columns:
            column["connectionId"] = connection_id
        store["tables"].extend(tables)
        store["columns"].extend(columns)

        duration_ms = round((time.perf_counter() - started) * 1000)
        connection["status"] = "online"
        connection["lastSyncAt"] = now
        connection["updated_at"] = now
        store["sync_logs"].insert(
            0,
            {
                "id": f"log_{uuid4().hex[:8]}",
                "time": now,
                "databaseName": connection["name"],
                "type": "Schema Sync",
                "status": "success",
                "detail": f"同步 {len(tables)} 张表，{len(columns)} 个字段",
                "duration": f"{max(round(duration_ms / 1000), 1)}s",
                "operator": "System",
            },
        )
        self._write_store(store)
        self.audit_log.record("database_schema_synced", {"connection_id": connection_id, "tables": len(tables), "columns": len(columns)})
        return {"success": True, "tableCount": len(tables), "fieldCount": len(columns), "duration": duration_ms}

    def schema(self, connection_id: str) -> list[dict[str, Any]]:
        store = self._read_store()
        self._get_connection(store, connection_id)
        return [
            self._public_table(item)
            for item in store["tables"]
            if item["connectionId"] == connection_id
        ]

    def columns(self, connection_id: str, table_name: str) -> list[dict[str, Any]]:
        store = self._read_store()
        self._get_table(store, connection_id, table_name)
        return [
            self._public_column(item)
            for item in store["columns"]
            if item["connectionId"] == connection_id and item["tableName"] == table_name
        ]

    def preview(self, connection_id: str, table_name: str, limit: int = DEFAULT_PREVIEW_ROWS) -> dict[str, Any]:
        store = self._read_store()
        connection = self._get_connection(store, connection_id)
        self._get_table(store, connection_id, table_name)
        columns = self._columns_for_table(store, connection_id, table_name)
        safe_limit = max(1, min(int(limit or DEFAULT_PREVIEW_ROWS), MAX_PREVIEW_ROWS))
        column_names = [item["name"] for item in columns if item.get("queryable", True)]
        if not column_names:
            return {"columns": [], "rows": [], "masked": False, "limit": safe_limit}
        sql = f"SELECT {', '.join(self._quote_identifier(connection['type'], item) for item in column_names)} FROM {self._quote_identifier(connection['type'], table_name)} LIMIT {safe_limit}"
        rows = self._execute_select(self._stored_config(connection), sql)
        return {
            "columns": column_names,
            "rows": [self._mask_row(row, columns) for row in rows[:safe_limit]],
            "masked": self._has_masked_columns(columns),
            "limit": safe_limit,
        }

    def query(self, payload: dict[str, Any]) -> dict[str, Any]:
        store = self._read_store()
        connection_id = str(payload.get("connectionId", ""))
        sql = str(payload.get("sql", ""))
        agent_id = str(payload.get("agentId", ""))
        connection = self._get_connection(store, connection_id)
        safe_sql = self._guard_sql(store, connection_id, sql, agent_id=agent_id)
        started = time.perf_counter()
        status = "success"
        error_message = ""
        rows: list[dict[str, Any]] = []
        columns: list[str] = []
        try:
            rows = self._execute_select(self._stored_config(connection), safe_sql)
            columns = list(rows[0].keys()) if rows else []
            masked_rows = self._mask_query_rows(store, connection_id, rows)
        except Exception as exc:
            status = "failed"
            error_message = str(exc)
            masked_rows = []
        duration = round((time.perf_counter() - started) * 1000)
        self._append_query_log(store, connection, safe_sql, status, duration, len(masked_rows), error_message, agent_id)
        self._write_store(store)
        if status == "failed":
            return {"success": False, "duration": duration, "rowCount": 0, "columns": [], "rows": [], "message": error_message}
        self.audit_log.record("database_query_executed", {"connection_id": connection_id, "status": status, "duration": duration, "row_count": len(masked_rows)})
        return {"success": True, "duration": duration, "rowCount": len(masked_rows), "columns": columns, "rows": masked_rows}

    def sync_logs(self) -> list[dict[str, Any]]:
        return self._read_store()["sync_logs"][:50]

    def agent_bindings(self) -> list[dict[str, Any]]:
        return self._read_store()["agent_bindings"]

    def save_agent_bindings(self, payload: Any) -> list[dict[str, Any]]:
        bindings = payload if isinstance(payload, list) else payload.get("bindings", [])
        if not isinstance(bindings, list):
            raise DatabaseError("bindings 必须是数组")
        sanitized = []
        for item in bindings:
            sanitized.append(
                {
                    "agentId": str(item.get("agentId", "")),
                    "agentName": str(item.get("agentName", "")),
                    "allowedDatabases": int(item.get("allowedDatabases", 0)),
                    "allowedTables": int(item.get("allowedTables", 0)),
                    "sensitivePolicy": str(item.get("sensitivePolicy", "auto_mask")),
                    "maxRows": int(item.get("maxRows", MAX_QUERY_ROWS)),
                    "sqlAllowed": bool(item.get("sqlAllowed", True)),
                    "writeAllowed": bool(item.get("writeAllowed", False)),
                    "approvalRequired": bool(item.get("approvalRequired", True)),
                    "allowedTableNames": [str(value) for value in item.get("allowedTableNames", [])],
                }
            )
        store = self._read_store()
        store["agent_bindings"] = sanitized
        self._write_store(store)
        self.audit_log.record("database_agent_bindings_saved", {"count": len(sanitized)})
        return sanitized

    def _count_remote_tables(self, config: dict[str, Any]) -> int:
        if config["type"] == "mysql":
            sql = "SELECT COUNT(*) AS detected_tables FROM information_schema.tables WHERE table_schema = %s AND table_type = 'BASE TABLE'"
            rows = self._execute_select(config, sql, [config["database"]])
        else:
            sql = "SELECT COUNT(*) AS detected_tables FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'"
            rows = self._execute_select(config, sql)
        return int(rows[0].get("detected_tables", 0)) if rows else 0

    def _read_remote_schema(self, config: dict[str, Any]) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
        if config["type"] == "mysql":
            tables = self._execute_select(
                config,
                """
                SELECT table_name, table_comment, COALESCE(table_rows, 0) AS row_count
                FROM information_schema.tables
                WHERE table_schema = %s AND table_type = 'BASE TABLE'
                ORDER BY table_name
                """,
                [config["database"]],
            )
            columns = self._execute_select(
                config,
                """
                SELECT table_name, column_name, column_type, column_comment, column_key
                FROM information_schema.columns
                WHERE table_schema = %s
                ORDER BY table_name, ordinal_position
                """,
                [config["database"]],
            )
        else:
            tables = self._execute_select(
                config,
                """
                SELECT
                    t.table_name,
                    COALESCE(obj_description(cls.oid, 'pg_class'), '') AS table_comment,
                    GREATEST(COALESCE(cls.reltuples::bigint, 0), 0) AS row_count
                FROM information_schema.tables t
                LEFT JOIN pg_namespace ns ON ns.nspname = t.table_schema
                LEFT JOIN pg_class cls ON cls.relname = t.table_name AND cls.relnamespace = ns.oid
                WHERE t.table_schema = 'public' AND t.table_type = 'BASE TABLE'
                ORDER BY t.table_name
                """,
            )
            columns = self._execute_select(
                config,
                """
                SELECT
                    c.table_name,
                    c.column_name,
                    c.data_type AS column_type,
                    COALESCE(col_description(cls.oid, attr.attnum), '') AS column_comment,
                    CASE
                        WHEN EXISTS (
                            SELECT 1
                            FROM information_schema.table_constraints tc
                            JOIN information_schema.key_column_usage kcu
                                ON tc.constraint_name = kcu.constraint_name
                                AND tc.table_schema = kcu.table_schema
                                AND tc.table_name = kcu.table_name
                            WHERE tc.constraint_type = 'PRIMARY KEY'
                                AND tc.table_schema = c.table_schema
                                AND tc.table_name = c.table_name
                                AND kcu.column_name = c.column_name
                        )
                        THEN 'PRI'
                        ELSE ''
                    END AS column_key,
                    CASE
                        WHEN EXISTS (
                            SELECT 1
                            FROM pg_index idx
                            JOIN pg_attribute indexed_attr
                                ON indexed_attr.attrelid = idx.indrelid
                                AND indexed_attr.attnum = ANY(idx.indkey)
                            WHERE idx.indrelid = cls.oid
                                AND indexed_attr.attname = c.column_name
                        )
                        THEN 'IDX'
                        ELSE ''
                    END AS index_key
                FROM information_schema.columns c
                LEFT JOIN pg_namespace ns ON ns.nspname = c.table_schema
                LEFT JOIN pg_class cls ON cls.relname = c.table_name AND cls.relnamespace = ns.oid
                LEFT JOIN pg_attribute attr ON attr.attrelid = cls.oid AND attr.attname = c.column_name
                WHERE c.table_schema = 'public'
                ORDER BY c.table_name, c.ordinal_position
                """,
            )

        by_table: dict[str, list[dict[str, Any]]] = {}
        for column in columns:
            by_table.setdefault(str(column["table_name"]), []).append(column)

        table_payloads: list[dict[str, Any]] = []
        column_payloads: list[dict[str, Any]] = []
        for table in tables:
            table_name = str(table["table_name"])
            table_columns = by_table.get(table_name, [])
            primary_key = next((str(item["column_name"]) for item in table_columns if str(item.get("column_key", "")).upper() == "PRI"), "")
            table_payloads.append(
                {
                    "tableName": table_name,
                    "comment": str(table.get("table_comment", "")),
                    "rowCount": int(table.get("row_count", 0) or 0),
                    "fieldCount": len(table_columns),
                    "primaryKey": primary_key,
                    "agentAccess": "allowed",
                    "sensitiveLevel": self._table_sensitive_level(table_columns),
                }
            )
            for column in table_columns:
                column_name = str(column["column_name"])
                sensitive = self._looks_sensitive(column_name)
                column_payloads.append(
                    {
                        "tableName": table_name,
                        "name": column_name,
                        "type": str(column.get("column_type", "")),
                        "comment": str(column.get("column_comment", "")),
                        "isPrimaryKey": str(column.get("column_key", "")).upper() == "PRI",
                        "isIndexed": bool(column.get("column_key")) or bool(column.get("index_key")),
                        "isSensitive": sensitive,
                        "isMasked": sensitive,
                        "queryable": True,
                    }
                )
        return table_payloads, column_payloads

    def _execute_select(self, config: dict[str, Any], sql: str, params: list[Any] | None = None) -> list[dict[str, Any]]:
        params = params or []
        db_type = config["type"]
        if db_type == "mysql":
            return self._execute_mysql(config, sql, params)
        if db_type in {"postgresql", "postgres"}:
            return self._execute_postgres(config, sql, params)
        raise DatabaseConnectionError("数据库类型必须是 mysql 或 postgresql", "UNSUPPORTED_DATABASE")

    def _execute_mysql(self, config: dict[str, Any], sql: str, params: list[Any]) -> list[dict[str, Any]]:
        try:
            import mysql.connector.pooling  # type: ignore[import-not-found]
        except ImportError as exc:
            raise DatabaseConnectionError("未安装 MySQL 驱动 mysql-connector-python", "DRIVER_NOT_INSTALLED") from exc

        key = self._pool_key(config)
        if key not in self._pools:
            self._pools[key] = mysql.connector.pooling.MySQLConnectionPool(
                pool_name=f"pool_{hashlib.sha1(key.encode('utf-8')).hexdigest()[:12]}",
                pool_size=max(1, min(int(config.get("poolSize", 5)), 32)),
                host=config["host"],
                port=config["port"],
                user=config["username"],
                password=config["password"],
                database=config["database"],
                connection_timeout=config["timeout"],
                ssl_disabled=not config["sslEnabled"],
            )
        conn = self._pools[key].get_connection()
        try:
            cursor = conn.cursor(dictionary=True)
            cursor.execute(sql, params)
            return [dict(item) for item in cursor.fetchall()]
        finally:
            conn.close()

    def _execute_postgres(self, config: dict[str, Any], sql: str, params: list[Any]) -> list[dict[str, Any]]:
        try:
            return self._execute_postgres_psycopg(config, sql, params)
        except ImportError:
            return self._execute_postgres_psycopg2(config, sql, params)

    def _execute_postgres_psycopg(self, config: dict[str, Any], sql: str, params: list[Any]) -> list[dict[str, Any]]:
        try:
            from psycopg.rows import dict_row  # type: ignore[import-not-found]
            from psycopg_pool import ConnectionPool  # type: ignore[import-not-found]
        except ImportError as exc:
            raise ImportError("psycopg3 is not installed") from exc

        key = f"psycopg3|{self._pool_key(config)}"
        if key not in self._pools:
            self._pools[key] = ConnectionPool(
                kwargs={
                    "host": config["host"],
                    "port": int(config["port"]),
                    "user": config["username"],
                    "password": config["password"],
                    "dbname": config["database"],
                    "connect_timeout": int(config["timeout"]),
                    "sslmode": "require" if config["sslEnabled"] else "prefer",
                    "row_factory": dict_row,
                },
                min_size=1,
                max_size=max(1, min(int(config.get("poolSize", 5)), 32)),
                open=True,
            )
        pool = self._pools[key]
        with pool.connection(timeout=float(config["timeout"])) as conn:
            with conn.cursor() as cursor:
                cursor.execute(sql, params)
                return [dict(item) for item in cursor.fetchall()]

    def _execute_postgres_psycopg2(self, config: dict[str, Any], sql: str, params: list[Any]) -> list[dict[str, Any]]:
        try:
            import psycopg2  # type: ignore[import-not-found]
            import psycopg2.pool  # type: ignore[import-not-found]
            from psycopg2.extras import RealDictCursor  # type: ignore[import-not-found]
        except ImportError as exc:
            raise DatabaseConnectionError("未安装 PostgreSQL 驱动 psycopg 或 psycopg2", "DRIVER_NOT_INSTALLED") from exc

        key = f"psycopg2|{self._pool_key(config)}"
        if key not in self._pools:
            self._pools[key] = psycopg2.pool.SimpleConnectionPool(
                minconn=1,
                maxconn=max(1, min(int(config.get("poolSize", 5)), 32)),
                host=config["host"],
                port=config["port"],
                user=config["username"],
                password=config["password"],
                dbname=config["database"],
                connect_timeout=config["timeout"],
                sslmode="require" if config["sslEnabled"] else "prefer",
            )
        pool = self._pools[key]
        conn = pool.getconn()
        try:
            cursor = conn.cursor(cursor_factory=RealDictCursor)
            cursor.execute(sql, params)
            return [dict(item) for item in cursor.fetchall()]
        finally:
            pool.putconn(conn)

    def _guard_sql(self, store: dict[str, Any], connection_id: str, sql: str, agent_id: str = "") -> str:
        cleaned = self._clean_sql(sql)
        if not re.match(r"^\s*select\b", cleaned, flags=re.IGNORECASE):
            raise DatabaseError("只允许执行 SELECT 查询")
        statements = [item for item in cleaned.split(";") if item.strip()]
        if len(statements) > 1:
            raise DatabaseError("不允许多语句执行")
        upper = cleaned.upper()
        for keyword in FORBIDDEN_SQL_KEYWORDS:
            if re.search(rf"\b{keyword}\b", upper):
                raise DatabaseError(f"SQL 包含禁止关键字：{keyword}")
        table_names = self._extract_table_names(cleaned)
        known_tables = {item["tableName"] for item in store["tables"] if item["connectionId"] == connection_id}
        if known_tables and any(table not in known_tables for table in table_names):
            raise DatabaseError("SQL 访问了未同步或未授权的表")
        if agent_id:
            allowed = self._allowed_tables_for_agent(store, agent_id)
            if allowed and any(table not in allowed for table in table_names):
                raise DatabaseError("Agent 无权访问该表")
        return self._enforce_limit(cleaned, MAX_QUERY_ROWS)

    @staticmethod
    def _clean_sql(sql: str) -> str:
        without_block_comments = re.sub(r"/\*.*?\*/", " ", sql, flags=re.DOTALL)
        without_line_comments = re.sub(r"--.*?$", " ", without_block_comments, flags=re.MULTILINE)
        return without_line_comments.strip().rstrip(";")

    @staticmethod
    def _extract_table_names(sql: str) -> list[str]:
        names: list[str] = []
        for match in re.finditer(r"\b(?:from|join)\s+([`\"\[]?[\w.]+[`\"\]]?)", sql, flags=re.IGNORECASE):
            value = match.group(1).strip("`\"[]")
            names.append(value.split(".")[-1])
        return names

    @staticmethod
    def _enforce_limit(sql: str, max_rows: int) -> str:
        limit_match = re.search(r"\blimit\s+(\d+)\b", sql, flags=re.IGNORECASE)
        if not limit_match:
            return f"{sql} LIMIT {max_rows}"
        current = int(limit_match.group(1))
        if current <= max_rows:
            return sql
        return re.sub(r"\blimit\s+\d+\b", f"LIMIT {max_rows}", sql, flags=re.IGNORECASE)

    @staticmethod
    def _quote_identifier(db_type: str, value: str) -> str:
        if not re.match(r"^[A-Za-z_][A-Za-z0-9_]*$", value):
            raise DatabaseError(f"非法标识符：{value}")
        return f"`{value}`" if db_type == "mysql" else f'"{value}"'

    def _config_from_payload(self, payload: dict[str, Any]) -> dict[str, Any]:
        connection_id = str(payload.get("id", ""))
        if connection_id:
            store = self._read_store()
            return self._stored_config(self._get_connection(store, connection_id))
        db_type = str(payload.get("type", "")).lower()
        if db_type == "postgres":
            db_type = "postgresql"
        return {
            "type": db_type,
            "host": str(payload.get("host", "")),
            "port": int(payload.get("port", 5432 if db_type == "postgresql" else 3306)),
            "database": str(payload.get("database", "")),
            "username": str(payload.get("username", "")),
            "password": str(payload.get("password", "")),
            "sslEnabled": bool(payload.get("sslEnabled", False)),
            "poolSize": int(payload.get("poolSize", 10)),
            "timeout": int(payload.get("timeout", 30)),
        }

    def _payload_from_database_url(self, database_url: str) -> dict[str, Any]:
        parsed = urlparse(database_url)
        scheme = parsed.scheme.split("+", 1)[0].lower()
        if scheme in {"postgres", "postgresql"}:
            db_type = "postgresql"
            default_port = 5432
        elif scheme == "mysql":
            db_type = "mysql"
            default_port = 3306
        else:
            raise DatabaseError("FILL_AGENT_DATABASE_URL 仅支持 postgresql 或 mysql")

        database_name = unquote(parsed.path.lstrip("/"))
        username = unquote(parsed.username or "")
        password = unquote(parsed.password or "")
        if not password and db_type == "postgresql":
            password = os.environ.get("FILL_AGENT_POSTGRES_PASSWORD", "")
        if not parsed.hostname or not database_name or not username:
            raise DatabaseError("FILL_AGENT_DATABASE_URL 必须包含 host、database 和 username")

        query = parse_qs(parsed.query)
        ssl_mode = query.get("sslmode", [""])[0].lower()
        ssl_enabled = ssl_mode in {"require", "verify-ca", "verify-full"}
        return {
            "type": db_type,
            "host": parsed.hostname,
            "port": parsed.port or default_port,
            "database": database_name,
            "username": username,
            "password": password,
            "sslEnabled": ssl_enabled,
            "poolSize": int(os.environ.get("FILL_AGENT_DATABASE_POOL_SIZE", "10")),
            "timeout": int(os.environ.get("FILL_AGENT_DATABASE_TIMEOUT", "30")),
        }

    @staticmethod
    def _pool_key(config: dict[str, Any]) -> str:
        return "|".join(
            [
                str(config["type"]),
                str(config["host"]),
                str(config["port"]),
                str(config["database"]),
                str(config["username"]),
                str(config["sslEnabled"]),
            ]
        )

    def _stored_config(self, connection: dict[str, Any]) -> dict[str, Any]:
        return {
            "type": connection["type"],
            "host": connection["host"],
            "port": int(connection["port"]),
            "database": connection["database"],
            "username": connection["username"],
            "password": self._decrypt_secret(str(connection.get("encrypted_password", ""))),
            "sslEnabled": bool(connection.get("sslEnabled", False)),
            "poolSize": int(connection.get("poolSize", 10)),
            "timeout": int(connection.get("timeout", 30)),
        }

    def _discard_pools(self, config: dict[str, Any]) -> None:
        base_key = self._pool_key(config)
        for key in [base_key, f"psycopg3|{base_key}", f"psycopg2|{base_key}"]:
            pool = self._pools.pop(key, None)
            if pool is None:
                continue
            close = getattr(pool, "close", None)
            close_all = getattr(pool, "closeall", None)
            if callable(close):
                close()
            elif callable(close_all):
                close_all()

    @staticmethod
    def _find_connection(
        store: dict[str, Any],
        db_type: str,
        host: str,
        port: int,
        database_name: str,
        username: str,
    ) -> dict[str, Any] | None:
        for connection in store["connections"]:
            if (
                connection.get("type") == db_type
                and connection.get("host") == host
                and int(connection.get("port", 0)) == port
                and connection.get("database") == database_name
                and connection.get("username") == username
            ):
                return connection
        return None

    def _get_connection(self, store: dict[str, Any], connection_id: str) -> dict[str, Any]:
        for connection in store["connections"]:
            if connection["id"] == connection_id:
                return connection
        raise DatabaseError(f"数据库连接不存在：{connection_id}")

    def _get_table(self, store: dict[str, Any], connection_id: str, table_name: str) -> dict[str, Any]:
        for table in store["tables"]:
            if table["connectionId"] == connection_id and table["tableName"] == table_name:
                return table
        raise DatabaseError(f"表不存在或尚未同步：{table_name}")

    @staticmethod
    def _connection_summary(connection: dict[str, Any], store: dict[str, Any]) -> dict[str, Any]:
        table_count = len([item for item in store["tables"] if item["connectionId"] == connection["id"]])
        field_count = len([item for item in store["columns"] if item["connectionId"] == connection["id"]])
        return {
            "id": connection["id"],
            "name": connection["name"],
            "type": connection["type"],
            "host": connection["host"],
            "port": connection["port"],
            "database": connection["database"],
            "status": connection.get("status", "unknown"),
            "tableCount": table_count,
            "fieldCount": field_count,
            "owner": connection.get("owner", "Admin"),
            "lastSyncAt": connection.get("lastSyncAt", ""),
            "agentCount": DatabaseIntegrationService._agent_count(store, connection["id"]),
            "description": connection.get("description", ""),
        }

    def _connection_detail(self, connection: dict[str, Any], store: dict[str, Any]) -> dict[str, Any]:
        summary = self._connection_summary(connection, store)
        logs = [item for item in store["query_logs"] if item["connection_id"] == connection["id"]]
        successes = [item for item in logs if item["status"] == "success"]
        avg_latency = round(sum(int(item.get("duration", 0)) for item in logs) / len(logs)) if logs else 0
        success_rate = round(len(successes) / len(logs) * 100, 1) if logs else None
        return {
            **summary,
            "username": connection["username"],
            "sslEnabled": bool(connection.get("sslEnabled", False)),
            "poolSize": int(connection.get("poolSize", 10)),
            "timeout": int(connection.get("timeout", 30)),
            "lastTestAt": connection.get("lastTestAt", ""),
            "todayQueries": self._today_query_count(logs),
            "avgLatency": f"{avg_latency}ms" if logs else "",
            "successRate": success_rate,
        }

    @staticmethod
    def _public_table(table: dict[str, Any]) -> dict[str, Any]:
        return {
            "tableName": table["tableName"],
            "comment": table.get("comment", ""),
            "rowCount": table.get("rowCount", 0),
            "fieldCount": table.get("fieldCount", 0),
            "primaryKey": table.get("primaryKey", ""),
            "lastSyncAt": table.get("lastSyncAt", ""),
            "agentAccess": table.get("agentAccess", "allowed"),
            "sensitiveLevel": table.get("sensitiveLevel", "low"),
        }

    @staticmethod
    def _public_column(column: dict[str, Any]) -> dict[str, Any]:
        return {
            "name": column["name"],
            "type": column.get("type", ""),
            "comment": column.get("comment", ""),
            "isPrimaryKey": bool(column.get("isPrimaryKey", False)),
            "isIndexed": bool(column.get("isIndexed", False)),
            "isSensitive": bool(column.get("isSensitive", False)),
            "isMasked": bool(column.get("isMasked", False)),
            "queryable": bool(column.get("queryable", True)),
        }

    def _columns_for_table(self, store: dict[str, Any], connection_id: str, table_name: str) -> list[dict[str, Any]]:
        return [
            item for item in store["columns"]
            if item["connectionId"] == connection_id and item["tableName"] == table_name
        ]

    def _mask_query_rows(self, store: dict[str, Any], connection_id: str, rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
        columns = [item for item in store["columns"] if item["connectionId"] == connection_id]
        return [self._mask_row(row, columns) for row in rows[:MAX_QUERY_ROWS]]

    def _mask_row(self, row: dict[str, Any], columns: list[dict[str, Any]]) -> dict[str, Any]:
        by_name = {item["name"]: item for item in columns}
        masked: dict[str, Any] = {}
        for key, value in row.items():
            column = by_name.get(key)
            should_mask = bool(column and column.get("isSensitive")) or self._looks_sensitive(key)
            masked[key] = self._mask_value(key, value) if should_mask else self._json_safe_value(value)
        return masked

    @staticmethod
    def _json_safe_value(value: Any) -> Any:
        if isinstance(value, (datetime, date)):
            return value.isoformat()
        if isinstance(value, Decimal):
            return int(value) if value == value.to_integral_value() else float(value)
        return value

    @staticmethod
    def _mask_value(field_name: str, value: Any) -> Any:
        if value is None:
            return value
        text = str(value)
        lower = field_name.lower()
        if "phone" in lower or "mobile" in lower or re.fullmatch(r"1\d{10}", text):
            return text[:3] + "****" + text[-4:] if len(text) >= 7 else "****"
        if "email" in lower or "@" in text:
            user, _, domain = text.partition("@")
            return f"{user[:2]}***@{domain}" if domain else "***"
        if "id_card" in lower or "identity" in lower or re.fullmatch(r"\d{15,18}[\dXx]?", text):
            return text[:3] + "*" * max(len(text) - 7, 4) + text[-4:]
        if "card" in lower or "bank" in lower:
            return text[:4] + " **** **** " + text[-4:] if len(text) >= 8 else "****"
        return "***"

    @staticmethod
    def _looks_sensitive(name: str) -> bool:
        lower = name.lower()
        return any(token in lower for token in ["phone", "mobile", "email", "id_card", "identity", "bank", "card", "password", "secret"])

    @staticmethod
    def _has_masked_columns(columns: list[dict[str, Any]]) -> bool:
        return any(bool(item.get("isSensitive")) or DatabaseIntegrationService._looks_sensitive(str(item.get("name", ""))) for item in columns)

    def _append_query_log(
        self,
        store: dict[str, Any],
        connection: dict[str, Any],
        sql: str,
        status: str,
        duration: int,
        row_count: int,
        error_message: str,
        agent_id: str,
    ) -> None:
        store["query_logs"].insert(
            0,
            {
                "id": f"query_{uuid4().hex[:8]}",
                "connection_id": connection["id"],
                "sql_text": sql,
                "operator": "Admin",
                "agent_id": agent_id,
                "status": status,
                "duration": duration,
                "row_count": row_count,
                "error_message": error_message,
                "created_at": self._now(),
            },
        )

    @staticmethod
    def _allowed_tables_for_agent(store: dict[str, Any], agent_id: str) -> set[str]:
        allowed: set[str] = set()
        for binding in store["agent_bindings"]:
            if binding.get("agentId") == agent_id:
                allowed.update(str(item) for item in binding.get("allowedTableNames", []))
        return allowed

    @staticmethod
    def _agent_count(store: dict[str, Any], connection_id: str) -> int:
        table_names = {item["tableName"] for item in store["tables"] if item["connectionId"] == connection_id}
        count = 0
        for binding in store["agent_bindings"]:
            allowed = set(binding.get("allowedTableNames", []))
            if not allowed or allowed.intersection(table_names):
                count += 1
        return count

    def _today_query_count(self, logs: list[dict[str, Any]]) -> int:
        today = datetime.now(timezone.utc).date()
        return len([item for item in logs if self._date_from_iso(str(item.get("created_at", ""))) == today])

    @staticmethod
    def _table_sensitive_level(columns: list[dict[str, Any]]) -> str:
        sensitive_count = len([item for item in columns if DatabaseIntegrationService._looks_sensitive(str(item.get("column_name", "")))])
        if sensitive_count >= 3:
            return "high"
        if sensitive_count:
            return "medium"
        return "low"

    def _read_store(self) -> dict[str, Any]:
        try:
            data = json.loads(self.store_path.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, FileNotFoundError):
            data = self._empty_store()
        for key, value in self._empty_store().items():
            data.setdefault(key, value)
        return data

    def _write_store(self, store: dict[str, Any]) -> None:
        self.store_path.write_text(json.dumps(store, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    @staticmethod
    def _empty_store() -> dict[str, Any]:
        return {
            "connections": [],
            "tables": [],
            "columns": [],
            "query_logs": [],
            "sync_logs": [],
            "agent_bindings": [
                {
                    "agentId": "agent_analysis",
                    "agentName": "Analysis Agent",
                    "allowedDatabases": 0,
                    "allowedTables": 0,
                    "sensitivePolicy": "auto_mask",
                    "maxRows": MAX_QUERY_ROWS,
                    "sqlAllowed": True,
                    "writeAllowed": False,
                    "approvalRequired": True,
                    "allowedTableNames": [],
                }
            ],
        }

    @staticmethod
    def _encryption_key() -> bytes:
        value = os.environ.get("DB_ENCRYPTION_KEY", "local-dev-database-key")
        return hashlib.sha256(value.encode("utf-8")).digest()

    def _encrypt_secret(self, value: str) -> str:
        raw = value.encode("utf-8")
        key = self._encryption_key()
        encrypted = bytes(byte ^ key[index % len(key)] for index, byte in enumerate(raw))
        return base64.urlsafe_b64encode(encrypted).decode("ascii")

    def _decrypt_secret(self, value: str) -> str:
        if not value:
            return ""
        raw = base64.urlsafe_b64decode(value.encode("ascii"))
        key = self._encryption_key()
        return bytes(byte ^ key[index % len(key)] for index, byte in enumerate(raw)).decode("utf-8")

    @staticmethod
    def _now() -> str:
        return datetime.now(timezone.utc).isoformat()

    @staticmethod
    def _date_from_iso(value: str) -> object | None:
        try:
            return datetime.fromisoformat(value.replace("Z", "+00:00")).astimezone(timezone.utc).date()
        except ValueError:
            return None
