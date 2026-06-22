---
name: embed-site-agent
description: 为公司内部网站生成和审查移动端网页智能体接入资产。当需要把网站接入内部智能体平台、创建动作清单、添加悬浮移动端智能体 SDK、生成新网站接入骨架、校验风险等级和确认规则，或准备测试与修改记录时使用。
---

# 嵌入网站智能体

## 工作流程

1. 确认目标内部网站、负责人、基础地址和首个要支持的用户流程。
2. 创建或更新网站动作清单。修改风险等级或执行器结构前，先阅读 `references/action-manifest.md`。
3. 从零开始接入新网站时，使用 `scripts/scaffold_site_agent.py` 生成接入骨架。
4. 对提交、删除、审批、付款、敏感数据导出等动作，必须设置 `risk_level: high` 和 `requires_confirm: true`。
5. 将 SDK 片段加入目标页面，并用当前登录用户的网站标识、用户标识和权限调用 `SiteAgentSDK.registerAgent(...)`。
6. 交付前必须使用平台校验器校验动作清单。
7. 新增或更新 Markdown 修改记录，写清楚改了什么、为什么改、如何验证、剩余风险。

## 新网站接入骨架

在仓库根目录运行：

```bash
python scripts/scaffold_site_agent.py --site-id hr-portal --name "人事系统助手" --base-url "https://hr.company.com" --owner "人事系统组" --output-dir generated
```

脚本会生成：

- `manifest.json`：动作清单草稿。
- `embed-snippet.html`：SDK 注册片段。
- `test-notes.md`：移动端流程检查清单。

## 动作清单校验

运行：

```bash
python scripts/validate_manifest.py data/manifests/expense-system.json
```

修复所有校验错误后，才可以认为接入完成。

## 实现规则

- 动作必须显式声明。不要让智能体执行动作清单之外的任意选择器。
- 复用原网站登录会话。不要收集或保存密码。
- 不要把密码、隐藏字段、令牌、密钥或凭据字段发送到页面上下文。
- 稳定业务动作优先使用 `function` 执行器；只有简单、稳定的按钮和字段才使用 `selector` 执行器。
- 缺少权限时必须硬拒绝。
- 确认文案必须足够具体，让用户理解即将执行的准确操作。

## 交付检查

- 移动端悬浮智能体可以打开并发送消息。
- 低风险动作无需确认即可执行。
- 高风险动作执行前必须显示确认对话框。
- 用户取消确认后，不得执行动作。
- 审计日志包含计划创建、确认、执行、取消和失败事件。
- Markdown 修改记录已经更新。
