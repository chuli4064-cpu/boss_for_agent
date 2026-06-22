# AgentScope 框架试用结论

## 结论

AgentScope 可以实现当前平台需要的“网站专员”后端编排层，但不能单独完成网页控制。网页控制仍然需要现有的前端 SDK、网站适配器、动作清单和命令队列。

最合适的接入方式是把 AgentScope 放在 `AgentOrchestrator` 和 `ModelGateway` 这一层，用它负责意图理解、规划、工具调用和多智能体协作；继续保留当前平台的动作清单、权限策略、用户确认、审计日志、网页轮询执行机制。

## 能实现的部分

- 把每个网站动作清单映射成 AgentScope 工具。
- 把网页执行动作建模成 external tool：AgentScope 只生成工具调用，真实执行交给目标网页 SDK。
- 通过权限机制承接高风险动作确认。
- 用多智能体团队承接“意图理解、流程规划、安全审查、执行、结果解释”的分工。
- 用 Agent Service 思路承接多会话、多用户和服务化运行。

## 不能替代的部分

- 不能直接让任意网站自动可控；目标网站仍然要注入 SDK 或安装浏览器扩展。
- 不能替代网站动作清单；动作白名单仍然是安全边界。
- 不能绕过原网站登录态和权限。
- 不能替代当前社区后台；社区后台是业务产品层，AgentScope 更适合做后端编排引擎。

## 推荐架构

```text
8080 控制台
  -> AgentControlService
  -> AgentOrchestrator
  -> AgentScope 编排适配层
  -> 外部工具调用事件
  -> /api/site-commands 命令队列
  -> 8003 页面 SDK
  -> FillAgentWorkbenchAdapter
  -> 原网站页面和接口
```

## 动作映射策略

每个 `ActionManifest` 映射为一个外部工具：

- 工具名：`site_action__{action_id}`
- 输入：动作清单中的 `inputs`
- 权限：动作清单中的 `permission`
- 风险：动作清单中的 `risk_level`
- 确认：`requires_confirm=true` 时强制用户确认
- 执行：不在 AgentScope 进程内直接操作浏览器，而是投递到 `/api/site-commands`

这样可以保证智能体只能调用动作清单里的工具，不能生成任意页面操作。

## 当前试用状态

已新增 `scripts/probe_agentscope_fit.py`，用于把当前网站动作清单转换为 AgentScope 外部工具形态，并检查本地是否已安装 AgentScope。

当前环境已安装 `agentscope==2.0.1`。

已新增 AgentScope 适配层：

- `backend/agent_platform/agentscope_adapter.py`：把动作清单转换成 AgentScope external tool，并通过 AgentScope `PermissionEngine` 做工具权限判断。
- `AgentScopeModelGateway`：通过 `AGENT_MODEL_PROVIDER=agentscope` 启用，先使用 AgentScope 工具边界和权限检查，再回退到当前规则匹配选择动作。
- `scripts/probe_agentscope_fit.py`：输出 AgentScope 工具 schema、external tool 映射和权限决策。

验证结果：

- `fill-agent-workbench` 的 14 个动作都能注册为 AgentScope function tool schema。
- `hr-task-portal` 的 4 个动作也能注册为 AgentScope function tool schema。
- 8000 Boss Agent 计划接口会返回参与专员的 AgentScope 工具边界状态，并通过平台消息总线记录专员间交接。
- 低风险动作返回 `allow`。
- 高风险动作返回 `ask`，并保留平台原有确认 token 机制。
- “打开资料整理”可规划为 `open_guide_workspace`。
- “开始填表”可规划为 `start_fill_task`，并触发确认。

启用方式：

```powershell
$env:AGENT_MODEL_PROVIDER = "agentscope"
& 'C:\Users\lichuang\miniconda3\envs\agent\python.exe' backend\app.py --port 8080
```

当前接入还没有把 AgentScope `Agent` 接到真实模型供应商，因为项目尚未配置模型密钥或公司模型网关。现阶段已经完成的是运行时工具边界和权限引擎验证。

## 下一步

1. 配置公司模型网关或本地模型。
2. 用 AgentScope `Agent` 替换当前规则匹配 fallback，让它真正负责多步规划。
3. 让 AgentScope 只返回动作计划和工具调用，不直接执行网页。
4. 把 external tool 事件接到现有 `/api/site-commands`。
5. 把当前 8000 前端顺序编排迁移到后端持久化任务编排，支持长任务恢复和失败重试。

## 参考资料

- AgentScope 官方仓库：https://github.com/modelscope/agentscope
- AgentScope 文档：https://docs.agentscope.io/
- AgentScope PyPI：https://pypi.org/project/agentscope/
