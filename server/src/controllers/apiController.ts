import type { NextFunction, Request, Response } from "express";
import { NotFoundError } from "../services/mvpService.ts";
import { AuthError } from "../services/authService.ts";
import { logger } from "../services/logger.ts";

export type Handler = (request: Request, response: Response) => unknown | Promise<unknown>;

/** 显式的入参校验错误（400）。业务层旧有的普通 Error 仍按 400 处理以兼容既有约定。 */
export class ValidationError extends Error {}

function statusForError(error: unknown) {
  if (error instanceof NotFoundError) return 404;
  if (error instanceof AuthError) return 401;
  if (error instanceof ValidationError) return 400;
  // 兼容业务层历史上用普通 Error 表达的校验失败 -> 400；其余未知错误 -> 500。
  if (error instanceof Error) return 400;
  return 500;
}

export function send(handler: Handler) {
  return async (request: Request, response: Response) => {
    try {
      const result = await handler(request, response);
      if (!response.headersSent) {
        response.json(result ?? {});
      }
    } catch (error) {
      const status = statusForError(error);
      const message = error instanceof Error ? error.message : "请求失败";
      if (status >= 500) {
        logger.error("接口处理失败", {
          requestId: request.id,
          method: request.method,
          path: request.originalUrl,
          err: error,
        });
        response.status(500).json({ error: "服务器内部错误" });
        return;
      }
      response.status(status).json({ error: message });
    }
  };
}

export function created(handler: Handler) {
  return send(async (request, response) => {
    const result = await handler(request, response);
    response.status(201);
    return result;
  });
}

/** 未匹配到的 /api 路由 -> 404。 */
export function apiNotFound(request: Request, response: Response) {
  response.status(404).json({ error: `接口不存在：${request.method} ${request.path}` });
}

/** Express 全局错误兜底：捕获逃逸出 send() 的错误（如 JSON 解析失败、中间件异常）。 */
export function errorHandler(error: unknown, request: Request, response: Response, _next: NextFunction) {
  if (response.headersSent) return;
  const status = statusForError(error);
  if (status >= 500) {
    logger.error("未捕获的请求错误", {
      requestId: request.id,
      method: request.method,
      path: request.originalUrl,
      err: error,
    });
    response.status(500).json({ error: "服务器内部错误" });
    return;
  }
  const message = error instanceof Error ? error.message : "请求失败";
  response.status(status).json({ error: message });
}
