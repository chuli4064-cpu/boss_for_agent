# syntax=docker/dockerfile:1
# 多阶段镜像：构建前端 -> 安装后端运行时依赖 -> 运行时同时托管 REST API 与静态前端。
# 运行时使用 Node 22（内置 node:sqlite 与 --experimental-strip-types，直接运行 TS，无需编译产物）。

# ---------- 1) 构建前端 ----------
FROM node:22-bookworm-slim AS frontend
WORKDIR /build/frontend/agent-dispatch-center
COPY frontend/agent-dispatch-center/package.json frontend/agent-dispatch-center/package-lock.json ./
RUN npm ci
COPY frontend/agent-dispatch-center/ ./
# build 脚本 outDir 为 ../../static/boss-console，产物落到 /build/static/boss-console。
# 生产构建会加载 .env.production（VITE_ENABLE_MOCK_FALLBACK=false）。
RUN npm run build

# ---------- 2) 安装后端运行时依赖 ----------
FROM node:22-bookworm-slim AS server-deps
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev

# ---------- 3) 运行时 ----------
FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app/server

COPY server/package.json server/package-lock.json ./
COPY --from=server-deps /app/server/node_modules ./node_modules
COPY server/ ./
# 内置前端静态资源（app.ts 默认从 ../static/boss-console 读取，相对 /app/server 即 /app/static/boss-console）。
COPY --from=frontend /build/static/boss-console /app/static/boss-console

# 数据与上传目录，挂载持久卷。
RUN mkdir -p /app/server/data /app/server/uploads

EXPOSE 8000
CMD ["npm", "start"]
