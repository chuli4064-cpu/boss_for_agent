# Agent Dispatch Center v32 工作流说明

## 当前目标

v32 的核心目标是让 Agent Dispatch Center 前端通过真实后端 API 获取数据，并优先打通数据库接入中心。前端不直接连接 PostgreSQL / MySQL，也不保存数据库密码；所有数据库访问统一由后端执行。

## 当前主链路

```text
React 前端
  -> VITE_API_BASE_URL
  -> Node.js + Express API 和静态页面托管
  -> SQLite 元数据
  -> PostgreSQL 真实业务数据源
```

## 端口职责

- `8000`：Node.js + Express 服务，同时托管 Agent Dispatch Center 静态页面和 `/api/*`，保存 SQLite 元数据，并连接真实 PostgreSQL。
- `5173`：Vite 前端开发服务器，运行 Agent Dispatch Center React 页面。
- `static/boss-console`：前端生产构建产物。
- `8080`：旧 Python 智能体平台后端，仍保留用于历史多网站专员/adapter 链路。
- `8003`、`8004`：旧网页 adapter 演示目标站点，当前不是 v32 数据库接入主链路的必需项。

## v32 已接入能力

- Dashboard 通过后端 API 读取平台聚合数据。
- Agent Hub 通过后端 API 读取和维护 Agent 资产。
- Runs 通过后端 API 读取和创建运行记录。
- Traces 读取真实 `run_steps`。
- Tools 通过后端 API 读取和维护工具注册表。
- Knowledge 通过后端 API 读取和维护文件夹、文档元数据。
- Permissions 通过后端 API 读取和维护角色权限。
- Database 通过后端 API 管理数据库连接、测试 PostgreSQL、同步 schema、字段查看、脱敏预览、只读 SQL 查询和 Agent 数据授权。
- 侧边栏系统状态卡通过 `/api/dashboard/summary` 读取后端 `system_status`，后端不可用时才进入本地 fallback。
- 后端进程收到 `SIGINT` / `SIGTERM` 时会关闭 HTTP 服务、PostgreSQL 连接池和 SQLite 句柄。
- 前端旧版 Agent Platform API 文件已移除，数据库测试连接 API 会根据是否已有连接 ID 调用正确端点。
- `scripts/start_8000_boss_console.ps1` 已改为启动 Node 8000 服务，不再用 Python 静态服务器占用 8000，避免前端 `/api` 请求进入 mock fallback。

## 数据库接入流程

1. 后端启动并初始化 SQLite schema。
2. 如果配置了 `FILL_AGENT_DATABASE_URL`，后端自动注册 PostgreSQL 数据源。
3. 前端 Database 页面调用 `/api/database/connections` 展示连接列表。
4. 点击“测试连接”时，后端使用 `pg` 连接池实际连接 PostgreSQL。
5. 点击“同步表结构”时，后端读取 `information_schema` 和 `pg_catalog`，把表、字段、主键、索引和注释写入 SQLite。
6. 点击表名后，前端通过 API 读取字段结构和预览数据。
7. 执行 SQL 时，后端只允许 SELECT，自动加最大 LIMIT，记录查询审计，并对敏感字段脱敏。

## 启动方式

后端：

```powershell
cd 'C:\Users\lichuang\Documents\New project\server'
npm install --cache ..\.npm-cache
npm run db:seed
npm run dev
```

前端：

```powershell
cd 'C:\Users\lichuang\Documents\New project\frontend\agent-dispatch-center'
npm install
npm run dev
```

构建：

```powershell
cd 'C:\Users\lichuang\Documents\New project\frontend\agent-dispatch-center'
npm run build
```

## 环境变量

后端示例：

```env
PORT=8000
SQLITE_DB_PATH=./data/app.db
DB_ENCRYPTION_KEY=replace_with_secure_key
FILL_AGENT_DATABASE_URL=postgresql://postgres:replace_with_password@localhost:5432/aagent_center
FILL_AGENT_DATABASE_NAME=本地 Agent Center PostgreSQL
```

前端示例：

```env
VITE_API_BASE_URL=http://localhost:8000/api
VITE_ENABLE_MOCK_FALLBACK=true
```

## 验证命令

```powershell
cd 'C:\Users\lichuang\Documents\New project\server'
npm run typecheck
```

```powershell
cd 'C:\Users\lichuang\Documents\New project\frontend\agent-dispatch-center'
npm run build
```

数据库接入最小验收：

```text
自动注册或新增连接
-> 测试连接成功
-> 同步 schema 成功
-> 表结构有真实表
-> 字段信息来自 PostgreSQL
-> 数据预览返回真实行并脱敏
-> SELECT 查询成功
-> DROP / UPDATE / DELETE 被拦截
```

## 当前风险

- v32 真实数据库运行层优先支持 PostgreSQL；MySQL 已保留配置入口，真实连接池和 schema 同步后续扩展。
- 密码当前使用后端本地加密保存，生产环境应接企业密钥管理。
- SQL Guard 是轻量实现，生产场景建议升级为 SQL AST 解析和表级授权校验。
- 旧 8080 Python 多网站专员链路仍保留，但不是 v32 前端真实数据 MVP 的主链路。
