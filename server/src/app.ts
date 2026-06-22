import express from "express";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { closeDatabase, getRow } from "./db/index.ts";
import { initSchema } from "./db/schema.ts";
import { apiRouter } from "./routes/index.ts";
import { authRouter } from "./routes/auth.ts";
import { apiNotFound, errorHandler } from "./controllers/apiController.ts";
import { assertRuntimeConfig } from "./config/env.ts";
import { closeRemotePools } from "./services/databaseRuntime.ts";
import { ensureDefaultAdmin } from "./services/authService.ts";
import { logger } from "./services/logger.ts";
import { requestLogger } from "./middleware/requestLogger.ts";
import { rateLimit } from "./middleware/rateLimit.ts";
import { bootstrapDatabaseConnectionFromEnv } from "./services/mvpService.ts";

loadEnvFile();
assertRuntimeConfig();

const startedAt = Date.now();
let appReady = false;

/** 探测 SQLite 是否可读。 */
function checkDatabase(): boolean {
  try {
    getRow("SELECT 1 AS ok");
    return true;
  } catch {
    return false;
  }
}

const port = Number(process.env.PORT || 8000);
const uploadDir = resolve(process.cwd(), process.env.UPLOAD_DIR || "./uploads");
const bossConsoleDir = resolve(process.cwd(), process.env.BOSS_CONSOLE_DIR || "../static/boss-console");

export function createApp() {
  initSchema();
  ensureDefaultAdmin();
  try {
    bootstrapDatabaseConnectionFromEnv();
  } catch (error) {
    logger.warn(error instanceof Error ? error.message : "数据库环境变量注册失败");
  }
  const app = express();
  // 反向代理后 req.ip 取自 X-Forwarded-For，限流/日志才能拿到真实客户端 IP。
  app.set("trust proxy", 1);

  app.use(express.json({ limit: "10mb" }));
  app.use((request, response, next) => {
    response.header("Access-Control-Allow-Origin", "*");
    response.header("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
    response.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
    if (request.method === "OPTIONS") {
      response.sendStatus(204);
      return;
    }
    next();
  });
  app.use(requestLogger);

  // 健康检查放在限流之前，避免编排平台的探针被限流误伤。
  // /live：进程存活；/ready：是否完成初始化且数据库可读；/health：深度检查 + 运行时长。
  app.get("/live", (_request, response) => {
    response.json({ status: "alive" });
  });
  app.get("/ready", (_request, response) => {
    const dbOk = checkDatabase();
    if (appReady && dbOk) {
      response.json({ status: "ready" });
    } else {
      response.status(503).json({ status: "not-ready", checks: { initialized: appReady, database: dbOk } });
    }
  });
  app.get("/health", (_request, response) => {
    const dbOk = checkDatabase();
    const body = {
      status: dbOk ? "ok" : "degraded",
      uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
      checks: { database: dbOk ? "ok" : "down" },
    };
    response.status(dbOk ? 200 : 503).json(body);
  });

  app.use("/uploads", express.static(uploadDir));
  // 全局 API 限流（每 IP 每分钟 600 次），登录端点另有更严格限流。
  app.use("/api", rateLimit({ windowMs: 60_000, max: 600 }));
  // 认证路由先于受保护的业务路由挂载（/api/auth/login 公开，其余 /api/* 需令牌）。
  app.use("/api", authRouter);
  app.use("/api", apiRouter);
  app.use("/api", apiNotFound);
  appReady = true;
  if (existsSync(join(bossConsoleDir, "index.html"))) {
    app.use(express.static(bossConsoleDir));
    app.get("*", (request, response, next) => {
      if (request.path.startsWith("/api/") || request.path.startsWith("/uploads/")) {
        next();
        return;
      }
      response.sendFile(join(bossConsoleDir, "index.html"));
    });
  }
  app.use(errorHandler);
  return app;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const server = createApp().listen(port, () => {
    logger.info("Agent Dispatch Center API 已启动", { url: `http://127.0.0.1:${port}` });
  });
  let shuttingDown = false;

  async function shutdown(signal: NodeJS.Signals) {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info("收到关闭信号，正在关闭 API 服务", { signal });
    server.close(async () => {
      try {
        await closeRemotePools();
      } catch (error) {
        logger.warn(error instanceof Error ? error.message : "PostgreSQL 连接池关闭失败");
      } finally {
        closeDatabase();
        process.exit(0);
      }
    });
  }

  process.once("SIGINT", (signal) => void shutdown(signal));
  process.once("SIGTERM", (signal) => void shutdown(signal));

  // 进程级兜底：记录未捕获异常而非静默退出，避免单个请求把整个服务带崩。
  process.on("unhandledRejection", (reason) => {
    logger.error("未处理的 Promise 拒绝", { err: reason });
  });
  process.on("uncaughtException", (error) => {
    logger.error("未捕获异常", { err: error });
  });
}

function loadEnvFile() {
  const envPath = resolve(process.cwd(), ".env");
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const index = trimmed.indexOf("=");
    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim().replace(/^['"]|['"]$/g, "");
    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}
