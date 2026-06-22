# 生产就绪度评估与改造路线图

> 评估日期：2026-06-21 ｜ 版本：v32 ｜ 评估范围：`server/`（主后端）、`frontend/agent-dispatch-center/`（控制台）、部署运维
>
> 结论摘要：**业务功能完成度约 70%，但生产工程化成熟度约 30%。** 核心 CRUD 与数据库代理链路已通，但在"认证、数据真实性、可部署性、可观测性"四个维度存在会直接导致线上事故的缺口。本文给出分级清单与改造顺序，并记录"第一步"已落地的内容。

---

## 一、阻塞项（不补不能上线）

| # | 问题 | 现状定位 | 影响 |
|---|------|---------|------|
| B1 | **后端零认证授权** | `server/src/routes/index.ts` 所有 `/api/*` 路由裸奔；`app.ts:27-36` CORS 配 `Access-Control-Allow-Origin: *` | 任何人可匿名增删 Agent、改库连接、跑查询 |
| B2 | **前端 mock 静默降级默认开启** | `client.ts:16` `VITE_ENABLE_MOCK_FALLBACK ?? true`；11 个页面在后端异常时切本地假数据并显示"来自 SQLite API" | Runs/Workflows/Tools 等"操作成功"实为本地，刷新即丢，会误导用户 |
| B3 | **元数据存单文件 SQLite 且无备份** | `server/src/db/index.ts` `node:sqlite` 单文件 | 无法多实例并发写；无备份策略，数据易丢 |
| B4 | **默认加密密钥** | `mvpService.ts:1292` fallback 到硬编码 `agent-dispatch-center-local-key` | 未改密钥时数据库密码形同明文 |
| B5 | **零部署能力 + CI 不覆盖主后端** | 无 Dockerfile/compose/CD；`scripts/*.ps1` 硬编码本机路径；CI 仅测 Python `backend/` | 无法被标准化部署与验证 |

## 二、重要项（上线前应补）

| # | 项目 | 现状 |
|---|------|------|
| I1 | 结构化日志（请求日志 + 操作审计） | 全是 `console.log` |
| I2 | 可观测性：metrics / 告警 / 深度健康检查 / readiness/liveness | `/health` 仅返回 `{status:"ok"}` |
| I3 | 输入校验（schema） | 仅手写 `requiredString()` |
| I4 | 接口限流 rate-limit | 无 |
| I5 | 前端全局 ErrorBoundary | 无，组件崩溃即白屏 |
| I6 | 统一错误响应 + 500 兜底 | `apiController.ts` 未知错误一律 400，无 500 路径 |
| I7 | 明确双后端定位 | `server/`(主) 与 `backend/`(Python 遗留) 未打通，共享 `static/`、`/api` 前缀易混 |

## 三、可后续迭代

helmet 安全头、数据库迁移框架、索引优化、Settings/Permissions 真正实现（当前为 PlaceholderPage）、骨架屏、OpenAPI 文档、错误监控（Sentry）、密钥轮转、Secret 托管（Vault/K8s Secret）。

---

## 四、改造路线（三阶段）

**第一步 —— 堵致命洞**：认证授权 + 关闭 mock 静默降级 + 默认密钥校验 + 统一错误处理。
**第二步 —— 可部署可验证**：Dockerfile + docker-compose + CI 接入 server/前端 + 生产改 PostgreSQL + 备份。
**第三步 —— 扛得住查得到**：pino 日志 + 限流 + zod 校验 + 健康检查增强 + 前端 ErrorBoundary。

---

## 五、第一步落地记录（本次改动）

> 设计原则：沿用本仓库"刻意精简、零额外依赖"的风格，认证用 Node 内置 `crypto`（HMAC-SHA256 JWT + scrypt 口令哈希）实现，不引入 jsonwebtoken/bcrypt。

### 后端 `server/`
- 新增 `users` 表（`src/db/schema.ts`）：id / username / password_hash / display_name / role / status。
- 新增 `src/services/authService.ts`：scrypt 口令哈希与校验、HMAC-JWT 签发/校验、登录、`ensureDefaultAdmin()` 引导默认管理员。
- 新增 `src/middleware/auth.ts`：`authenticate`（校验 `Authorization: Bearer`，注入 `req.user`，失败 401）、`requireRole`（按角色授权）。
- 新增 `src/routes/auth.ts`：`POST /api/auth/login`、`GET /api/auth/me`（公开/受保护）。
- 新增 `src/config/env.ts`：`assertRuntimeConfig()` —— 生产环境缺失或仍为占位值的 `DB_ENCRYPTION_KEY` / `AUTH_JWT_SECRET` 直接拒绝启动；提供 JWT 密钥/有效期读取。
- 改 `src/routes/index.ts`：`apiRouter` 顶部挂 `authenticate`，保护全部业务路由。
- 改 `src/controllers/apiController.ts`：新增 `ValidationError`/`AuthError`，错误分类映射 401/400/404/500，未知错误记日志且不外泄内部细节。
- 改 `src/app.ts`：启动即 `assertRuntimeConfig()` + `ensureDefaultAdmin()`；挂载 auth 路由；新增 Express 全局错误中间件与进程级 `unhandledRejection`/`uncaughtException` 兜底。
- 改 `.env.example`：新增 `AUTH_JWT_SECRET`、`AUTH_TOKEN_TTL_HOURS`、`ADMIN_DEFAULT_PASSWORD`。

