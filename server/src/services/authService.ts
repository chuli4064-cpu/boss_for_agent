// 认证服务：基于 Node 内置 crypto 实现，零额外依赖。
// - 口令哈希使用 scrypt（带随机盐，timingSafeEqual 比对）
// - 登录令牌使用 HMAC-SHA256 签名的精简版 JWT（HS256）
import {
  createHmac,
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { getRow, nowIso, run, type Row } from "../db/index.ts";
import { getJwtSecret, getTokenTtlSeconds } from "../config/env.ts";
import { logger } from "./logger.ts";

export class AuthError extends Error {}

export type AuthUser = {
  id: string;
  username: string;
  displayName: string;
  role: string;
  status: string;
};

type UserRow = Row & {
  id: string;
  username: string;
  password_hash: string;
  display_name: string;
  role: string;
  status: string;
};

// ---------- 口令哈希 ----------

const SCRYPT_KEYLEN = 64;

export function hashPassword(password: string) {
  const salt = randomBytes(16);
  const derived = scryptSync(password, salt, SCRYPT_KEYLEN);
  return `scrypt:${salt.toString("base64url")}:${derived.toString("base64url")}`;
}

export function verifyPassword(password: string, stored: string) {
  if (!stored.startsWith("scrypt:")) return false;
  const [, saltValue, hashValue] = stored.split(":");
  if (!saltValue || !hashValue) return false;
  const expected = Buffer.from(hashValue, "base64url");
  const derived = scryptSync(password, Buffer.from(saltValue, "base64url"), expected.length);
  return expected.length === derived.length && timingSafeEqual(expected, derived);
}

// ---------- HMAC-JWT（HS256）----------

function base64url(input: Buffer | string) {
  return Buffer.from(input).toString("base64url");
}

function signToken(payload: Record<string, unknown>) {
  const header = base64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = base64url(JSON.stringify(payload));
  const signature = createHmac("sha256", getJwtSecret()).update(`${header}.${body}`).digest("base64url");
  return `${header}.${body}.${signature}`;
}

/** 校验令牌并返回 payload，失败抛 AuthError。 */
export function verifyToken(token: string): Record<string, unknown> {
  const parts = token.split(".");
  if (parts.length !== 3) throw new AuthError("令牌格式无效");
  const [header, body, signature] = parts;
  const expected = createHmac("sha256", getJwtSecret()).update(`${header}.${body}`).digest("base64url");
  const provided = Buffer.from(signature);
  const expectedBuf = Buffer.from(expected);
  if (provided.length !== expectedBuf.length || !timingSafeEqual(provided, expectedBuf)) {
    throw new AuthError("令牌签名校验失败");
  }
  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    throw new AuthError("令牌内容无法解析");
  }
  const exp = Number(payload.exp);
  if (Number.isFinite(exp) && exp * 1000 < Date.now()) {
    throw new AuthError("登录已过期，请重新登录");
  }
  return payload;
}

// ---------- 用户与登录 ----------

function toAuthUser(row: UserRow): AuthUser {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name || row.username,
    role: row.role,
    status: row.status,
  };
}

export function getUserById(id: string): AuthUser | undefined {
  const row = getRow<UserRow>("SELECT * FROM users WHERE id = ?", [id]);
  return row ? toAuthUser(row) : undefined;
}

export function login(username: string, password: string): { token: string; user: AuthUser } {
  const name = String(username || "").trim();
  if (!name || !password) throw new AuthError("用户名和密码不能为空");
  const row = getRow<UserRow>("SELECT * FROM users WHERE username = ?", [name]);
  if (!row || !verifyPassword(password, row.password_hash)) {
    throw new AuthError("用户名或密码错误");
  }
  if (row.status !== "enabled") throw new AuthError("账号已被禁用，请联系管理员");

  const now = nowIso();
  run("UPDATE users SET last_login_at = ?, updated_at = ? WHERE id = ?", [now, now, row.id]);

  const issuedAt = Math.floor(Date.now() / 1000);
  const token = signToken({
    sub: row.id,
    username: row.username,
    role: row.role,
    iat: issuedAt,
    exp: issuedAt + getTokenTtlSeconds(),
  });
  return { token, user: toAuthUser(row) };
}

export function createUser(input: {
  username: string;
  password: string;
  displayName?: string;
  role?: string;
}): AuthUser {
  const username = String(input.username || "").trim();
  if (!username) throw new AuthError("用户名不能为空");
  if (!input.password) throw new AuthError("密码不能为空");
  if (getRow("SELECT id FROM users WHERE username = ?", [username])) {
    throw new AuthError("用户名已存在");
  }
  const now = nowIso();
  const id = `user_${randomUUID().replace(/-/g, "").slice(0, 10)}`;
  run(
    `INSERT INTO users (id, username, password_hash, display_name, role, status, last_login_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'enabled', '', ?, ?)`,
    [id, username, hashPassword(input.password), input.displayName || username, input.role || "admin", now, now],
  );
  return getUserById(id)!;
}

/** 首次启动引导：无任何用户时创建默认管理员。 */
export function ensureDefaultAdmin() {
  const existing = getRow<{ count: number }>("SELECT COUNT(*) AS count FROM users");
  if (Number(existing?.count ?? 0) > 0) return;

  const password = process.env.ADMIN_DEFAULT_PASSWORD || "admin12345";
  createUser({ username: "admin", password, displayName: "平台管理员", role: "super_admin" });

  if (!process.env.ADMIN_DEFAULT_PASSWORD) {
    logger.warn(
      "已创建默认管理员 admin / admin12345，请尽快通过 ADMIN_DEFAULT_PASSWORD 环境变量或后台修改口令。",
    );
  }
}
