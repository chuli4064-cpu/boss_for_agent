# 部署手册（Docker Compose 单机）

> 适用于 `server/`（主后端，内置托管前端）。`backend/`（Python 遗留）不在本编排内。
> 编排包含三个服务：`app`（API + 前端）、`postgres`（受管数据源）、`backup`（SQLite 定时备份）。

## 1. 前置条件
- 已安装 Docker 与 Docker Compose v2（`docker compose version`）。
- 服务器可访问镜像仓库以拉取 `node:22-bookworm-slim`、`postgres:16-alpine`、`alpine:3.20`。

## 2. 准备环境变量
```bash
cp .env.example .env
```
编辑 `.env`，**至少**填好以下项（缺失会导致容器拒绝启动）：

| 变量 | 说明 |
|------|------|
| `DB_ENCRYPTION_KEY` | 数据库连接密码的 AES 加密密钥，强随机值（≥32 字符） |
| `AUTH_JWT_SECRET` | 登录令牌签名密钥，强随机值 |
| `ADMIN_DEFAULT_PASSWORD` | 首次启动创建的管理员 `admin` 初始口令 |
| `POSTGRES_PASSWORD` | 受管 PostgreSQL 口令 |

生成随机密钥：
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

## 3. 构建并启动
```bash
docker compose up -d --build
```
- 前端在镜像构建阶段以生产模式打包（`VITE_ENABLE_MOCK_FALLBACK=false`，关闭 mock 静默降级）。
- 首次启动自动建表并创建管理员 `admin`。

访问 `http://<服务器IP>:8000` ，用 `admin` + 你设置的口令登录。

健康检查：`curl http://127.0.0.1:8000/health` → `{"status":"ok"}`。

## 4. 数据持久化
| 数据 | 卷 | 容器内路径 |
|------|----|-----------|
| SQLite 元数据 | `app-data` | `/app/server/data` |
| 上传文件 | `app-uploads` | `/app/server/uploads` |
| PostgreSQL 数据 | `pg-data` | `/var/lib/postgresql/data` |

卷不会随 `docker compose down` 删除；执行 `docker compose down -v` 才会清空（谨慎）。

## 5. 备份与恢复
`backup` 服务每 `BACKUP_INTERVAL_SECONDS`（默认 86400 秒）做一次在线备份，gzip 后存到宿主机 `./backups/`，保留最近 `BACKUP_KEEP`（默认 7）份。

手动立即备份一次：
```bash
docker compose exec backup sh /backup/backup-sqlite.sh once
```

恢复某个备份：
```bash
docker compose stop app
gunzip -c backups/app-YYYYMMDD-HHMMSS.db.gz > restore.db
docker compose cp restore.db app:/app/server/data/app.db
# 清理可能残留的 WAL/SHM
docker compose exec app sh -c "rm -f /app/server/data/app.db-wal /app/server/data/app.db-shm"
docker compose start app
```

> PostgreSQL（受管数据源）的备份由其自身负责，可用 `pg_dump` 另行定时导出。

## 6. 升级
```bash
git pull
docker compose up -d --build
```
建表使用 `CREATE TABLE IF NOT EXISTS`，升级不会丢失既有数据。**升级前建议先手动备份一次**（见上）。

## 7. 日志与排障
```bash
docker compose logs -f app        # 应用日志
docker compose ps                 # 各服务健康状态
```
- 启动即报"生产环境启动被拒绝"：说明 `DB_ENCRYPTION_KEY` 或 `AUTH_JWT_SECRET` 未设置/仍为占位值。
- 登录返回 401：确认使用的是 `admin` 与 `.env` 中 `ADMIN_DEFAULT_PASSWORD`（仅首次启动生效；之后改库或重置）。

## 8. 安全清单（上线前）
- [ ] `.env` 不进版本库（已在 `.gitignore` 覆盖）。
- [ ] 四个必填密钥均为强随机值，且与开发环境不同。
- [ ] 反向代理（Nginx/Caddy）启用 HTTPS，仅暴露 443，对外不直接暴露 8000。
- [ ] `./backups` 目录纳入宿主机层面的异地备份。
