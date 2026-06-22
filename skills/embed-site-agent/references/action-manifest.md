# 动作清单规范

动作清单是内部网站智能体的权限边界。智能体只能规划和执行清单中声明的动作。

## 必填字段

- `site_id`：网站唯一标识，使用小写短横线。
- `base_urls`：允许接入的内部网站地址。
- `status`：`enabled` 或 `disabled`。
- `actions`：动作数组。

## 动作字段

- `action_id`：动作唯一标识。
- `page_match`：页面路径匹配规则，支持精确路径和末尾 `*` 前缀匹配。
- `description`：给用户和智能体看的动作说明。
- `inputs`：动作参数。
- `executor`：浏览器端执行方式，支持 `selector`、`function`、`scroll`。
- `risk_level`：`low`、`medium`、`high`。
- `requires_confirm`：高风险动作必须为 `true`。
- `permission`：复用原网站权限或映射后的权限标识。
- `examples`：用户可能说出的触发语。

## 风险规则

- 查询、滚动、打开详情通常为 `low`。
- 填表、筛选、生成草稿通常为 `medium`。
- 提交、删除、审批、付款、导出敏感数据必须为 `high` 且 `requires_confirm: true`。

## 上线检查

- 注册新网站后默认保持 `disabled`，验证通过后再启用。
- 高风险动作必须在后端响应中返回确认令牌。
- 前端执行高风险动作前必须调用 `/api/action-confirmations`。
- `action_executed` 日志必须包含已确认令牌。
