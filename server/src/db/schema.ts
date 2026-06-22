import { db } from "./index.ts";
import { fileURLToPath } from "node:url";

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'admin',
      status TEXT NOT NULL DEFAULT 'enabled',
      last_login_at TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS agents (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      status TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      capabilities_json TEXT NOT NULL DEFAULT '[]',
      tools_json TEXT NOT NULL DEFAULT '[]',
      reliability TEXT NOT NULL DEFAULT '',
      avg_latency TEXT NOT NULL DEFAULT '',
      cost_level TEXT NOT NULL DEFAULT '',
      color TEXT NOT NULL DEFAULT 'blue',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS workflows (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'draft',
      owner TEXT NOT NULL DEFAULT 'Admin',
      nodes_json TEXT NOT NULL DEFAULT '[]',
      edges_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS runs (
      id TEXT PRIMARY KEY,
      task_name TEXT NOT NULL,
      workflow_id TEXT,
      workflow_name TEXT NOT NULL,
      initiator TEXT NOT NULL,
      status TEXT NOT NULL,
      start_time TEXT NOT NULL DEFAULT '-',
      end_time TEXT NOT NULL DEFAULT '-',
      duration TEXT NOT NULL DEFAULT '-',
      agent_count INTEGER NOT NULL DEFAULT 0,
      input_summary TEXT NOT NULL DEFAULT '',
      output_summary TEXT NOT NULL DEFAULT '',
      metadata_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS run_steps (
      id TEXT PRIMARY KEY,
      run_id TEXT NOT NULL,
      agent TEXT NOT NULL,
      description TEXT NOT NULL,
      time TEXT NOT NULL DEFAULT '-',
      duration TEXT NOT NULL DEFAULT '-',
      status TEXT NOT NULL,
      order_index INTEGER NOT NULL DEFAULT 0,
      logs_json TEXT NOT NULL DEFAULT '[]',
      tool_calls_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      FOREIGN KEY (run_id) REFERENCES runs(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS tools (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      status TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      endpoint TEXT NOT NULL DEFAULT '',
      permissions_json TEXT NOT NULL DEFAULT '[]',
      config_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS knowledge_folders (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS knowledge_documents (
      id TEXT PRIMARY KEY,
      folder_id TEXT,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      category TEXT NOT NULL,
      size TEXT NOT NULL DEFAULT '',
      uploader TEXT NOT NULL DEFAULT '',
      updated_at_label TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL,
      uploaded_at TEXT NOT NULL,
      last_updated_at TEXT NOT NULL,
      permissions_json TEXT NOT NULL DEFAULT '[]',
      agents_json TEXT NOT NULL DEFAULT '[]',
      tags_json TEXT NOT NULL DEFAULT '[]',
      summary TEXT NOT NULL DEFAULT '',
      storage_path TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (folder_id) REFERENCES knowledge_folders(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS roles (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'enabled',
      member_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS role_permissions (
      id TEXT PRIMARY KEY,
      role_id TEXT NOT NULL,
      permission_key TEXT NOT NULL,
      label TEXT NOT NULL,
      module TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS database_connections (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      host TEXT NOT NULL,
      port INTEGER NOT NULL,
      database_name TEXT NOT NULL,
      username TEXT NOT NULL,
      password_secret TEXT NOT NULL DEFAULT '',
      ssl_enabled INTEGER NOT NULL DEFAULT 0,
      pool_size INTEGER NOT NULL DEFAULT 10,
      timeout INTEGER NOT NULL DEFAULT 30,
      status TEXT NOT NULL DEFAULT 'unknown',
      table_count INTEGER NOT NULL DEFAULT 0,
      field_count INTEGER NOT NULL DEFAULT 0,
      owner TEXT NOT NULL DEFAULT 'Admin',
      last_sync_at TEXT NOT NULL DEFAULT '',
      last_test_at TEXT NOT NULL DEFAULT '',
      agent_count INTEGER NOT NULL DEFAULT 0,
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS database_tables (
      id TEXT PRIMARY KEY,
      connection_id TEXT NOT NULL,
      table_schema TEXT NOT NULL DEFAULT 'public',
      table_name TEXT NOT NULL,
      comment TEXT NOT NULL DEFAULT '',
      row_count INTEGER NOT NULL DEFAULT 0,
      field_count INTEGER NOT NULL DEFAULT 0,
      primary_key TEXT NOT NULL DEFAULT '',
      sensitive_level TEXT NOT NULL DEFAULT 'low',
      agent_access TEXT NOT NULL DEFAULT 'allowed',
      last_sync_at TEXT NOT NULL,
      FOREIGN KEY (connection_id) REFERENCES database_connections(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS database_columns (
      id TEXT PRIMARY KEY,
      connection_id TEXT NOT NULL,
      table_schema TEXT NOT NULL DEFAULT 'public',
      table_name TEXT NOT NULL,
      column_name TEXT NOT NULL,
      data_type TEXT NOT NULL,
      comment TEXT NOT NULL DEFAULT '',
      is_primary_key INTEGER NOT NULL DEFAULT 0,
      is_indexed INTEGER NOT NULL DEFAULT 0,
      is_sensitive INTEGER NOT NULL DEFAULT 0,
      is_masked INTEGER NOT NULL DEFAULT 0,
      queryable INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (connection_id) REFERENCES database_connections(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS database_query_logs (
      id TEXT PRIMARY KEY,
      connection_id TEXT NOT NULL,
      sql_text TEXT NOT NULL,
      operator TEXT NOT NULL DEFAULT 'Admin',
      agent_id TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL,
      duration INTEGER NOT NULL DEFAULT 0,
      row_count INTEGER NOT NULL DEFAULT 0,
      error_message TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (connection_id) REFERENCES database_connections(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS database_sync_logs (
      id TEXT PRIMARY KEY,
      connection_id TEXT NOT NULL,
      time TEXT NOT NULL,
      database_name TEXT NOT NULL,
      type TEXT NOT NULL,
      status TEXT NOT NULL,
      detail TEXT NOT NULL,
      duration TEXT NOT NULL,
      operator TEXT NOT NULL DEFAULT 'System',
      FOREIGN KEY (connection_id) REFERENCES database_connections(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS agent_database_bindings (
      id TEXT PRIMARY KEY,
      agent_id TEXT NOT NULL,
      agent_name TEXT NOT NULL,
      connection_id TEXT NOT NULL DEFAULT '',
      allowed_databases INTEGER NOT NULL DEFAULT 0,
      allowed_tables INTEGER NOT NULL DEFAULT 0,
      sensitive_policy TEXT NOT NULL DEFAULT 'auto_mask',
      max_rows INTEGER NOT NULL DEFAULT 1000,
      sql_allowed INTEGER NOT NULL DEFAULT 1,
      write_allowed INTEGER NOT NULL DEFAULT 0,
      approval_required INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );
  `);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  initSchema();
  console.log("SQLite schema initialized.");
}
