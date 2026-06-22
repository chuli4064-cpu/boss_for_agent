import { ValidationError } from "../controllers/apiController.ts";

// 轻量输入校验工具（零依赖）。配合路由/服务层使用，抛出的 ValidationError 会被映射为 HTTP 400。

/** 确保请求体是普通对象（非 null / 数组 / 基本类型）。 */
export function asObject(value: unknown, message = "请求体必须是 JSON 对象"): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ValidationError(message);
  }
  return value as Record<string, unknown>;
}

/** 必填非空字符串。 */
export function requireString(value: unknown, field: string): string {
  const text = value == null ? "" : String(value).trim();
  if (!text) throw new ValidationError(`${field} 不能为空`);
  return text;
}

/**
 * 整数范围校验。value 为空时返回 fallback（若提供），否则报错；
 * 越界或非整数一律报错，避免负数 / 超大值写入。
 */
export function intInRange(
  value: unknown,
  options: { field: string; min: number; max: number; fallback?: number },
): number {
  const { field, min, max, fallback } = options;
  if (value == null || value === "") {
    if (fallback !== undefined) return fallback;
    throw new ValidationError(`${field} 不能为空`);
  }
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) {
    throw new ValidationError(`${field} 必须是整数`);
  }
  if (parsed < min || parsed > max) {
    throw new ValidationError(`${field} 必须在 ${min}-${max} 之间`);
  }
  return parsed;
}
