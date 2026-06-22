# 发布清单

## 分支与提交

- 建议分支：`codex/internal-site-agent-platform`
- 建议提交：`Implement internal site agent platform`
- 建议拉取请求：`[codex] Implement internal site agent platform`

## 待发布文件

| 路径 | 用途 |
| --- | --- |
| `.github/workflows/ci.yml` | GitHub Actions 持续集成 |
| `.gitignore` | 忽略运行时、缓存和构建产物 |
| `README.md` | 项目入口说明 |
| `backend/app.py` | HTTP 服务入口和 API 路由 |
| `backend/agent_platform/*.py` | 注册表、编排、策略、模型网关、确认令牌、网站专员控制、审计服务 |
| `data/manifests/expense-system.json` | 样板报销系统动作清单 |
| `docs/architecture.md` | 架构和 API 说明 |
| `docs/completion-audit.md` | 完成度审计 |
| `docs/github-handoff.md` | GitHub 交付材料 |
| `docs/modification-record.md` | 修改记录 |
| `docs/release-manifest.md` | 本发布清单 |
| `scripts/scaffold_site_agent.py` | 新网站接入脚手架 |
| `scripts/validate_manifest.py` | 动作清单校验 |
| `skills/embed-site-agent/*` | Codex skill 和动作清单参考 |
| `static/index.html` | 智能体社区和样板站页面 |
| `static/app.js` | 社区交互和样板站逻辑 |
| `static/styles.css` | 页面样式 |
| `static/sdk/agent-sdk.js` | 前端嵌入 SDK |
| `tests/test_platform.py` | 后端服务单元测试 |
| `tests/test_http_api.py` | HTTP 高风险确认闭环和专员控制测试 |

## 发布前验证

```powershell
& 'C:\Users\lichuang\miniconda3\envs\agent\python.exe' -m unittest discover -s tests
& 'C:\Users\lichuang\miniconda3\envs\agent\python.exe' scripts\validate_manifest.py data\manifests\expense-system.json
& 'C:\Users\lichuang\miniconda3\envs\agent\python.exe' 'C:\Users\lichuang\.codex\skills\.system\skill-creator\scripts\quick_validate.py' skills\embed-site-agent
node --check static\sdk\agent-sdk.js
node --check static\app.js
```

## GitHub 发布条件

必须满足以下任一条件后才能完成发布：

- 本地配置 `origin`，并允许写入 `.git` 元数据。
- 安装并登录 `gh`，然后执行 `docs/github-handoff.md` 中的命令。
- 提供 GitHub 仓库全名 `owner/repo`，允许使用 GitHub 连接器创建分支、提交文件和草稿拉取请求。