### 前端 `frontend/agent-dispatch-center/`
- 改 `src/api/client.ts`：注入 `Authorization` 头；`401` 自动清除 token 并跳登录；**mock fallback 改为生产构建默认关闭**（`VITE_ENABLE_MOCK_FALLBACK` 未显式设置时，`import.meta.env.PROD` 下为 `false`，开发下仍为 `true`）。
- 新增 `src/api/authApi.ts`、`src/auth/AuthContext.tsx`、`src/pages/LoginPage.tsx`。
- 改 `src/routes/AppRoutes.tsx`：`AuthProvider` 包裹 + `/login` 路由 + 未登录守卫。
- 改 `src/components/layout/TopHeader.tsx`：显示当前用户并提供退出登录。
- 新增 `.env.production`（`VITE_ENABLE_MOCK_FALLBACK=false`）。

### 默认管理员
首次启动自动创建：用户名 `admin`，口令取 `ADMIN_DEFAULT_PASSWORD`（未设置则为 `admin12345` 并打印警告）。**上线前务必通过环境变量改掉。**

---

## 六、第二步落地记录（本次改动）

> 决策：元数据保持 **SQLite + 持久卷 + 定时备份**（不迁 PostgreSQL）；编排做到 **Dockerfile + docker-compose** 单机生产。详见 `docs/deployment.md`。

### 容器化
- 新增 `Dockerfile`：多阶段（构建前端 → 安装后端运行时依赖 → 运行时同时托管 API 与静态前端），运行时基于 `node:22-bookworm-slim` 直接跑 TS。
- 新增 `.dockerignore`：排除 node_modules、密钥、数据、构建产物，缩小构建上下文。

### 编排
- 新增 `docker-compose.yml`：`app` + `postgres`（受管数据源）+ `backup` 三服务；`app-data`/`app-uploads`/`pg-data` 持久卷；应用与 PostgreSQL 均带 healthcheck；生产必填密钥缺失即拒绝启动。
- 扩展根 `.env.example`：新增 Compose/生产段（`AUTH_JWT_SECRET`、`ADMIN_DEFAULT_PASSWORD`、`POSTGRES_*`、`BACKUP_*`）。

### 备份（解决 B3 的"无备份"）
- 新增 `scripts/backup-sqlite.sh`：在线 `.backup`（WAL 安全）+ gzip + 按数量轮转；既可作 compose 常驻循环，也可 `once` 手动单次。
- `docs/deployment.md` 记录备份/恢复/升级流程。

### CI（解决 B5 的"CI 不覆盖主后端"）
- `.github/workflows/ci.yml` 新增 `server`（`npm ci` + `npm run typecheck`）与 `frontend`（`npm ci` + `npm run build`）两个 job，与既有 Python `test` 并行。

### 收尾
- `.gitignore` 补充 `.env`、`server/data/`、`server/uploads/`、`backups/`、`*.db*`，防止密钥与数据入库。

### 仍未覆盖（留待后续）
- 元数据多实例横向扩展（需迁 PostgreSQL，已知大工程，本次按决策搁置）。
- K8s manifests（本阶段按决策只做 compose）。

---

## 七、第三步落地记录（本次改动）

> 沿用零依赖风格：日志、限流、校验均用 Node 内置能力自写，未引入 pino/express-rate-limit/zod。

### 结构化日志（解决 I1）
- 新增 `src/services/logger.ts`：单行 JSON 日志，`LOG_LEVEL` 控制级别。
- 新增 `src/middleware/requestLogger.ts`：每请求生成 `requestId`（回写 `X-Request-Id`），响应结束记录方法/路径/状态码/耗时/用户；4xx→warn、5xx→error、健康探针→debug。
- `app.ts`/`apiController.ts`/`env.ts`/`authService.ts` 的核心 `console.*` 改为 logger（`schema.ts`/`seed.ts` 的 CLI 输出保留）。

### 接口限流（解决 I4）
- 新增 `src/middleware/rateLimit.ts`：内存固定窗口（单实例，多实例需换 Redis）。
- 全局 `/api` 600 次/分钟/IP；`/auth/login` 10 次/分钟/IP（防爆破）。超限返回 429 + `Retry-After`。
- `app.set("trust proxy", 1)`，反代后取真实 IP。

### 输入校验（解决 I3，示范性接入）
- 新增 `src/utils/validate.ts`：`asObject`/`requireString`/`intInRange`。
- 登录端点校验体为对象且用户名/密码非空；数据库连接 `port`(1-65535)/`poolSize`(1-100)/`timeout`(1-3600) 范围校验。其余端点可后续逐步接入同一工具。

### 健康检查增强（解决 I2 部分）
- `/health` 增加 SQLite 探测与 `uptimeSeconds`，DB 异常返回 503；新增 `/live`（存活）与 `/ready`（初始化完成且 DB 可读，否则 503）。探针置于限流之前，避免误伤。

### 前端 ErrorBoundary（解决 I5）
- 新增 `src/components/ErrorBoundary.tsx`，在 `App.tsx` 包裹全局；渲染崩溃显示回退页 + 刷新入口，预留接入错误监控位置。

### 验证
- server `npm run typecheck` ✅；前端 `npm run build` ✅
- 运行时冒烟：`/live`/`/ready`/`/health` 正常；登录第 11 次起 429；`port=99999`→400、`poolSize=0`→400、非对象登录体→400；日志为结构化 JSON ✅

### 仍未覆盖（留待后续）
- 输入校验全量接入所有写入端点（本次为示范性接入）。
- 日志采集落地（ELK/Loki 等）、metrics 暴露（Prometheus）、告警。
- 错误监控（Sentry）实际接入（ErrorBoundary 已预留位置）。
