// 运行时配置与密钥校验。集中处理"生产环境必须显式设置安全密钥"的约束，
// 避免使用占位/默认值导致数据库密码与登录令牌形同明文。
import { logger } from "../services/logger.ts";

/** 这些值要么是 .env.example 中的占位符，要么是历史硬编码的弱默认值，生产环境一律拒绝。 */
const INSECURE_ENCRYPTION_KEYS = new Set([
  "",
  "replace_with_secure_key",
  "agent-dispatch-center-local-key",
]);

const INSECURE_JWT_SECRETS = new Set([
  "",
  "replace_with_jwt_secret",
  "dev-insecure-jwt-secret",
]);

/** 开发环境下未显式设置 JWT 密钥时使用的稳定回退值（保证重启后旧令牌仍可用）。 */
const DEV_JWT_SECRET = "dev-insecure-jwt-secret";

export function isProduction() {
  return (process.env.NODE_ENV || "development").toLowerCase() === "production";
}

/**
 * 启动时校验关键安全配置。生产环境缺失或仍为占位/弱默认值时抛错，阻止服务启动；
 * 开发环境仅打印警告，保证本地零配置即可运行。
 */
export function assertRuntimeConfig() {
  const problems: string[] = [];

  const encryptionKey = process.env.DB_ENCRYPTION_KEY ?? "";
  if (INSECURE_ENCRYPTION_KEYS.has(encryptionKey.trim())) {
    problems.push("DB_ENCRYPTION_KEY 未设置或仍为默认/占位值（用于加密数据库连接密码）");
  }

  const jwtSecret = process.env.AUTH_JWT_SECRET ?? "";
  if (INSECURE_JWT_SECRETS.has(jwtSecret.trim())) {
    problems.push("AUTH_JWT_SECRET 未设置或仍为默认/占位值（用于签发登录令牌）");
  }

  if (problems.length === 0) return;

  const detail = problems.map((item) => `  - ${item}`).join("\n");
  if (isProduction()) {
    throw new Error(`生产环境启动被拒绝，请先设置以下安全配置：\n${detail}`);
  }
  logger.warn(`检测到不安全的配置（开发环境放行，生产环境会拒绝启动）：\n${detail}`);
}

/** 获取 JWT 签名密钥；开发环境允许回退到稳定的不安全默认值。 */
export function getJwtSecret() {
  const secret = (process.env.AUTH_JWT_SECRET ?? "").trim();
  return secret || DEV_JWT_SECRET;
}

/** 登录令牌有效期（秒），默认 12 小时。 */
export function getTokenTtlSeconds() {
  const hours = Number(process.env.AUTH_TOKEN_TTL_HOURS || 12);
  return (Number.isFinite(hours) && hours > 0 ? hours : 12) * 3600;
}
