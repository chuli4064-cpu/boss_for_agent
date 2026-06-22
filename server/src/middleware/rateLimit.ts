import type { NextFunction, Request, Response } from "express";

// 零依赖的内存固定窗口限流。注意：状态仅存在于单进程内存，多实例部署需改用共享存储（如 Redis）。
// 当前 server 为单实例（SQLite 亦单文件），此实现与整体架构一致。

interface RateLimitOptions {
  windowMs: number;
  max: number;
  message?: string;
  /** 自定义限流键，默认按客户端 IP。 */
  keyGenerator?: (request: Request) => string;
}

interface Bucket {
  count: number;
  resetAt: number;
}

function clientIp(request: Request): string {
  return request.ip || request.socket.remoteAddress || "unknown";
}

export function rateLimit(options: RateLimitOptions) {
  const { windowMs, max, message = "请求过于频繁，请稍后再试", keyGenerator = clientIp } = options;
  const buckets = new Map<string, Bucket>();

  // 周期清理过期桶，避免内存无限增长；unref 不阻止进程退出。
  const sweeper = setInterval(() => {
    const now = Date.now();
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(key);
    }
  }, windowMs);
  sweeper.unref?.();

  return (request: Request, response: Response, next: NextFunction) => {
    const key = keyGenerator(request);
    const now = Date.now();
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;

    response.setHeader("X-RateLimit-Limit", String(max));
    response.setHeader("X-RateLimit-Remaining", String(Math.max(0, max - bucket.count)));

    if (bucket.count > max) {
      const retryAfter = Math.ceil((bucket.resetAt - now) / 1000);
      response.setHeader("Retry-After", String(retryAfter));
      response.status(429).json({ error: message });
      return;
    }
    next();
  };
}
