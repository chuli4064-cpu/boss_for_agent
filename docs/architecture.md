# 内部网站移动端智能体平台

## 当前实现

本仓库实现了一个最小可运行平台：

- 标准库 Python 后端，提供网站智能体目录、动作清单读取、对话编排、权限策略和审计日志接口。
- 原生网页前端，包含智能体社区、报销系统样板页、移动端悬浮助手和日志视图。
- 网站专员控制台，支持启动专员实例、指派任务、暂停、继续、接管和终止。
- 动作清单优先的样板网站：`expense-system`。
- 接入生成脚本和 `embed-site-agent` skill。

## 运行方式

```bash
python backend/app.py
```

当前环境如果默认 `python` 不可用，可使用：

```bash
C:\Users\lichuang\miniconda3\envs\agent\python.exe backend\app.py
```

打开 `http://127.0.0.1:8080`，在右下角助手输入：

- `查询报销状态`
- `帮我填写 1200 元差旅报销`
- `帮我提交这张报销单`

## 安全边界

- 后端只允许规划动作清单内的动作。
- 高风险动作必须配置确认。
- 高风险动作由后端签发确认令牌；用户确认后回传令牌，执行日志必须带已确认令牌。
- 前端采集上下文时跳过密码、隐藏、文件、令牌和密钥类字段。
- 权限来自当前页面传入的用户权限，首版复用原网站登录态。
- 审计日志写入 `runtime/audit-log.jsonl`。

## 网站专员模型

一个网站专员不是单个聊天窗口，而是可被平台调度的运行实例：

- `SiteAgent`：网站专员模板，来自动作清单。
- `AgentInstance`：某个操作人启动的专员实例，记录当前状态、当前任务和当前页面。
- `TaskRun`：一次派发任务的运行记录，保存目标、规划结果、步骤、状态和风险确认要求。

当前控制台支持的实例状态：

- `idle`：待命。
- `running`：运行中。
- `paused`：已暂停。
- `takeover`：人工接管。
- `stopped`：已终止。

## API

- `GET /api/sites`：查看智能体社区列表。
- `GET /api/sites/{site_id}`：查看单个网站智能体详情和动作清单。
- `POST /api/sites`：注册新网站智能体，写入 `data/manifests`。
- `PATCH /api/sites/{site_id}/status`：启用或停用网站智能体。
- `POST /api/conversations`：根据用户目标、页面上下文和动作清单生成下一步动作。
- `GET /api/agent-instances`：查看已启动的网站专员实例。
- `POST /api/agent-instances`：启动一个网站专员实例。
- `GET /api/agent-instances/{instance_id}`：查看某个网站专员实例。
- `PATCH /api/agent-instances/{instance_id}/status`：暂停、继续、接管或终止网站专员。
- `POST /api/agent-instances/{instance_id}/tasks`：向网站专员派发任务。
- `GET /api/task-runs`：查看任务运行记录，可通过 `instance_id` 过滤。
- `POST /api/action-confirmations`：确认高风险动作令牌。
- `POST /api/events`：记录前端执行、取消和失败事件；高风险执行事件会校验确认令牌。
- `GET /api/audit`：查看最近审计日志。

## 后续替换点

- `ModelGateway` 当前是规则模型，可替换为云模型、本地模型或公司模型网关。
- `AgentOrchestrator` 当前是轻量编排，可替换或适配微软智能体框架。
- `ActionExecutor` 当前支持选择器、页面函数和滚动，可按网站稳定性扩展。
- `AgentControlService` 当前是内存态，后续可替换为数据库或任务队列。
