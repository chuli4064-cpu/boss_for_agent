import { Router } from "express";
import { send } from "../controllers/apiController.ts";
import { authenticate } from "../middleware/auth.ts";
import { rateLimit } from "../middleware/rateLimit.ts";
import { login } from "../services/authService.ts";
import { asObject, requireString } from "../utils/validate.ts";

// 认证路由：登录公开，其余需令牌。挂载在 /api 之下，先于受保护的业务路由注册。
export const authRouter = Router();

// 登录端点严格限流，防暴力破解（每 IP 每分钟 10 次）。
const loginRateLimit = rateLimit({ windowMs: 60_000, max: 10, message: "登录尝试过于频繁，请稍后再试" });

authRouter.post(
  "/auth/login",
  loginRateLimit,
  send((request) => {
    const body = asObject(request.body);
    return login(requireString(body.username, "用户名"), requireString(body.password, "密码"));
  }),
);

authRouter.get("/auth/me", authenticate, send((request) => ({ user: request.user })));
