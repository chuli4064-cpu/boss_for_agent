import type { NextFunction, Request, Response } from "express";
import { randomUUID } from "node:crypto";
import { logger } from "../services/logger.ts";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      id?: string;
    }
  }
}

// 健康探针不产生 info 噪音（仍可在 debug 级查看）。
const QUIET_PATHS = new Set(["/health", "/live", "/ready"]);

/** 为每个请求生成 requestId，并在响应结束时记录方法/路径/状态码/耗时/用户。 */
export function requestLogger(request: Request, response: Response, next: NextFunction) {
  const requestId = request.header("x-request-id") || randomUUID();
  request.id = requestId;
  response.setHeader("X-Request-Id", requestId);

  const startedAt = process.hrtime.bigint();
  response.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
    const fields = {
      requestId,
      method: request.method,
      path: request.originalUrl,
      status: response.statusCode,
      durationMs: Math.round(durationMs * 10) / 10,
      ip: request.ip,
      userId: request.user?.id,
    };
    const quiet = QUIET_PATHS.has(request.path);
    if (response.statusCode >= 500) {
      logger.error("请求完成", fields);
    } else if (response.statusCode >= 400) {
      logger.warn("请求完成", fields);
    } else if (quiet) {
      logger.debug("请求完成", fields);
    } else {
      logger.info("请求完成", fields);
    }
  });

  next();
}
