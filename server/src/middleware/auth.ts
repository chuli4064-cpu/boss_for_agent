import type { NextFunction, Request, Response } from "express";
import { AuthError, getUserById, verifyToken, type AuthUser } from "../services/authService.ts";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

function readBearerToken(request: Request): string | null {
  const header = request.header("authorization") || request.header("Authorization");
  if (!header) return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1].trim() : null;
}

/** 校验 Authorization: Bearer 令牌，注入 req.user；失败返回 401。 */
export function authenticate(request: Request, response: Response, next: NextFunction) {
  const token = readBearerToken(request);
  if (!token) {
    response.status(401).json({ error: "未登录或缺少访问令牌" });
    return;
  }
  try {
    const payload = verifyToken(token);
    const user = getUserById(String(payload.sub || ""));
    if (!user || user.status !== "enabled") {
      response.status(401).json({ error: "登录已失效，请重新登录" });
      return;
    }
    request.user = user;
    next();
  } catch (error) {
    const message = error instanceof AuthError ? error.message : "令牌校验失败";
    response.status(401).json({ error: message });
  }
}

/** 限定角色访问；需配合 authenticate 使用。 */
export function requireRole(...roles: string[]) {
  return (request: Request, response: Response, next: NextFunction) => {
    if (!request.user) {
      response.status(401).json({ error: "未登录" });
      return;
    }
    if (roles.length > 0 && !roles.includes(request.user.role)) {
      response.status(403).json({ error: "权限不足" });
      return;
    }
    next();
  };
}
