# Agent Dispatch Center

当前版本：v32

Agent Dispatch Center 是一个多智能体协同调度控制台。前端负责展示 Dashboard、Agent Hub、Workflows、Runs、Traces、Tools、Knowledge、Permissions、Database 等页面；后端提供统一 REST API、SQLite 元数据持久化，以及通过后端安全连接 PostgreSQL 的数据库接入能力。

前端不会直接连接数据库，也不会保存或读取数据库密码。数据库账号、密码、主机、端口等敏感信息只在后端处理。

## 项目结构

```text
server/                          Node.js + Express 后端 API
server/src/db/                   SQLite schema 与 seed
server/src/services/             业务服务、PostgreSQL 连接池和数据库接入逻辑
server/data/app.db               本地 SQLite 元数据数据库
frontend/agent-dispatch-center/  React + TypeScript + Tailwind 前端
static/boss-console/             前端构建产物
backend/                         旧 Python 智能体平台后端，仍保留
docs/                            文档和修改记录
```

## 当前能力

- 前端统一通过 `VITE_API_BASE_URL` 调用后端 REST API。
- 后端使用 SQLite 保存 Agent、Workflow、Run、Run Step、Tool、Knowledge、Role、Permission、Database Connection 等元数据。
- Database 页面通过后端 API 管理 PostgreSQL / MySQL 连接配置。
- PostgreSQL 已接入真实连接池，支持测试连接、同步表结构、查看字段、脱敏预览、只读 SELECT 查询和查询审计。
- 密码以加密值保存在后端元数据中，接口不会向前端返回 password。
- 没有后端时，前端保留 mock fallback，便于本地调试 UI。

## 快速启动

安装后端依赖并初始化数据：

```powershell
cd 'C:\Users\lichuang\Documents\New project\server'
npm install --cache ..\.npm-cache
npm run db:seed
npm run dev
```

后端默认地址，同时也会托管构建后的 Agent Dispatch Center 页面：

```text
http://127.0.0.1:8000
http://127.0.0.1:8000/api
```

启动前端开发服务器：

```powershell
cd 'C:\Users\lichuang\Documents\New project\frontend\agent-dispatch-center'
npm install
npm run dev
```

Vite 会输出前端访问地址，通常是：

```text
http://127.0.0.1:5173
```

构建前端静态产物：

```powershell
cd 'C:\Users\lichuang\Documents\New project\frontend\agent-dispatch-center'
npm run build
```

构建产物会输出到：

```text
static/boss-console
static/boss-console/index.v32.html
```

## PostgreSQL 接入

你当前本地 PostgreSQL 数据库 `aagent_center` 已存在。后端可以通过环境变量自动注册该真实数据源，也可以在 Database 页面手动新增连接。

推荐在 `server\.env` 中配置：

```env
PORT=8000
SQLITE_DB_PATH=./data/app.db
DB_ENCRYPTION_KEY=replace_with_secure_key
FILL_AGENT_DATABASE_URL=postgresql://postgres:replace_with_password@localhost:5432/aagent_center
FILL_AGENT_DATABASE_NAME=本地 Agent Center PostgreSQL
```

然后启动后端：

```powershell
cd 'C:\Users\lichuang\Documents\New project\server'
npm run dev
```

后端启动时会把环境变量中的 PostgreSQL 注册为数据库连接。前端 Database 页面可以直接执行：

- 测试连接
- 同步表结构
- 查看字段
- 预览数据
- 执行只读 SELECT 查询
- 查看同步日志和查询审计

## 主要 API

```text
GET    /api/dashboard/summary
GET    /api/agents
POST   /api/agents
PUT    /api/agents/:id
DELETE /api/agents/:id
GET    /api/workflows
POST   /api/workflows
PUT    /api/workflows/:id
DELETE /api/workflows/:id
GET    /api/runs
POST   /api/runs
PUT    /api/runs/:id
DELETE /api/runs/:id
GET    /api/runs/:runId/steps
POST   /api/runs/:runId/steps
GET    /api/tools
POST   /api/tools
PUT    /api/tools/:id
DELETE /api/tools/:id
GET    /api/knowledge
POST   /api/knowledge/folders
POST   /api/knowledge/documents
GET    /api/permissions
GET    /api/roles
GET    /api/database/stats
GET    /api/database/connections
POST   /api/database/connections
GET    /api/database/connections/:id
PUT    /api/database/connections/:id
DELETE /api/database/connections/:id
POST   /api/database/connections/:id/test
POST   /api/database/connections/:id/sync-schema
GET    /api/database/connections/:id/schema
GET    /api/database/connections/:id/tables/:tableName/columns
GET    /api/database/connections/:id/tables/:tableName/preview
POST   /api/database/query
GET    /api/database/sync-logs
GET    /api/database/agent-bindings
POST   /api/database/agent-bindings
```

## 验证

后端类型检查：

```powershell
cd 'C:\Users\lichuang\Documents\New project\server'
npm run typecheck
```

前端构建：

```powershell
cd 'C:\Users\lichuang\Documents\New project\frontend\agent-dispatch-center'
npm run build
```

数据库接入烟测应覆盖：

```text
创建或自动注册连接 -> 测试连接 -> 同步 schema -> 查看表结构 -> 查看字段 -> 预览数据 -> 执行 SELECT -> 危险 SQL 被拦截
```

## 安全边界

- 前端不直连 PostgreSQL / MySQL。
- 前端代码不包含数据库 host、账号、密码或 token。
- 后端不返回 password。
- SQL 查询只允许 SELECT。
- 多语句、写操作和危险关键字会被后端拦截。
- 预览和查询结果会对敏感字段脱敏。
- 当前 MySQL 连接配置可保存，真实同步和查询优先实现 PostgreSQL。
- 当前 SQL 安全检查是轻量实现，生产环境建议升级为严格 SQL 解析和权限表级校验。
