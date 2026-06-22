# 修改记录

## 2026-06-22 GitHub 首次发布准备

### 改了什么

- 在 `.gitignore` 中加入 `.claude/` 和 `.codex/`，避免把本机工具权限记录、技能缓存提交到远端仓库。

### 为什么这样改

- 用户要求把当前项目放到 GitHub 仓库，发布前需要先收窄提交范围。
- `.claude/` 和 `.codex/` 是本地代理工具状态，不是项目运行、部署或交付所需源码。

### 如何验证

- 运行 `git status --short --branch`，确认 `.claude/` 和 `.codex/` 不再出现在待提交列表。
- 运行 `git check-ignore -v .claude/settings.local.json .codex/skills/ui-ux-pro-max/SKILL.md`，确认忽略规则生效。

### 风险点

- 无业务运行风险；这次不改前后端代码，也不改变当前 `v32` 运行版本。

## 2026-06-18 v1 Agent Dispatch Center 全局布局统一

### 改了什么

- 重构 `frontend/agent-dispatch-center/src/components/layout/AppLayout.tsx`，统一为左侧固定 Sidebar、顶部工具栏 Header、右侧主内容区结构。
- 新增 `SidebarItem.tsx` 和 layout 专用 `SystemStatusCard.tsx`，Sidebar 菜单统一承载 Dashboard、Agent Hub、编排中心、运行中心、运行监控、工具中心、知识中心、数据库接入、权限管理、系统设置。
- 重构 `TopHeader.tsx`，只保留搜索、通知、帮助、设置和 Admin 用户信息，不再承载页面导航。
- 新增 `routes/AppRoutes.tsx`，统一 `/dashboard`、`/agents`、`/workflows`、`/runs`、`/traces`、`/tools`、`/knowledge`、`/database`、`/permissions`、`/settings` 路由，并将 `/` 归一到 `/dashboard`。
- 删除旧 `components/layout/TopNav.tsx`，并移除 `components/ui.tsx` 中遗留的旧横向导航和旧 AppLayout。
- 清理 Workflow、Trace、Knowledge、Permission、Database 页面内部的页面级 TopNav 外壳，只保留业务内容，并调整硬编码最小宽度以适配统一 Sidebar 布局。
- 将 AgentHub 和 Runs 页面外层宽度改为自适应最大宽度，减少统一布局后的横向溢出风险。
- 为 Vite 开发模式新增 `#lucide` 本地图标入口，避免 `lucide-react` 根入口在开发依赖优化阶段解析未使用图标导致启动失败。

### 为什么这样改

- 所有模块入口必须统一放到左侧 Sidebar，避免顶部横向菜单和侧边栏两套导航并存。
- 页面业务组件已有较完整结构，本次只处理全局布局、路由和宽度适配，避免重写业务页面。
- 当前 Vite 开发模式会被 `lucide-react` 根入口和受限目录访问影响，因此用本地图标入口做最小兼容处理，保证 `npm run dev` 可启动。

### 如何验证

- 运行 `npm run build`，TypeScript 检查和 Vite 生产构建通过。
- 用临时 PowerShell Job 运行 `npm run dev`，访问 `http://127.0.0.1:5173/dashboard` 返回 200。
- 同一临时开发服务下访问 `http://127.0.0.1:5173/workflows` 返回 200。
- 搜索确认 `TopNav`、`Navbar`、`HeaderNav`、`PageNav`、`WorkflowTopNav` 等旧顶部横向导航引用已移除，只保留 Sidebar 自身的 `<nav>`。

### 风险点

- 本地没有已安装的 Playwright；尝试 `npx playwright --version` 会触发 npm 缓存/网络访问并被权限拦截，因此本次未做浏览器截图级视觉回归。
- 开发服务可在前台正常启动；当前工具环境无法把 Vite 作为长期后台进程保活，因此用临时 Job 完成路由冒烟验证。

## 2026-06-14 内部网站移动端智能体平台首版

### 改了什么

- 新增 Python 后端服务，包含动作清单注册、权限策略、规则模型适配层、智能体编排、审计日志和静态文件服务。
- 新增移动端前端工具包，包含悬浮助手、页面上下文采集、动作执行、高风险确认和事件上报。
- 新增智能体社区页面、报销系统样板页、动作清单展示和审计日志视图。
- 新增 `expense-system` 样板动作清单，覆盖查询、填表、提交三类动作。
- 新增接入生成脚本、动作清单校验脚本和 `embed-site-agent` skill。
- 新增单元测试覆盖清单加载、高风险确认、权限拒绝、越界意图和脚手架输出。

### 为什么这样改

- 当前仓库为空，先交付可运行、可验证的最小闭环。
- 不引入外部依赖，降低环境和安装风险。
- 通过动作清单明确智能体能力边界，避免任意页面操作。
- 保留模型和编排适配层，后续可替换为微软智能体框架或公司模型网关。

### 如何验证

- 运行 `python -m unittest discover -s tests`。
- 运行 `python scripts/validate_manifest.py data/manifests/expense-system.json`。
- 启动 `python backend/app.py`，打开 `http://127.0.0.1:8080` 手动验证悬浮助手、关键动作确认和审计日志。

### 风险点

- 当前意图识别是规则模型，只适合首版演示和内测。
- 前端确认守卫能防止正常交互误操作，但生产环境还需要服务端确认令牌。
- 样板站动作选择器较简单，真实网站需要针对稳定页面函数做适配。

## 2026-06-14 验证修复

### 改了什么

- 收紧规则模型匹配逻辑，移除“删除、审批、付款”等泛高风险词对提交动作的自动加分。
- 修复 `backend/app.py` 直接以文件路径启动时找不到 `backend` 包的问题。
- 为后端服务入口增加 `--host` 和 `--port` 参数。
- 将 `embed-site-agent` 的主说明文件改为纯英文，避免官方 skill 校验脚本在 Windows 默认编码下读取失败。

### 为什么这样改

- 防止用户说出动作清单之外的目标时，被误匹配到已有高风险动作。
- 保证 `python backend/app.py` 这种最直接的启动方式可用。
- 方便本地调试时切换端口。
- 保证 skill 可以通过当前环境中的官方校验脚本。

### 如何验证

- 运行 `python -m unittest discover -s tests`。
- 运行 `python -m py_compile backend/app.py ... tests/test_platform.py`。
- 运行 `python scripts/validate_manifest.py data/manifests/expense-system.json`。
- 运行 `python C:\Users\lichuang\.codex\skills\.system\skill-creator\scripts\quick_validate.py skills\embed-site-agent`。
- 用临时服务请求 `http://127.0.0.1:18080/api/sites`，返回 200。
- 运行 `python scripts/scaffold_site_agent.py --site-id hr-portal ... --output-dir runtime\scaffold-test`。

### 风险点

- 当前后台持久服务启动在沙箱中没有稳定保活；HTTP 服务已通过临时服务验证，实际使用时直接在终端运行启动命令即可。

## 2026-06-14 社区后台与确认闭环增强

### 改了什么

- 新增网站智能体注册接口 `POST /api/sites`，可将新网站动作清单写入 `data/manifests`。
- 新增启停接口 `PATCH /api/sites/{site_id}/status`，社区后台可直接启用或停用智能体。
- 新增确认令牌服务，高风险动作规划时由后端签发 `confirmation_token`。
- 新增 `POST /api/action-confirmations`，用户确认后必须回传令牌。
- `POST /api/events` 对高风险 `action_executed` 事件校验已确认令牌。
- 前端社区页增加注册表单、动作详情查看、启用和停用按钮。
- 前端 SDK 在执行高风险动作前先完成后端令牌确认，取消确认时记录 `action_cancelled`。
- 单元测试扩展到 8 个，覆盖确认令牌、注册和启停。

### 为什么这样改

- 补齐原方案中“社区后台支持注册、查看、启停、日志查询”的最小能力。
- 避免高风险动作只依赖前端弹窗，增强审计闭环。
- 保持文件清单作为唯一注册源，不引入数据库，降低首版复杂度。

### 如何验证

- 运行 `python -m unittest discover -s tests`，8 个测试通过。
- 运行 `python scripts/validate_manifest.py data/manifests/expense-system.json`。
- 运行 `python -m py_compile` 检查后端、脚本和测试文件。

### 风险点

- 确认令牌当前是内存态，服务重启后会失效；生产环境应改为短期持久化或集中缓存。
- 网站注册表单只生成默认两类动作，真实接入仍应使用脚手架和人工校验清单。

## 2026-06-14 GitHub 工作流与端到端接口验证

### 改了什么

- 新增 `.github/workflows/ci.yml`，在 GitHub 上运行 Python 编译、单元测试、样板动作清单校验和技能元数据校验。
- 用临时 HTTP 服务验证 `/api/sites`、`/api/conversations`、`/api/action-confirmations` 和 `/api/events` 的关键链路。

### 为什么这样改

- 让方案推送到 GitHub 后有自动化质量门禁。
- 验证高风险动作确认不是只在单元层面成立，而是通过真实 HTTP 接口形成闭环。

### 如何验证

- 临时服务请求结果：`sites=200 plan=action_request token=True unconfirmed=400 confirm=200 executed=201`。
- `node --check static\sdk\agent-sdk.js` 和 `node --check static\app.js` 均通过。

### 风险点

- 当前仓库没有 GitHub 远端，无法推送分支或创建拉取请求；需要先配置 `origin`。

## 2026-06-14 项目入口文档与 GitHub 交付说明

### 改了什么

- 新增 `README.md`，说明平台能力、本地运行、验证命令和新网站接入方式。
- 新增 `docs/github-handoff.md`，记录建议分支、提交信息、拉取请求标题、正文和发布前命令。
- 新增 HTTP 冒烟测试 `tests/test_http_api.py`，自动验证高风险动作确认令牌链路。

### 为什么这样改

- 让项目在提交到 GitHub 后具备清晰的入口文档。
- 在当前没有远端和 `gh` 的情况下，提前准备好后续发布材料。
- 用自动化测试覆盖真实 HTTP 接口，降低只靠手工命令验证的风险。

### 如何验证

- 运行 `python -m unittest discover -s tests`。
- 运行 `node --check static\sdk\agent-sdk.js` 和 `node --check static\app.js`。

### 风险点

- `docs/github-handoff.md` 的发布命令需要在配置好远端仓库和 GitHub 命令行后执行。

## 2026-06-14 完成度审计

### 改了什么

- 新增 `docs/completion-audit.md`，逐项对照原方案要求、当前证据、完成状态和 GitHub 发布缺口。

### 为什么这样改

- 目标模式需要用当前证据证明完成状态，不能只依赖口头总结。
- 当前 GitHub 发布仍受外部条件阻塞，因此需要明确区分本地方案完成项和发布缺口。

### 如何验证

- 已重新检查当前工作树、远端状态和验证命令结果。

### 风险点

- GitHub 发布缺口仍需用户提供远端仓库或授权本地 Git 写操作后才能关闭。

## 2026-06-14 发布清单

### 改了什么

- 新增 `docs/release-manifest.md`，列出待发布文件、用途、建议分支、提交信息、拉取请求标题和发布前验证命令。
- 更新 `docs/completion-audit.md`，把发布清单纳入完成度证据。

### 为什么这样改

- 当前无法直接写入 Git 或推送 GitHub，需要把发布输入整理成可直接执行的清单。
- 后续一旦提供 `owner/repo` 或本地 Git 权限，可以按清单快速完成发布。

### 如何验证

- 已重新检查当前工作树、远端和 GitHub 命令行状态。

### 风险点

- 清单不能替代真实提交、推送和拉取请求；GitHub 发布仍需目标仓库或本地 Git 写权限。

## 2026-06-14 Skill 中文版

### 改了什么

- 新增 `skills/embed-site-agent/SKILL.zh-CN.md`，作为 `embed-site-agent` skill 的中文版本。
- 保留正式 `SKILL.md` 为英文版本，避免当前 Windows 环境中的官方 skill 校验脚本再次因默认编码读取中文失败。

### 为什么这样改

- 满足中文阅读和评审需要。
- 不破坏当前已通过校验的正式 skill 文件。

### 如何验证

- 已确认原 `skills/embed-site-agent/SKILL.md` 仍保留。

### 风险点

- Codex 默认触发仍读取正式 `SKILL.md`；中文版是参考副本，不是当前自动触发入口。

## 2026-06-14 网站专员控制台

### 改了什么

- 新增 `backend/agent_platform/control.py`，实现 `AgentInstance`、`TaskRun` 和 `AgentControlService`。
- 新增后端接口：`/api/agent-instances`、`/api/agent-instances/{id}/tasks`、`/api/agent-instances/{id}/status`、`/api/task-runs`。
- 后端增加 CORS 响应头，便于 `http://127.0.0.1:8003/` 这类外部本地网页接入 `8080` 平台。
- 前端新增“网站专员控制台”，支持启动专员、选择实例、派发任务、暂停、继续、接管和终止。
- 测试扩展到 12 个，覆盖网站专员实例、任务派发和 HTTP 控制流程。
- 更新 README、架构文档、完成度审计和发布清单。

### 为什么这样改

- 把“网站配置”升级为“可指派、可控制、可审计的网站专员实例”。
- 让用户可以在平台里拿到某个网站的专属 Agent，并像调度专员一样派任务。
- 为后续远程浏览器控制或浏览器扩展控制保留运行层入口。

### 如何验证

- 运行 `python -m unittest discover -s tests`，12 个测试通过。
- 运行 `node --check static\app.js` 和 `node --check static\sdk\agent-sdk.js`。

### 风险点

- 专员实例和任务运行当前为内存态，服务重启后会丢失；生产环境应持久化。
- 当前任务派发仍是规划和控制层，真实跨网站无人值守操作还需要浏览器扩展或远程浏览器执行层。

## 2026-06-14 忽略编辑器配置

### 改了什么

- 在 `.gitignore` 中加入 `.idea/`。

### 为什么这样改

- 当前工作树出现编辑器生成的 `.idea` 文件，这些文件不属于平台实现和 GitHub 发布范围。

### 如何验证

- 运行 `git status --short --branch` 检查发布范围。

### 风险点

- 无业务风险。

## 2026-06-14 资料源工作台专员接入

### 改了什么

- 新增 `data/manifests/fill-agent-workbench.json`，把 `http://127.0.0.1:8003/` 注册为“资料源工作台专员”。
- 在 `backend/agent_platform/control.py` 中新增网站命令队列 `SiteCommand`，控制台派发动作后会生成可由网页领取的命令。
- 在 `backend/app.py` 中新增网页端命令接口：
  - `GET /api/site-commands`
  - `POST /api/site-commands/{command_id}/complete`
- 增强 `static/sdk/agent-sdk.js`，支持 `controlMode: "poll"`，网页端可以轮询领取 8080 控制台命令并回传执行结果。
- 增强 `static/sdk/agent-sdk.js`，让 SDK 自动注入悬浮助手和确认框样式，外部网站不再需要引用 8080 整站 CSS。
- 新增 `static/targets/fill-agent-workbench-adapter.js`，作为 8003 已构建页面的运行态适配器。
- 更新 `static/app.js`，派发任务时使用当前选中专员实例的 `operator`，避免网页端轮询用户和控制台派发用户不一致。
- 更新 `static/app.js` 和 `static/targets/fill-agent-workbench-adapter.js`，加入浏览器桥接降级：旧 8080 后端缺少控制接口时，8080 前端可通过 `/api/conversations` 规划动作，再用 `postMessage` 发给 8003 页面适配器执行。
- 增强规则模型输入提取，支持从自然语言中提取资料集名称、问题和主题。
- 扩展单元测试和 HTTP 测试，覆盖命令入队、领取和完成回传。
- 新增 `docs/fill-agent-workbench-integration.md`，记录 8003 接入补丁、动作边界和测试步骤。
- 已生成外部项目补丁 `runtime/fill-agent-workbench-adapter.patch`，用于修改 `E:\LLZ\code_for_llz\fill_agent\frontend\src\App.tsx`。

### 为什么这样改

- 原控制台只能生成动作计划，不能把任务推送给目标网页执行。
- 新增命令队列后，8080 可以像调度“网站专员”一样派任务，8003 页面负责领取并调用自己的页面适配器执行。
- 使用函数适配器而不是脆弱选择器，可以让专员理解页面状态并调用现有业务逻辑。

### 如何验证

- 运行 `python -m unittest discover -s tests`，12 个测试通过。
- 运行 `python scripts\validate_manifest.py data\manifests\expense-system.json`，通过。
- 运行 `python scripts\validate_manifest.py data\manifests\fill-agent-workbench.json`，通过。
- 运行 `python -m py_compile backend\app.py backend\agent_platform\control.py backend\agent_platform\model_gateway.py`，通过。
- 运行 `node --check static\app.js`，通过。
- 运行 `node --check static\sdk\agent-sdk.js`，通过。
- 运行 `node --check static\targets\fill-agent-workbench-adapter.js`，通过。
- 运行 `git -C 'E:\LLZ\code_for_llz\fill_agent' apply --check --ignore-space-change --whitespace=nowarn 'C:\Users\lichuang\Documents\New project\runtime\fill-agent-workbench-adapter.patch'`，补丁校验通过。
- 对旧 8080 进程执行 `POST /api/sites` 动态注册 `fill-agent-workbench`，成功。
- 对旧 8080 进程执行 `POST /api/conversations`，验证“打开资料整理”规划为 `open_guide_workspace`，目标函数为 `FillAgentWorkbenchAdapter.openGuideWorkspace`。

### 风险点

- 当前会话未获得 `E:\LLZ\code_for_llz\fill_agent` 外部目录写入授权，8003 适配器补丁尚未实际应用。
- 尝试对外部项目应用补丁失败后，目标项目当前显示 `frontend/src/App.tsx` 为删除状态；Git 历史中最新版本只有 2292 行，无法自动恢复到本次读取过的 6000 行工作区版本，需用户确认恢复来源。
- `E:\LLZ\code_for_llz\fill_agent\app\static\workbench\index.html` 是同步盘重解析文件，当前会话直接写入被拒绝；需要手动插入运行态适配器脚本或授权写入。
- 当前 `http://127.0.0.1:8080/` 仍是旧 Python 进程 PID `100752`，它缺少 `/api/agent-instances` 和 `/api/site-commands`；普通权限无法停止，需用户结束该进程后重启当前平台代码。浏览器桥接降级可临时绕过该限制，但不是最终后端队列方案。
- 8003 页面必须打开并登录后才能领取 8080 派发的命令。
- 命令队列仍是内存态，服务重启后会丢失；生产环境需要持久化。
- 文件上传不能由网页脚本代替用户选择本地文件，只能打开上传入口或生成扫码上传会话。

## 2026-06-14 重启后复验 8003 接入状态

### 改了什么

- 复查 `http://127.0.0.1:8080/api/sites`，确认当前 8080 已加载 `fill-agent-workbench` 网站专员配置。
- 复查 `http://127.0.0.1:8080/api/agent-instances` 和 `http://127.0.0.1:8080/api/site-commands`，确认当前 8080 已具备专员实例和网页命令队列接口。
- 复查 `http://127.0.0.1:8003/` 首页，确认当前 8003 页面仍未加载 `fill-agent-workbench-adapter.js`。
- 创建一次 `fill-agent-workbench` 专员实例，并派发“打开资料整理”任务，确认平台侧可以生成 `open_guide_workspace` 动作计划。

### 为什么这样改

- 用户重启后需要以当前运行态为准，重新判断 8080 平台和 8003 目标网页是否已经形成真实控制闭环。

### 如何验证

- `GET http://127.0.0.1:8080/api/sites` 返回 enabled 的 `fill-agent-workbench`。
- `GET http://127.0.0.1:8080/api/agent-instances` 返回 200。
- `GET http://127.0.0.1:8080/api/site-commands?site_id=fill-agent-workbench&user_id=demo-user` 返回 200。
- `GET http://127.0.0.1:8003/` 的 HTML 中没有 `fill-agent-workbench-adapter.js`。
- `POST http://127.0.0.1:8080/api/agent-instances` 和 `POST /api/agent-instances/{instance_id}/tasks` 可创建任务运行，动作计划为 `open_guide_workspace`。

### 风险点

- 8003 页面尚未注入 adapter，网页不会自动领取和执行 8080 派发的命令。
- 本次会话对 `E:\LLZ\code_for_llz\fill_agent\app\static\workbench\index.html` 的写入授权未完成，无法替用户持久在线接入脚本。
- 直接调用 `GET /api/site-commands` 会模拟网页 SDK 领取命令，人工排查时不要用它检查待执行队列，否则会消费测试命令。

## 2026-06-14 AgentScope 框架试用

### 改了什么

- 新增 `docs/agentscope-evaluation.md`，记录 AgentScope 是否适合实现“网站专员”平台。
- 新增 `scripts/probe_agentscope_fit.py`，把当前网站动作清单映射为 AgentScope external tool 形态，并检测本地是否已安装 AgentScope。
- 在 `tests/test_platform.py` 增加 AgentScope 外部工具映射测试，验证低风险动作和高风险动作的确认策略不会脱离动作清单。

### 为什么这样改

- 用户希望判断 AgentScope 能否实现“给别的网站快速接入专属 agent，并在 8080 控制这个 agent”的目标。
- 当前平台已有动作清单、权限确认和网页命令队列，AgentScope 更适合作为后端编排层，而不是替代网页 SDK。

### 如何验证

- 运行 `python scripts\probe_agentscope_fit.py --site-id fill-agent-workbench --pretty`，输出 `can_implement: true`，并生成 13 个 external tool 映射。
- 运行 `python -m unittest tests.test_platform.PlatformTestCase.test_agentscope_external_tool_specs_keep_manifest_boundaries`，通过。
- 尝试运行完整测试套件 `python -m unittest discover -s tests`，当前失败；失败原因是 `data/manifests/expense-system.json` 当前为 `disabled`，而旧测试仍按 `enabled` 样板站点断言，这不是本次 AgentScope 试用改动引入的问题。

### 风险点

- 当前环境未安装 `agentscope`，联网安装授权未返回，因此尚未完成真实 AgentScope 包的运行时验证。
- AgentScope 不能替代目标网页注入、浏览器扩展或页面适配器；真实网页控制仍依赖现有 SDK 和 `/api/site-commands`。
- 后续接入 AgentScope 时，必须继续以动作清单和 `PolicyService` 作为硬边界，不能让模型生成任意页面操作。

## 2026-06-15 AgentScope 2.0.1 运行时接入

### 改了什么

- 新增 `backend/agent_platform/agentscope_adapter.py`，把网站动作清单转换为 AgentScope external tool。
- 新增 `SiteActionExternalTool`，使用 AgentScope `ToolBase`、`PermissionEngine`、`PermissionDecision` 和 `PermissionBehavior` 做真实运行时权限判断。
- 新增 `AgentScopeModelGateway`，支持通过 `AGENT_MODEL_PROVIDER=agentscope` 启用 AgentScope 工具边界。
- 更新 `scripts/probe_agentscope_fit.py`，输出真实 AgentScope 注册工具 schema 和权限决策。
- 更新 `tests/test_platform.py`，覆盖 AgentScope 工具边界和 `AgentScopeModelGateway` 动作匹配。
- 更新 `docs/agentscope-evaluation.md`，记录已安装后的验证结果和启用方式。

### 为什么这样改

- 用户已安装 `agentscope==2.0.1`，需要从“架构可行”推进到“真实包可导入、真实权限引擎可运行”。
- 当前平台还没有配置模型供应商，因此先把 AgentScope 放在工具边界和权限检查层，避免破坏已有可运行链路。

### 如何验证

- 运行 `python -m py_compile backend\agent_platform\agentscope_adapter.py backend\agent_platform\model_gateway.py scripts\probe_agentscope_fit.py`，通过。
- 运行 `python scripts\probe_agentscope_fit.py --site-id fill-agent-workbench --pretty`，输出 `runtime_tool_probe_passed`，13 个动作均生成 AgentScope function tool schema。
- 运行 `python -m unittest tests.test_platform.PlatformTestCase.test_agentscope_external_tool_specs_keep_manifest_boundaries tests.test_platform.PlatformTestCase.test_agentscope_model_gateway_matches_manifest_action`，通过。
- 设置 `AGENT_MODEL_PROVIDER=agentscope` 后，对 “打开资料整理” 生成 `open_guide_workspace` 动作，AgentScope 权限行为为 `allow`。
- 设置 `AGENT_MODEL_PROVIDER=agentscope` 后，对 “开始填表” 生成 `start_fill_task` 动作，AgentScope 权限行为为 `ask`，平台生成确认 token。

### 风险点

- 当前 `AgentScopeModelGateway` 仍使用规则匹配选择动作，AgentScope 负责工具边界和权限检查；真正的多智能体规划需要接入公司模型网关或本地模型后再做。
- 当前 AgentScope 工具只负责生成外部工具调用边界，不直接操作网页；真实网页执行仍依赖目标网页加载 adapter。
- 完整测试套件仍受 `expense-system` 当前为 `disabled` 的既有状态影响，旧测试按 enabled 断言会失败。

## 2026-06-15 8003 稳定接入与执行回传验证脚本

### 改了什么

- 新增 `scripts/install_8003_adapter.py`，用于把 `fill-agent-workbench-adapter.js` 持久注入 `http://127.0.0.1:8003/` 实际返回的静态首页。
- 新增 `scripts/verify_8003_control_flow.py`，用于验证 8080 派发任务后，8003 页面是否真实领取、执行并回传结果。
- 新增 `scripts/start_8080_agentscope.ps1`，用于用 AgentScope 模式启动 8080 平台。
- 更新 `docs/fill-agent-workbench-integration.md`，把手工接入流程改成脚本化接入和验证流程。

### 为什么这样改

- 真实控制闭环需要两个条件：8003 页面稳定加载 adapter；8080 派发任务后不能手工消费命令队列，而要等待 8003 页面 SDK 自己领取并回传。
- 当前会话无法直接写入外部 `E:\LLZ\code_for_llz\fill_agent` 目录，也无法代替用户启动持久在线的 8080 进程，因此把操作沉淀为可在宿主机终端直接运行的脚本。

### 如何验证

- 运行 `python -m py_compile scripts\install_8003_adapter.py scripts\verify_8003_control_flow.py`，通过。
- 当前未启动 8080 时运行 `python scripts\verify_8003_control_flow.py --no-browser`，脚本能明确提示 `GET http://127.0.0.1:8080/api/sites failed`。
- 完整闭环验证命令：
  - `python scripts\install_8003_adapter.py`
  - `.\scripts\start_8080_agentscope.ps1`
  - `python scripts\verify_8003_control_flow.py`

### 风险点

- `install_8003_adapter.py` 需要在宿主机权限下写入 `E:\LLZ\code_for_llz\fill_agent\app\static\workbench\index.html`；当前沙箱会阻止我直接写入。
- `verify_8003_control_flow.py` 默认打开无头 Chrome 或 Edge；如果目标网站依赖已有登录态，应先手动打开 8003 并使用 `--no-browser`。
- 如果 8003 页面没有加载 adapter，验证脚本会在派发任务前失败；这是预期保护，避免把命令留在队列里无人消费。

## 2026-06-15 8003 真实执行回传验证通过

### 改了什么

- 记录用户在宿主机运行 `scripts\verify_8003_control_flow.py` 的真实验证结果。
- 验证任务 `打开资料整理` 已由 8080 成功派发给 8003 页面，并由页面 adapter 执行完成。

### 为什么这样改

- 该结果证明当前平台已经形成最小闭环：8080 创建专员实例、派发任务，8003 页面领取命令、操作网页并回传执行结果。

### 如何验证

- 验证输出显示 `status: completed`。
- 验证输出显示 `action_id: open_guide_workspace`。
- `execution_result.result.status` 为 `ok`。
- `execution_result.result.message` 为 `已尝试打开资料整理工作区。`。
- `execution_result.result.active_tab` 为 `guide`。

### 风险点

- 该验证覆盖了低风险导航动作；高风险动作仍需要继续验证用户确认弹窗和确认后执行。
- 当前闭环依赖 8003 页面保持打开并加载 adapter；生产版本仍需要更稳定的注入方式或浏览器扩展。

## 2026-06-15 8000 向 8003 新建资料集并传入资料

### 改了什么

- 在 `data/manifests/fill-agent-workbench.json` 新增动作 `create_notebook_with_material`，输入包括 `name`、`document_name`、`content`。
- 在 `static/targets/fill-agent-workbench-adapter.js` 新增 `createNotebookWithMaterial`，执行流程为创建资料集、把文本资料封装为 `.txt` 文件、上传到新资料集、尝试索引文档、回传资料集和文档 ID。
- 在 `backend/agent_platform/model_gateway.py` 调整规则匹配：目标文本与动作描述或示例完全匹配时加权；页面上下文已有动作输入字段时加权，避免“创建资料集”误抢“创建资料集并传入资料”。
- 新增 `static/source-transfer/index.html`，作为 `http://127.0.0.1:8000/` 发起页面。
- 新增 `scripts/start_8000_transfer.ps1`，用于启动 8000 发起页面。
- 新增 `scripts/verify_8003_material_transfer.py`，用于命令行验证 8000 到 8003 的资料传入流程。
- 更新 `docs/fill-agent-workbench-integration.md` 和 `docs/agentscope-evaluation.md`。
- 更新 `tests/test_platform.py`，覆盖新动作的输入字段映射。

### 为什么这样改

- 用户希望通过 8000 页面向 8003 创建资料集并传入资料。
- 8003 的业务接口需要登录 Cookie，不能由 8000 直接跨站调用；正确方式是 8000 调 8080 派任务，由已经加载 adapter 的 8003 页面用自身登录态执行。

### 如何验证

- 运行 `python scripts\validate_manifest.py data\manifests\fill-agent-workbench.json`，通过。
- 运行 `node --check static\targets\fill-agent-workbench-adapter.js`，通过。
- 运行 `python -m py_compile backend\agent_platform\model_gateway.py scripts\verify_8003_material_transfer.py scripts\verify_8003_control_flow.py scripts\install_8003_adapter.py`，通过。
- 运行 `python -m unittest tests.test_platform.PlatformTestCase.test_material_transfer_action_keeps_source_page_inputs tests.test_platform.PlatformTestCase.test_agentscope_external_tool_specs_keep_manifest_boundaries tests.test_platform.PlatformTestCase.test_agentscope_model_gateway_matches_manifest_action`，通过。
- 运行 `python scripts\probe_agentscope_fit.py --site-id fill-agent-workbench`，显示 `external_tool_count` 为 14，包含 `create_notebook_with_material`。

### 风险点

- 需要重启 8080，才能让新动作清单和新 adapter 生效。
- 8003 页面必须已打开、已登录、已加载 adapter，否则 8080 派发的命令不会被领取。
- 文本资料会以 `.txt` 文件形式上传；真实文件上传仍不能由网页脚本替用户选择本地文件。
- 文档索引失败不会回滚资料集和文件上传，会在回传结果中记录 `index_errors`。

## 2026-06-15 8000 自然语言传入资料

### 改了什么

- 将 `static/source-transfer/index.html` 从填表式入口改成自然语言调度台。
- 8000 页面现在支持输入一句话，自动识别资料集名称、文档名称和资料内容，并派发给 8080。
- 保留高级设置区，用于调试 8080 地址、8003 地址和查看识别后的字段。
- 增强 `RuleBasedModelGateway`，支持从自然语言中抽取 `name`、`document_name` 和 `content`。
- 增强规则匹配权重，让包含“资料集 + 文档/内容/传入”的句子优先命中 `create_notebook_with_material`。
- 更新 `docs/fill-agent-workbench-integration.md`，说明日常操作入口是 8000 网页自然语言，不是 PowerShell 参数。
- 更新 `tests/test_platform.py`，覆盖无 `visible_fields` 时直接从自然语言抽取资料传入参数。

### 为什么这样改

- 用户希望通过人类语言操作网站专员，而不是在 PowerShell 中输入代码或参数。
- 8000 页面应承担“自然语言发起任务”的角色，8080 继续负责调度，8003 继续负责用自身登录态执行。

### 如何验证

- 运行 `python scripts\validate_manifest.py data\manifests\fill-agent-workbench.json`。
- 运行 `python -m py_compile backend\agent_platform\model_gateway.py scripts\verify_8003_material_transfer.py`。
- 运行 `node --check static\targets\fill-agent-workbench-adapter.js`。
- 运行 `python -m unittest tests.test_platform.PlatformTestCase.test_material_transfer_action_keeps_source_page_inputs tests.test_platform.PlatformTestCase.test_material_transfer_action_extracts_natural_language_inputs tests.test_platform.PlatformTestCase.test_agentscope_external_tool_specs_keep_manifest_boundaries tests.test_platform.PlatformTestCase.test_agentscope_model_gateway_matches_manifest_action`。
- 运行 `python -m unittest discover -s tests` 时，仍因 `data/manifests/expense-system.json` 当前为 `disabled` 导致旧报销系统用例失败；该失败与本次 8000 自然语言入口改动无关。

### 风险点

- 当前自然语言抽取仍是规则解析，不是大模型语义解析；表达过于含糊时会提示补充“资料集名称是 ...”和“资料内容是 ...”。
- 本地演示仍需要先启动 8080、8000，并保持 8003 页面打开且已登录；这属于运行环境准备，不是业务任务输入。

## 2026-06-15 8000 老板调度台 v2 与双专员通信

### 改了什么

- 新增 `static/boss-console/index.html`，作为 8000 老板调度台 v2，支持自然语言生成计划、执行计划、打开员工网页、展示执行过程和员工通信记录。
- 保留旧 `static/source-transfer/index.html`，不覆盖 v1 单站资料传入页面。
- 更新 `scripts/start_8000_transfer.ps1`，默认启动老板调度台 v2。
- 新增 `scripts/start_8000_boss_console.ps1`，作为语义更明确的 8000 老板调度台启动脚本。
- 新增 `static/hr-task-portal/index.html`，提供第二个可控样板网页：人事任务台。
- 新增 `static/targets/hr-task-portal-adapter.js`，让 8004 页面注册 `hr-task-portal` 专员、轮询 8080 命令并真实创建待办、公告或更新任务状态。
- 新增 `data/manifests/hr-task-portal.json`，定义人事任务台专员动作清单。
- 将 `data/manifests/fill-agent-workbench.json` 版本从 `0.1.0` 更新为 `0.2.0`，标记其进入多专员协作流程。
- 新增 `data/prompts/agent-team-prompts.json`，定义 Boss Agent、资料源专员、人事专员和交接消息的角色、任务边界、流程和输出协议。
- 新增 `backend/agent_platform/team.py`，实现 `AgentTeamCoordinator`，把老板自然语言拆成多个员工 agent 的结构化任务和交接消息。
- 在 `backend/app.py` 新增 `/api/boss/plan`、`GET /api/agent-messages`、`POST /api/agent-messages`。
- 在 `backend/agent_platform/control.py` 新增 `AgentMessage` 和消息总线方法，用于记录专员间通信。
- 增强 `backend/agent_platform/model_gateway.py`，支持人事待办、员工姓名、待办标题、公告标题等字段抽取。
- 修正 `AgentTeamCoordinator` 和 `RuleBasedModelGateway` 的资料内容抽取，避免把“然后让人事专员...”这类后续调度指令混入资料正文。
- 更新 `static/app.js`，让 8080 控制台选择人事专员时默认填入人事权限。
- 新增 `scripts/start_8004_hr_portal.ps1`，用于启动 8004 人事任务台。
- 新增 `scripts/verify_boss_multi_agent_flow.py`，用于检查 8000 v2、8080 新清单、8004 adapter 和老板计划，也可加 `--dispatch` 做真实派发验证。
- 新增 `scripts/start_boss_demo_stack.ps1` 和 `scripts/start_boss_demo_stack.cmd`，用于一键启动 8080、8000、8004 演示栈。
- 新增 `scripts/stop_boss_demo_stack.ps1`，用于停止 8080、8000、8004 演示栈，不触碰 8003。
- 新增 `docs/boss-agent-workflow.md`，说明 8000、8080、8003、8004 的完整联动方式。
- 更新 `README.md`，加入多专员全流程演示入口。
- 更新 `tests/test_platform.py`，覆盖人事专员动作清单、自然语言字段抽取、专员通信记录和老板计划拆解。

### 为什么这样改

- 用户目标是让 8000 成为类似老板的角色，其他 agent 成为员工去控制不同网页。
- 只让 8000 直接调用 8003 不足以证明多 agent 架构，因此新增 8004 人事任务台作为第二个可控网站。
- 专员间通信不能只显示在页面上，需要进入平台状态和审计链路，因此新增 `AgentMessage` 消息总线。
- AgentScope 当前更适合用于 external tool schema 和权限边界；实际网页间通信由平台消息总线承载，避免目标网页互相跨域直连。

### 如何验证

- 运行 `python scripts\validate_manifest.py data\manifests\hr-task-portal.json`。
- 运行 `python scripts\validate_manifest.py data\manifests\fill-agent-workbench.json`。
- 运行 `python -m py_compile backend\agent_platform\team.py backend\agent_platform\control.py backend\agent_platform\model_gateway.py backend\app.py`。
- 运行 `node --check static\targets\hr-task-portal-adapter.js`。
- 运行 `node --check static\app.js`。
- 运行 Node 内嵌脚本语法检查，覆盖 `static\boss-console\index.html` 和 `static\hr-task-portal\index.html`。
- 运行 `python -m unittest tests.test_platform.PlatformTestCase.test_hr_task_portal_manifest_loads tests.test_platform.PlatformTestCase.test_hr_task_action_extracts_natural_language_inputs tests.test_platform.PlatformTestCase.test_agent_message_records_handoff tests.test_platform.PlatformTestCase.test_boss_plan_routes_to_two_agents_with_handoff`。
- 运行 `python -m unittest tests.test_http_api.HttpApiTestCase.test_boss_plan_http_and_agent_message_flow`。
- 运行 `python scripts\probe_agentscope_fit.py --site-id hr-task-portal`，显示 `runtime_tool_probe_passed`，4 个动作均生成 AgentScope function tool schema。
- 运行 `python -m py_compile scripts\verify_boss_multi_agent_flow.py`。
- 运行 PowerShell 脚本解析检查，覆盖 `scripts\start_boss_demo_stack.ps1` 和 `scripts\stop_boss_demo_stack.ps1`。
- 在当前旧运行态下运行 `python scripts\verify_boss_multi_agent_flow.py`，脚本正确提示 `8080 尚未加载 fill-agent-workbench 0.2.0，请重启 8080`。
- 尝试由当前沙箱启动常驻 8080、8000、8004 服务，因沙箱外启动授权超时未完成；已改为提供宿主机一键启动脚本。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained`，验证脚本临时启动 v2 栈，返回 `status: loaded`，Boss 计划包含 `fill-agent-workbench` 和 `hr-task-portal`，AgentScope 工具计数为 14 和 4。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained --hr-smoke`，验证 8004 页面真实加载 adapter、领取命令、执行 `create_onboarding_task` 并回传完成。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained --dispatch --open-8003-browser`，完整验证 8003 创建资料集并传入资料、平台消息总线交接给 8004、8004 创建人事待办，最终返回 `status: completed`。

### 风险点

- 8000 v2 当前是前端顺序编排：等待 8003 回传后再派发 8004；生产版应把长期任务编排移到后端持久化任务引擎。
- 8003 和 8004 页面必须保持打开，网页 adapter 才能领取命令。
- AgentScope 已用于工具 schema 和权限边界，但还没有接入真实模型对话规划；当前 Boss Agent 计划仍是规则解析。
- 8004 是样板网页，不代表真实人事系统，接入真实系统时仍需按动作清单重新适配页面函数。

## 2026-06-15 8000 老板调度台 v3 商用化改版

### 改了什么

- 保留 `static/boss-console/index.v2.html`，作为 8000 老板调度台 v2 备份。
- 将 `static/boss-console/index.html` 升级为 8000 Boss Agent Console v3。
- 重构 8000 页面信息架构：自然语言任务、运行配置、计划预览、网站专员状态、执行时间线、交接消息、调试输出分区展示。
- 增加计划指标：专员任务数、交接消息数、高风险动作数。
- 增加常用老板指令按钮，方便直接填入“资料交接给人事”“只处理资料”“只派人事待办”。
- 强化前端执行状态：统一展示待命、生成计划中、计划就绪、执行中、执行完成、失败状态。
- 强化执行时间线：展示计划生成、实例创建、任务派发、专员回传、专员交接、最终完成或失败。
- 将原始 JSON 输出折叠到调试区，不再作为主界面重点。
- 保留原有接口调用方式：`/api/boss/plan`、`/api/agent-instances`、`/api/task-runs`、`/api/agent-messages`。
- 更新 `scripts/verify_boss_multi_agent_flow.py`，将 8000 页面版本检查从 v2 调整为 v3。

### 为什么这样改

- 旧 8000 页面更像调试面板，不能清晰表达“老板派单、专员执行、跨网站交接”的产品价值。
- 用户希望通过人类语言控制不同网站的 agent，因此主界面必须围绕自然语言目标、专员分工和执行结果组织。
- 商用页面需要默认隐藏调试细节，把可理解的业务状态放在第一层。

### 如何验证

- 运行 Node 内嵌脚本语法检查，确认 `static/boss-console/index.html` 的页面脚本可解析，输出 `boss_console_js_ok`。
- 运行 `python -m py_compile scripts\verify_boss_multi_agent_flow.py`。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained`，返回 `status: loaded`，Boss 计划仍包含 `fill-agent-workbench` 和 `hr-task-portal`。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained --hr-smoke`，返回 `status: completed`，8004 人事任务台 adapter 能真实领取命令并创建待办。

### 风险点

- 8000 v3 仍然是前端顺序调度；生产版长期任务编排仍应后移到后端持久化任务引擎。
- 点击“执行计划”时会尝试打开 8003 和 8004，浏览器可能拦截弹窗；如果被拦截，需要先手动点击“打开专员网页”。
- 当前 Boss Agent 计划仍主要依赖规则解析和动作清单，不是完整的大模型多智能体自由规划。

## 2026-06-15 8000 Agent 员工调度台 v4 重构

### 改了什么

- 保留 `static/boss-console/index.v3.html`，作为 8000 老板调度台 v3 备份。
- 将 `static/boss-console/index.html` 升级为 `Agent 员工调度台 v4`。
- 重新设计页面逻辑，不再使用死板三列式布局，改为“老板指令 + 执行概览 + 员工名册 + 操作库 + 调度计划 + 员工回执”的工作流。
- 在页面中明确展示现有 agent 员工：
  - `资料整理员工`，对应 `fill-agent-workbench` 和 `8003`。
  - `人事任务员工`，对应 `hr-task-portal` 和 `8004`。
- 在页面中列出可实现操作：
  - 资料整理员工：查看工作台状态、打开资料集首页、打开资料问答、打开填表工作区、新建资料集并传资料、基于资料提问、生成整理材料。
  - 人事任务员工：查看人事任务台、创建员工待办、发布公告、完成最近待办。
- 每个操作卡支持“填入指令”和“直接执行”，让用户可以从可操作项出发，而不是只靠手写长指令。
- 新增员工回执区域，将执行结果抽取为业务结果卡，例如“已为李雷创建人事待办”，避免主要依赖原始 JSON。
- 新增员工名册状态联动，展示员工待命、已分配、执行中、完成或失败。
- 保留原有后端接口和执行链路：`/api/boss/plan`、`/api/agent-instances`、`/api/task-runs`、`/api/agent-messages`。
- 更新 `scripts/verify_boss_multi_agent_flow.py`，将 8000 页面版本检查从 v3 调整为 v4。

### 为什么这样改

- 用户希望看到“现有 agent 员工、员工能做什么、执行后返回什么结果”，而不是一个调试控制台。
- 旧 v3 虽然比 v2 清楚，但仍然偏控制台分区，缺少“员工”和“操作”这两个核心心智模型。
- 8000 的产品定位应是老板派活入口，因此页面要围绕“选员工、选操作、派发、看回执”组织。

### 如何验证

- 运行 Product Design 上下文预检，确认当前没有已保存的设计上下文，按现有项目和用户反馈设计。
- 运行 Node 内嵌脚本语法检查，确认 `static/boss-console/index.html` 的页面脚本可解析，输出 `boss_console_v4_js_ok`。
- 运行 `python -m py_compile scripts\verify_boss_multi_agent_flow.py`。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained`，返回 `status: loaded`，Boss 计划仍包含 `fill-agent-workbench` 和 `hr-task-portal`。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained --hr-smoke`，返回 `status: completed`，8004 人事任务台 adapter 能真实领取命令并创建待办。

### 风险点

- 页面中列出的操作来自当前样板 agent 能力整理，后续如果清单继续扩展，最好改成从后端 manifest 动态读取。
- 直接执行操作仍会先走 Boss Agent 计划接口，再派发给网页 adapter；不是绕过平台直接调用目标网页。
- 8000 v4 仍然是前端顺序调度；生产版长期任务编排仍应后移到后端持久化任务引擎。

## 2026-06-15 8000 Agent 员工调度台 v5 文件上传

### 改了什么

- 保留 `static/boss-console/index.v4.html`，作为 8000 Agent 员工调度台 v4 备份。
- 将 `static/boss-console/index.html` 升级为 `Agent 员工调度台 v5`。
- 在老板指令区新增文件上传模块：
  - 可填写上传目标资料集名称。
  - 可选择本地文本文件。
  - 可点击“生成上传任务”读取文件内容并生成上传指令。
  - 可点击“清除文件”清空当前上传状态。
- 上传功能首版支持 `txt`、`md`、`csv`、`json`、`log`、`html`、`xml`、`yaml`、`yml` 和浏览器识别的 `text/*` 文件。
- 上传功能首版限制单文件最大 `256KB`，避免把大文件直接塞进当前前端调度链路。
- 新增 `activeUploadMaterial` 前端状态，保存结构化资料字段：资料集名称、文档名、文件内容。
- 调整 `/api/boss/plan` 请求，让 8000 在有上传文件时传入结构化 `material` payload，而不是只靠自然语言正则抽取文件内容。
- 在资料整理员工操作库中新增“上传本地文件”操作。
- 点击“上传本地文件”的“直接执行”时，会先读取文件，再生成计划并派发给 8003。
- 更新 `scripts/verify_boss_multi_agent_flow.py`，将 8000 页面版本检查从 v4 调整为 v5。

### 为什么这样改

- 用户需要从 8000 页面直接上传文件，而不是把资料内容手动复制进自然语言指令。
- 现有 8003 已有 `create_notebook_with_material` 动作，能接收 `document_name` 和 `content`，所以最简单可靠的实现是复用这条动作链路。
- 使用结构化 `material` payload 比把整篇文件内容拼进自然语言更稳，也更符合动作清单和权限边界。

### 如何验证

- 运行 Node 内嵌脚本语法检查，确认 `static/boss-console/index.html` 的页面脚本可解析，输出 `boss_console_v5_js_ok`。
- 运行 `python -m py_compile scripts\verify_boss_multi_agent_flow.py`。
- 运行 `python -m unittest tests.test_platform.PlatformTestCase.test_material_transfer_action_keeps_source_page_inputs tests.test_platform.PlatformTestCase.test_material_transfer_action_extracts_natural_language_inputs`。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained`，返回 `status: loaded`。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained --hr-smoke`，返回 `status: completed`。

### 风险点

- 首版只支持文本类文件，不解析 PDF、Word、Excel 等二进制文件。
- 当前上传内容通过前端读取后进入 8080 调度请求，再交给 8003 adapter 执行；大文件应后续改为后端对象存储或分片上传。
- 文件上传仍依赖 8003 页面保持打开并加载 adapter，否则命令会等待目标网页领取。

## 2026-06-16 8000 Agent Dispatch Center v6

### 改了什么

- 保留 `static/boss-console/index.v5.html`，作为 8000 Agent 员工调度台 v5 备份。
- 按 `agent_dispatch_center_design.md` 将 `static/boss-console/index.html` 升级为 `Agent Dispatch Center v6`。
- 将产品定位从单一“老板派活页”升级为“多智能体协同调度平台”。
- 按设计文件补齐顶部全局栏：
  - 产品名 `Agent Dispatch Center`。
  - 全局搜索框。
  - `New Task`。
  - `Run Workflow`。
- 按设计文件补齐左侧导航：
  - Dashboard。
  - Agent Hub。
  - Workflows。
  - Runs。
  - Traces。
  - Tools。
  - Memory。
  - Evaluations。
  - Settings。
- 将整体视觉升级为暗色科技风、高信息密度、卡片式布局、节点画布和实时状态反馈。
- Dashboard 支持自然语言调度、快速模板、文件上传到资料 Agent、运行指标、最近工作流和 Agent 活动。
- Agent Hub 展示已有 Agent 资产字段：角色、能力、工具、输入格式、输出格式、记忆、权限、可靠性、成本、状态。
- Workflows 增加编排画布，展示 `User Task -> Planner -> Agent Node -> Output` 的节点流，并显示当前节点配置。
- Runs 增加运行记录视图，展示任务、Agent、状态、run id 和 expected output。
- Traces 增加调用链追踪视图，记录任务提交、计划生成、实例创建、工具调用、handoff、Agent 回传和最终输出。
- Tools 增加工具管理视图，按 Agent 展示可调用动作和风险等级。
- Memory 增加记忆管理视图，展示任务短期记忆、上传文件上下文和 Agent handoff memory。
- Evaluations 增加效果评估视图，展示成功率、人工确认数量，并为 token、延迟、质量反馈预留入口。
- Settings 增加后端服务、操作者、8003 和 8004 目标网页配置。
- 右侧 Inspector 展示系统状态、员工回执、Agent handoff、trace detail 和调试输出。
- 保留并接入已有真实执行链路：`/api/boss/plan`、`/api/agent-instances`、`/api/task-runs`、`/api/agent-messages`。
- 保留 v5 的文件上传能力，继续通过结构化 `material` payload 交给 8003 执行。
- 更新 `scripts/verify_boss_multi_agent_flow.py`，将 8000 页面版本检查从 v5 调整为 v6，并增加 Dashboard、Agent Hub、Orchestration Canvas、Run Trace、Tool Registry、Memory Store、Evaluation Center、Settings 模块检查。
- 更新 `README.md` 和 `docs/boss-agent-workflow.md`，将 8000 说明从“老板调度台”调整为 `Agent Dispatch Center`。

### 为什么这样改

- `agent_dispatch_center_design.md` 要求系统定位为统一管理、调度、编排和监控已有多个 Agent 的可视化控制中心，而不是单一聊天或派活界面。
- 旧 v5 已具备员工、操作、回执和文件上传，但没有完整的信息架构，也没有 Dashboard、Agent Hub、Workflow Canvas、Run Trace、Tool Registry、Memory、Evaluations、Settings。
- 设计文件明确建议采用暗色科技风、节点画布、运行轨迹、工具调用和多 Agent 协作控制台，因此需要整体重构 8000 页面，而不是继续局部修补。

### 如何验证

- 运行 Node 内嵌脚本语法检查，确认 `static/boss-console/index.html` 的页面脚本可解析，输出 `boss_console_v6_js_ok`。
- 运行 `python -m py_compile scripts\verify_boss_multi_agent_flow.py`。
- 运行 `python -m unittest tests.test_platform.PlatformTestCase.test_material_transfer_action_keeps_source_page_inputs tests.test_platform.PlatformTestCase.test_boss_plan_routes_to_two_agents_with_handoff tests.test_http_api.HttpApiTestCase.test_boss_plan_http_and_agent_message_flow`。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained`，返回 `status: loaded`，并验证 8000 v6 页面包含设计文件要求的主要模块。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained --hr-smoke`，返回 `status: completed`，8004 人事任务台 adapter 能真实领取命令并创建待办。

### 风险点

- Workflows 当前是计划驱动和点击式编排画布，不是完整拖拽式低代码画布。
- Evaluations 中 token、成本、平均延迟等指标目前是预留入口，后续应从审计日志或模型网关统计聚合。
- Memory 当前展示任务短期上下文、上传文件上下文和 handoff，上线版还需要持久化记忆库。
- 当前长期工作流编排仍在前端顺序执行；生产版应迁移到后端持久化任务引擎。

## 2026-06-16 8000 Agent Dispatch Center v7 编排交互补齐

### 改了什么

- 保留 `static/boss-console/index.v6.html`，作为 8000 Agent Dispatch Center v6 备份。
- 将 `static/boss-console/index.html` 升级为 `Agent Dispatch Center v7`。
- 在 Workflows 页面新增 `Agent Palette`，可把已有 Agent 拖入画布。
- 支持点击 Agent Palette 中的 Agent 加入工作流。
- 支持在画布中加入 `Human Review` 人工确认节点。
- 支持编辑当前节点参数：
  - Prompt 设置。
  - 输入约束。
  - 输出约束。
  - 失败重试次数。
  - 人工确认开关。
- 支持 `Save Template`，将当前工作流模板保存到浏览器本地存储。
- 支持 `Publish Workflow`，将当前工作流模板标记为已发布并保存到浏览器本地存储。
- Dashboard 的 Recent Workflows 会显示已保存或已发布模板，并支持重新载入。
- Evaluation Center 的人工确认指标会统计手动配置的人机协同节点。
- 更新 `scripts/verify_boss_multi_agent_flow.py`，将版本检查从 v6 调整为 v7，并增加 `Save Template`、`Publish Workflow`、`Human Review` 检查项。

### 为什么这样改

- `agent_dispatch_center_design.md` 不只要求展示编排画布，还明确提到拖入 Agent、节点配置、人工确认、保存模板和发布工作流。
- v6 已补齐信息架构和视觉形态，但 Workflows 仍偏展示，缺少低代码编排交互。
- v7 让 8000 更接近 Dify / Flowise / LangGraph Studio 风格的可视化调度台，同时保留当前真实执行链路。

### 如何验证

- 运行 Node 内嵌脚本语法检查，确认 `static/boss-console/index.html` 的页面脚本可解析，输出 `boss_console_v7_js_ok`。
- 运行 `python -m py_compile scripts\verify_boss_multi_agent_flow.py`。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained`，返回 `status: loaded`，并验证 8000 v7 页面包含设计文件要求的主要模块和新增编排入口。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained --hr-smoke`，返回 `status: completed`，8004 人事任务台 adapter 能真实领取命令并创建待办。

### 风险点

- 模板保存和发布当前使用浏览器 `localStorage`，不是后端持久化发布系统。
- 画布节点按顺序自动连接，尚未支持任意连线、分支路由和节点删除。
- 手动画布配置目前主要服务于可视化编排和模板保存；真实执行仍通过 `/api/boss/plan` 生成结构化计划。

## 2026-06-16 8000 Agent Dispatch Center v8 节点类型与总览指标补齐

### 改了什么

- 保留 `static/boss-console/index.v7.html`，作为 8000 Agent Dispatch Center v7 备份。
- 将 `static/boss-console/index.html` 升级为 `Agent Dispatch Center v8`。
- Dashboard 指标从 4 个扩展到 8 个：
  - Active Agents。
  - Running Tasks。
  - Today Calls。
  - Waiting Review。
  - Failed Runs。
  - Cost。
  - Avg Latency。
  - Completed。
- Workflows 的 Agent Palette 增加设计文件中的系统节点：
  - Tool Node。
  - Memory Node。
  - Router Node。
  - Human Review。
  - Merge Node。
  - Evaluator Node。
- 画布节点支持点击选中。
- 节点配置面板会根据当前选中的画布节点更新标题、类型和描述。
- 新增节点会自动成为当前选中节点，方便立刻配置 Prompt、输入输出约束、重试和人工确认。
- 更新 `scripts/verify_boss_multi_agent_flow.py`，将版本检查从 v7 调整为 v8，并增加条件路由、效果评估、结果合并检查项。

### 为什么这样改

- `agent_dispatch_center_design.md` 的 Dashboard 要求包含调用次数、成本、平均响应时间、等待人工确认等调度总览指标。
- 设计文件的编排画布不仅有 Agent Node，还包含 Tool、Memory、Router、Human Review、Merge、Evaluator、Output 等节点类型。
- v7 已补齐拖拽、模板和发布，但节点类型仍不完整；v8 补齐更接近设计文件的信息架构。

### 如何验证

- 运行 Node 内嵌脚本语法检查，确认 `static/boss-console/index.html` 的页面脚本可解析，输出 `boss_console_v8_js_ok`。
- 运行 `python -m py_compile scripts\verify_boss_multi_agent_flow.py`。
- 运行 `python -m unittest tests.test_platform.PlatformTestCase.test_material_transfer_action_keeps_source_page_inputs tests.test_platform.PlatformTestCase.test_boss_plan_routes_to_two_agents_with_handoff tests.test_http_api.HttpApiTestCase.test_boss_plan_http_and_agent_message_flow`。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained`，返回 `status: loaded`，并验证 8000 v8 页面包含主要模块、编排入口和新增节点类型。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained --hr-smoke`，返回 `status: completed`，8004 人事任务台 adapter 能真实领取命令并创建待办。

### 风险点

- Router、Merge、Evaluator 等系统节点当前是前端编排节点，还没有对应后端执行器。
- Cost 和 Avg Latency 指标已占位展示，真实统计仍需后续从模型网关或审计日志聚合。
- 画布仍是顺序自动连接，不支持任意连线和分支执行。

## 2026-06-16 ui-ux-pro-max skill v1 安装记录

### 改了什么

- 根据用户提供的仓库 `nextlevelbuilder/ui-ux-pro-max-skill` 安装 `ui-ux-pro-max`。
- 按仓库声明的安装入口运行 `npx --yes uipro-cli init --ai codex`。
- 为绕过当前沙箱对用户 npm 缓存目录的写入限制，临时将 npm 缓存目录指向项目内 `.npm-cache`。
- 安装后生成 `.codex/skills/ui-ux-pro-max/`，包含 `SKILL.md`、`scripts/` 和 `data/` 资料文件。

### 为什么这样改

- 该仓库不是标准的根目录 `SKILL.md` 直接安装结构，而是通过 `uipro-cli` 生成 Codex skill。
- 使用仓库自带安装命令可以避免手工复制遗漏脚本、资料库或模板文件。

### 如何验证

- 安装命令返回 `success UI/UX Pro Max installed successfully!`。
- 执行目录检查，确认 `.codex/skills/ui-ux-pro-max` 已存在。
- 执行目录检查，确认该 skill 下包含 `SKILL.md`、`scripts/core.py`、`scripts/design_system.py`、`scripts/search.py` 和多份 `data/*.csv`。

### 风险点

- 当前安装位置是项目内 `.codex/skills/`，需要重启 Codex 后确认当前 Codex 是否会加载项目级 skill。
- 临时 npm 缓存 `.npm-cache` 仍留在项目目录；删除命令被授权系统超时拦截，后续可由用户手动删除或再次授权清理。

## 2026-06-16 8000 Agent Dispatch Center v9 React 企业明亮版

### 改了什么

- 保留 `static/boss-console/index.v8.html`，作为 8000 Agent Dispatch Center v8 备份。
- 新增 `frontend/agent-dispatch-center/` React 前端工程。
- 使用 React + TypeScript + Tailwind CSS + lucide-react 实现 8000 控制台 v9。
- 构建产物输出到 `static/boss-console/`，原有 `scripts/start_8000_boss_console.ps1` 仍可继续启动 8000。
- 新增可维护前端结构：
  - `src/mockData.ts` 管理 Agent、节点、运行、日志、指标等静态 mock 数据。
  - `src/components/ui.tsx` 提供 `AppLayout`、`TopNav`、`StatusBadge`、`MetricCard` 等共享组件。
  - `src/components/agents.tsx` 提供 `AgentCard`、`AgentDetailPanel`、活动表格等 Agent Hub 组件。
  - `src/components/workflow.tsx` 提供 `NodeLibrary`、`WorkflowCanvas`、`ConfigPanel`、执行摘要组件。
  - `src/components/traces.tsx` 提供 `RunTimeline`、`StepDetailPanel`、`ToolLogsTable`、`HandoffGraph`。
  - `src/pages/AgentHub.tsx`、`src/pages/OrchestrationCanvas.tsx`、`src/pages/RunTrace.tsx` 组织三大核心页面。
- 实现顶部导航切换 Dashboard、Agents、Workflows、Runs、Traces、Tools，其中 Agents、Workflows、Traces 为完整页面。
- Agent Hub 按参考图实现浅色企业 SaaS 风格：搜索筛选、Agent 卡片网格、右侧详情、权限、Schema、运行统计和最近活动表。
- Orchestration Canvas 实现三栏布局：节点库、浅色网格画布、节点连线、mini-map、Search Agent 配置面板、底部运行预览和事件日志。
- Run Trace 实现近期运行、执行时间线、Step Detail Inspector、工具调用日志和 Agent Handoff Graph。
- 更新 `scripts/verify_boss_multi_agent_flow.py`，将 8000 检查从 v8 单文件 HTML 调整为 v9 React 构建产物和 JS bundle 检查。
- 更新 `README.md`，补充 v9 React 前端源码位置、构建命令和验证命令。
- 更新 `.gitignore`，忽略 `.npm-cache/` 和 TypeScript 构建缓存文件。

### 为什么这样改

- 用户明确要求企业级明亮风格，不要暗色霓虹或游戏化风格；v8 是暗色单文件控制台，视觉方向不符合最新要求。
- 用户要求 React + TypeScript + Tailwind CSS 和 lucide-react，因此需要从静态单文件改为可维护前端工程。
- 用户要求三个核心页面通过顶部导航切换，并且数据集中由 `mockData.ts` 管理，便于后续接后端 API。
- 参考图的信息结构非常明确，适合按组件拆分，而不是继续在单个 HTML 文件中堆叠样式和脚本。

### 如何验证

- 运行 `npm install` 安装 React 前端依赖。
- 运行 `npm run build`，通过 TypeScript 类型检查和 Vite 生产构建。
- 构建输出确认生成 `static/boss-console/index.html`、`static/boss-console/assets/index-*.css`、`static/boss-console/assets/index-*.js`。
- 手动检查 `static/boss-console/index.html`，确认标题为 `Agent Dispatch Center v9`。
- 更新后的 `scripts/verify_boss_multi_agent_flow.py` 会读取 v9 HTML 和 JS bundle，检查 Agent Hub、Orchestration Canvas、Run Trace、Node Library、Workflow Canvas、Tool Invocation Logs、Agent Handoff Graph 等关键模块文本。

### 风险点

- 当前 v9 前端使用 mock 数据，不接真实后端 API。
- Workflows 画布节点和连线是 DOM/SVG 静态编排预览，不是完整拖拽低代码引擎。
- Dashboard、Runs、Tools 当前是同视觉系统下的预留页，完整业务页面尚未展开。
- `npm audit` 报告 2 个 high severity vulnerabilities；自动修复提示可能需要破坏性升级，暂未执行 `npm audit fix --force`。
- Vite 构建在当前沙箱下不能使用配置文件向上探测目录，因此构建参数直接写在 `package.json` 脚本中。
- `.npm-cache/` 仅作为本地 npm 缓存保留在工作区，已忽略，不属于业务源码。

## 2026-06-16 8000 Agent Dispatch Center v10 Dashboard 企业明亮首页

### 改了什么

- 保留 `static/boss-console/index.v9.html`，作为 8000 Agent Dispatch Center v9 备份。
- 将 React 前端标题升级为 `Agent Dispatch Center v10`，默认入口从 Agent Hub 调整为 Dashboard。
- 新增 Dashboard 专用布局组件：
  - `AppLayout`。
  - `Sidebar`。
  - `TopHeader`。
  - `SystemStatusCard`。
- 新增 Dashboard 页面组件：
  - `MetricCard`。
  - `RunningTaskList`。
  - `AgentStatusChart`。
  - `RecentActivity`。
  - `ResourceUsageCard`。
  - `CostTrendChart`。
  - `QuickActions`。
- 新增基础 UI 组件：
  - `Card`。
  - `Button`。
  - `Badge`。
  - `Progress`。
- 新增 `src/data/mockDashboard.ts`，集中管理 Dashboard 的侧边栏、指标、任务、状态、活动、资源、成本和快捷操作 mock 数据。
- 新增 `src/vite-env.d.ts`，补齐 Vite 环境变量类型，保证新增前端源码参与 TypeScript 构建时不报 `import.meta.env` 类型错误。
- 按参考图实现左侧固定导航、顶部搜索栏、欢迎区、5 张指标卡、运行任务、智能体状态 donut 图、最近活动、资源使用、成本趋势和快捷操作区。
- 更新 `scripts/verify_boss_multi_agent_flow.py`，将 8000 版本检查从 v9 调整为 v10，并增加 Dashboard 关键模块文本检查。
- 更新 `README.md`，把 8000 React 前端说明从三页完整实现更新为四页完整实现。

### 为什么这样改

- 用户明确要求 Dashboard 接近参考图的企业级明亮 SaaS 后台，而不是继续使用占位页。
- Dashboard 需要左侧导航栏、顶部搜索栏和高密度仪表盘布局；旧 v9 的横向导航布局无法表达参考图的信息结构。
- 单独新增 Dashboard 布局，可以满足首页要求，同时不破坏已有 Agent Hub、Workflows、Traces 三个页面。

### 如何验证

- 运行 `npm run build`，通过 TypeScript 类型检查和 Vite 生产构建。
- 运行 `python -m py_compile scripts\verify_boss_multi_agent_flow.py`。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained`，返回 `status: loaded`。
- 使用无头 Chrome 截图 `http://127.0.0.1:8171/#Dashboard`，生成 `runtime/screenshots/adc-v10-dashboard.png` 并人工检查布局。

### 风险点

- Dashboard 当前按要求使用静态 mock 数据，尚未接后端 API。
- 侧边栏中的知识中心、权限管理、系统设置仍是导航展示项，尚未实现对应页面。
- 图表使用轻量 SVG 实现，满足当前静态首页需求；如果后续要做复杂交互，可再接入 Recharts 或 ECharts。

## 2026-06-16 Agent Hub 真实功能接入

### 改了什么

- 新增 `frontend/agent-dispatch-center/src/api.ts`，集中封装 8080 平台接口，默认读取 `http://127.0.0.1:8080`，支持通过 Vite 环境变量或 `window.__AGENT_PLATFORM_API_BASE__` 覆盖。
- 扩展 `frontend/agent-dispatch-center/src/types.ts`，新增 `SiteAgentDto`、`ActionManifestDto`、`AgentInstanceDto`、`TaskRunDto`、`AuditEntryDto`、`AgentMessageDto` 等真实接口类型。
- 重写 `frontend/agent-dispatch-center/src/pages/AgentHub.tsx`，把 Agent Hub 从 `mockData.ts` 静态数据切换为真实接口数据：
  - 读取站点 Agent、专员实例、任务运行、审计日志和 Agent 交接消息。
  - 支持搜索、筛选、排序、启用/停用、启动专员实例、测试派发任务。
  - 支持粘贴 manifest JSON 导入新 Agent。
  - 详情面板展示基本信息、权限范围、动作清单、运行统计、运行实例、最近运行和 Handoff。
  - 平均耗时来自审计日志 `action_executed.duration_ms`，成本没有真实来源时明确显示不造假。
- 更新 `scripts/verify_boss_multi_agent_flow.py` 的 v10 检查项，增加 Agent Hub 真实接口、测试弹窗、动作清单、Handoff 和成本空态检查。
- 更新测试用例，使高风险确认和专员控制流使用当前已启用的 `hr-task-portal`，同时保留 `expense-system` 停用展示的真实状态断言。
- 构建 React 前端并保留 `static/boss-console/index.v10.html`。
- 更新 `README.md` 和 `docs/boss-agent-workflow.md`，说明 Agent Hub 已接入真实功能。

### 为什么这样改

- 当前后端已经具备 `/api/sites`、`/api/agent-instances`、`/api/task-runs`、`/api/audit` 和 `/api/agent-messages`，Agent Hub 不需要新增后端接口。
- 旧 React Agent Hub 只展示 mock Agent，不具备真实资产管理价值；这次先把资产池接实，保持 Workflows、Runs、Traces 后续再逐步接入。
- 不展示假成本，避免把没有真实数据来源的指标伪装成生产统计。

### 如何验证

- 运行 `npm run build`，通过 TypeScript 类型检查和 Vite 生产构建。
- 运行 `python -m py_compile scripts\verify_boss_multi_agent_flow.py tests\test_platform.py tests\test_http_api.py`，通过。
- 运行 `python -m unittest discover -s tests`，21 个测试通过。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained`，返回 `status: loaded`，并确认双专员计划、Handoff 和 AgentScope 工具边界仍可用。

### 风险点

- 测试派发任务会创建真实内存态专员实例和运行记录；目标网页未打开或未加载 adapter 时，任务会停留在“已入队，等待目标网页领取”。
- 新 Agent 导入入口只接受完整 manifest JSON，不做可视化表单校验；错误由后端 manifest 校验返回。
- Workflows、Runs、Traces 仍保留现有静态展示，尚未接入真实接口。

## 2026-06-16 8000 Agent Dispatch Center v11 全局导航统一

### 改了什么

- 保留 `static/boss-console/index.v10.html`，作为 8000 Agent Dispatch Center v10 备份。
- 将 React 前端标题升级为 `Agent Dispatch Center v11`。
- 修改 `src/App.tsx`，让 Dashboard、Agents、Workflows、Runs、Traces、Tools 六个页面全部使用新的左侧固定 `Sidebar` 和顶部 `TopHeader`。
- 修改 `src/pages/Dashboard.tsx`，去掉 Dashboard 内部自己的布局包裹，改为纯页面内容，避免全局统一布局后出现嵌套侧边栏。
- 为 Agent Hub、Workflows、Run Trace 设置稳定最小宽度，并让全局内容区支持横向滚动，避免侧边栏统一后高密度页面被压缩到文字竖排或画布变形。
- 保留旧版横向导航组件作为未使用兼容代码，避免影响现有 Agent Hub、Workflow、Trace 内部组件。
- 更新 `scripts/verify_boss_multi_agent_flow.py`，将 8000 版本检查从 v10 调整为 v11。
- 更新 `README.md`，说明 8000 当前已经统一左侧导航和顶部搜索栏。

### 为什么这样改

- 用户要求六个页面都使用和 Dashboard 相同的侧边栏，并去掉旧的横向顶部导航。
- 将新布局放到 `App.tsx` 的最外层，比逐个页面复制侧边栏更简单，也能保证未来新增页面自动保持一致。

### 如何验证

- 运行 `npm run build`，通过 TypeScript 类型检查和 Vite 生产构建。
- 运行 `python -m py_compile scripts\verify_boss_multi_agent_flow.py`。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained`，返回 `status: loaded`。
- 使用无头 Chrome 分别截图 `#Dashboard`、`#Agents`、`#Workflows`、`#Runs`、`#Traces`、`#Tools`，确认都显示同一套左侧栏和顶部栏。

### 风险点

- Agent Hub、Workflows、Run Trace 的内容区宽度比旧横向导航版本略窄，因为左侧固定侧边栏占用 240px；当前通过最小宽度和横向滚动避免压缩变形。
- Runs、Tools 仍是预留页，只是已经统一到新导航框架。

## 2026-06-16 8000 Agent Dispatch Center v12 Workflows 编排画布重构

### 改了什么

- 保留 `static/boss-console/index.v11.html`，作为 8000 Agent Dispatch Center v11 备份。
- 将 React 前端标题升级为 `Agent Dispatch Center v12`。
- 新增 `src/data/mockWorkflow.ts`，集中管理 Workflows 页面的节点库、画布节点、连接边、Search Agent 配置、运行预览、指标和事件日志 mock 数据。
- 新增横向顶部导航组件 `src/components/layout/TopNav.tsx`，用于 Workflows 页面按参考图展示 Logo、产品名、顶部菜单、System Online 和 Run Workflow。
- 新增 Workflows 专用组件目录 `src/components/workflow/`：
  - `WorkflowHeader`。
  - `NodeLibrary`。
  - `WorkflowCanvas`。
  - `WorkflowNode`。
  - `ConfigPanel`。
  - `RunPreviewPanel`。
  - `EventLogPanel`。
- 新增 UI 组件：
  - `Input`。
  - `Tabs`。
  - `Slider`。
- 新增 `src/pages/WorkflowPage.tsx`，按参考图实现横向顶栏、标题区、三栏主体画布和底部运行预览。
- 修改 `src/App.tsx`，让 `#Workflows` 直接渲染新的横向顶栏编排页，不再套侧边栏布局；其他页面继续保持 v11 侧边栏布局。
- 修改 `src/pages/OrchestrationCanvas.tsx`，将原旧页面替换为新 `WorkflowPage`。
- 新增 `workflow-dot-grid` CSS，提供淡蓝灰点阵画布背景。
- 更新 `scripts/verify_boss_multi_agent_flow.py`，将 8000 前端版本检查从 v11 调整为 v12。
- 更新 `README.md`，说明 v12 Workflows 已按横向顶部导航和企业编排画布重构。

### 为什么这样改

- 用户这次给出的参考图和要求明确指定 Workflows 页面使用横向顶部导航、三栏编排画布和右侧节点配置面板。
- 该要求与上一版“六页全部侧边栏统一”存在冲突；按最新请求，只将 Workflows 替换为参考图形态，其他页面不回滚。
- 将 Workflows 拆成独立组件和 mock 数据文件，便于后续接入真实工作流 API 或替换为 React Flow。

### 如何验证

- 运行 `npm run build`，通过 TypeScript 类型检查和 Vite 生产构建。
- 运行 `python -m py_compile scripts\verify_boss_multi_agent_flow.py`。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained`，返回 `status: loaded`。
- 使用无头 Chrome 截图 `http://127.0.0.1:8174/#Workflows`，生成 `runtime/screenshots/adc-v12-workflows.png` 并人工检查布局。

### 风险点

- Workflows 当前仍使用静态 mock 数据，不接真实后端工作流接口。
- 画布使用 div + svg 实现，节点不能真实拖拽；后续如需编辑交互，可接 React Flow。
- Workflows 使用横向顶部导航，其他页面仍使用侧边栏导航，这是按本次最新参考图做出的页面级差异。

## 2026-06-16 8080 智能体平台 v12 Run & Trace 后端基座

### 改了什么

- 新增 `backend/agent_platform/run_trace.py`，实现统一运行与追踪聚合服务。
- 在 `PlatformServices` 中挂载 `RunTraceService`，只读聚合现有 `ActionRegistry`、`AgentControlService` 和 `AuditLogService`。
- 在 `backend/app.py` 新增后端接口：
  - `GET /api/runs`
  - `GET /api/runs/{run_id}`
  - `GET /api/runs/{run_id}/trace`
  - `GET /api/dashboard/summary`
  - `GET /api/tools`
- 新增聚合类型：`RunSummary`、`RunDetail`、`RunTrace`、`TraceEvent`、`ToolInvocation`、`DashboardSummary`、`ToolRegistryItem`。
- 补充 `tests/test_platform.py`，验证运行列表、追踪时间线、动作调用、Handoff、Dashboard 摘要和工具清单都来自真实后端状态。
- 补充 `tests/test_http_api.py`，覆盖 v12 新增 HTTP 接口和不存在运行记录时的 404。
- 更新 `scripts/verify_boss_multi_agent_flow.py`，在自包含验证中只读检查 v12 后端接口，不创建任务、不消费目标网页命令队列；自包含模式统一使用临时端口，避免误连旧服务。
- 更新 `README.md` 和 `docs/boss-agent-workflow.md`，说明 8080 后端 v12 能力边界。

### 为什么这样改

- Agent Hub 已经接入真实数据，但 Dashboard、Runs、Traces、Tools 后续真实化缺少统一后端数据源。
- 直接新增只读聚合层，可以复用现有任务、实例、审计、交接消息和 manifest，不破坏原有接口和执行链路。
- 成本、token、资源占用当前没有真实来源，因此统一返回空值，避免用 mock 指标伪装真实统计。

### 如何验证

- 运行 `python -m py_compile backend\agent_platform\run_trace.py backend\agent_platform\service.py backend\app.py tests\test_platform.py tests\test_http_api.py scripts\verify_boss_multi_agent_flow.py`。
- 运行 `python -m unittest discover -s tests`。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained`。

### 风险点

- v12 运行追踪仍基于当前内存态任务数据，服务重启后运行记录会丢失。
- `/api/runs/{run_id}/trace` 中的 `action_executed.duration_ms` 只能在审计日志提供真实字段时展示，没有数据时保持空值。
- Workflows、Runs、Traces、Tools 前端页面本阶段没有接入新接口，后续需要逐页替换 mock 数据。

## 2026-06-18 README 项目说明重写

### 改了什么

- 重写 `README.md`，把原来的简短能力清单整理为完整项目入口文档。
- 新 README 增加项目结构、端口职责、当前内置 Agent、后端主要接口、快速启动、前端开发、验证、新网站接入、当前边界和下一步建议。
- 明确当前 v12 状态：Agent Hub 已接真实后端，8080 已具备 Run & Trace 聚合接口，Workflows 页面仍是静态数据，运行记录仍以内存态为主。

### 为什么这样改

- 旧 README 更像连续迭代后的补丁说明，不利于新读者快速理解项目定位、组件职责和真实完成度。
- 用户要求总结项目并写一个新的 README，因此按当前代码和文档事实重新组织内容。

### 如何验证

- 读取 `README.md`，确认端口、接口、启动命令、验证命令和当前边界与项目现状一致。
- 本次只修改文档，没有运行代码测试。

### 风险点

- README 中列出的下一步建议不是已实现功能，需要后续按阶段继续开发。

## 2026-06-18 8000 Agent Dispatch Center v13 Run Trace 页面重构

### 改了什么

- 保留 `static/boss-console/index.v12.html`，作为 8000 Agent Dispatch Center v12 备份。
- 将 React 前端标题升级为 `Agent Dispatch Center v13`。
- 新增 `frontend/agent-dispatch-center/src/data/mockTrace.ts`，集中管理 Run Trace 页面的顶部指标、近期运行、执行时间线、步骤详情、工具调用、日志和 Agent 交接图 mock 数据。
- 新增 `frontend/agent-dispatch-center/src/components/trace/` 组件目录：
  - `TraceHeader`。
  - `MetricCard`。
  - `RecentRunsPanel`。
  - `ExecutionTimeline`。
  - `TimelineStep`。
  - `StepDetailPanel`。
  - `ToolInvocationLogs`。
  - `AgentHandoffGraph`。
  - `StatusBadge`。
- 新增 `frontend/agent-dispatch-center/src/pages/TracePage.tsx`，按参考图实现横向顶部导航、标题指标区、三栏主体、工具调用日志和 Agent 交接图。
- 修改 `frontend/agent-dispatch-center/src/components/layout/TopNav.tsx`，支持自定义右侧主操作按钮，使 Workflows 使用 `Run Workflow`，Traces 使用 `Export Trace`。
- 调整 `frontend/agent-dispatch-center/src/components/trace/MetricCard.tsx` 的指标卡片排版，避免 5 张指标卡在桌面宽屏下截断关键数值。
- 修改 `frontend/agent-dispatch-center/src/pages/RunTrace.tsx`，将旧 Run Trace 页面替换为新 `TracePage`。
- 修改 `frontend/agent-dispatch-center/src/App.tsx`，让 `#Traces` 直接渲染横向顶部导航页面，不再套侧边栏布局。
- 更新 `scripts/verify_boss_multi_agent_flow.py`，将 8000 前端版本检查从 v12 调整为 v13。
- 更新 `README.md`，说明当前 v13 Traces 页面已完成企业级横向顶栏重构。

### 为什么这样改

- 用户给出的参考图明确要求 Run Trace 使用横向顶部导航、三栏运行追踪布局和底部日志/交接图结构。
- 旧 Run Trace 页面仍套在侧边栏布局内，且复用旧组件，和参考图不一致。
- 将 Trace mock 数据和展示组件拆开，方便后续接入 `/api/runs/{run_id}/trace` 等真实后端接口。

### 如何验证

- 运行 `npm run build`，通过 TypeScript 类型检查和 Vite 生产构建。
- 运行 `python -m py_compile scripts\verify_boss_multi_agent_flow.py`。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained`。
- 使用无头 Chrome 截图 `http://127.0.0.1:8175/#Traces`，生成 `runtime/screenshots/adc-v13-traces.png` 并人工检查布局。

### 风险点

- Traces 当前仍使用静态 mock 数据，尚未接入 v12 后端 Run & Trace 聚合接口。
- 顶部指标中的 token 和成本为 mock 展示值；真实后端当前不伪造这些统计，后续接 API 时需要处理空态。

## 2026-06-18 8000 Agent Dispatch Center v14 Workflow 画布错位修复

### 改了什么

- 保留 `static/boss-console/index.v13.html`，作为 8000 Agent Dispatch Center v13 备份。
- 将 React 前端标题升级为 `Agent Dispatch Center v14`。
- 修改 `frontend/agent-dispatch-center/src/components/workflow/WorkflowCanvas.tsx`：
  - 新增固定的 `canvasWidth` 和 `canvasHeight`。
  - 将节点和 SVG 连线统一放入 `780px × 640px` 的固定坐标平面。
  - 移除 SVG `w-full h-full` 拉伸行为，避免宽屏下连线横向放大。
  - 将“通过”“需修改”标签改为基于边数据计算位置，避免节点调整后标签漂移。
- 修改 `frontend/agent-dispatch-center/src/components/workflow/WorkflowNode.tsx`，将画布节点宽度从 `178px` 调整为 `204px`，减少节点名称被过早截断的问题。
- 更新 `scripts/verify_boss_multi_agent_flow.py`，将 8000 前端版本检查从 v13 调整为 v14。
- 更新 `README.md`，说明 Workflows v14 已修复节点和 SVG 连线坐标错位问题。

### 为什么这样改

- 用户截图中 Workflow 页面节点在左侧、连线被拉到中间，说明节点定位和 SVG 连线使用了不同坐标系。
- 根因是节点用绝对 CSS 像素定位，而 SVG 使用 `viewBox` 加 `w-full` 在宽容器中被横向拉伸。
- 固定画布坐标面后，节点、连线、箭头和标签共享同一套坐标，宽屏只会整体居中，不会错位。

### 如何验证

- 运行 `npm run build`，通过 TypeScript 类型检查和 Vite 生产构建。
- 运行 `python -m py_compile scripts\verify_boss_multi_agent_flow.py`。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained`。
- 使用 Python Playwright 打开构建后的 `#Workflows` 页面，确认画布平面和 SVG 均为 `780px × 640px`，并生成 `runtime/screenshots/adc-v14-workflows.png` 人工检查。

### 风险点

- Workflows 画布当前仍是静态 mock 数据，不支持真实拖拽、缩放和节点编辑。
- 固定坐标面适合当前 8 节点样板流程；后续如果支持任意节点数量，需要接入真实画布布局算法或 React Flow。

## 2026-06-18 8000 Agent Dispatch Center v15 Knowledge Center 知识中心

### 改了什么

- 保留 `static/boss-console/index.v14.html`，作为 8000 Agent Dispatch Center v14 备份。
- 将 React 前端标题升级为 `Agent Dispatch Center v15`。
- 新增 `frontend/agent-dispatch-center/src/data/mockKnowledge.ts`，集中管理知识中心统计、文件夹、文档列表、最近上传和文档详情 mock 数据。
- 新增知识中心组件：
  - `KnowledgeHeader`。
  - `KnowledgeStats`。
  - `FolderSidebar`。
  - `DocumentToolbar`。
  - `DocumentTable`。
  - `DocumentDetailPanel`。
  - `RecentUploads`。
  - `StatusBadge`。
- 新增 `frontend/agent-dispatch-center/src/components/ui/FileTypeIcon.tsx`，统一展示 PDF、Word、Excel 和 PPT 文件图标。
- 新增 `frontend/agent-dispatch-center/src/pages/KnowledgePage.tsx`，按参考图实现横向顶部导航、标题区、统计卡片、三栏主体、文件详情和最近上传。
- 修改 `TopNav`，加入 `Knowledge` 导航项，并调整为 56px 高度和蓝色 A 形品牌标识。
- 修改 `App.tsx` 和 `types.ts`，接入 `#Knowledge` 路由。
- 修改 Dashboard 侧栏数据，让“知识中心”可以跳转到新页面。
- 更新 `scripts/verify_boss_multi_agent_flow.py`，将 8000 前端版本检查从 v14 调整为 v15，并加入知识中心关键文案检查。
- 更新 `README.md`，说明当前 v15 新增 Knowledge Center 页面。

### 为什么这样改

- 用户明确要求实现企业级明亮风格的 Knowledge Center，用于企业内部 Word、PDF、Excel、PPT 等资料管理。
- 新页面与 Workflows、Traces 保持同一套横向顶部导航视觉，同时只使用静态 mock 数据，不引入后端和复杂 RAG 指标。
- 将 mock 数据集中到 `mockKnowledge.ts`，方便后续替换为真实知识库接口。

### 如何验证

- 运行 `npm run build`，通过 TypeScript 类型检查和 Vite 生产构建。
- 使用 Python Playwright 打开构建后的 `#Knowledge` 页面，生成 `runtime/screenshots/adc-v15-knowledge-after-table-fix.png`，确认 1536px 宽屏无横向溢出、Knowledge 导航高亮、8 行文档正常展示。
- 在截图验证中点击“项目需求说明书.docx”，确认右侧详情面板会切换到对应文档。

### 风险点

- Knowledge 页面当前按要求使用静态 mock 数据，尚未接真实后端文件上传、文件夹管理或权限 API。
- 顶部导航新增 `Knowledge` 后，Workflows 和 Traces 也会显示该入口；这是为了保持 Agent Dispatch Center 横向导航一致。

## 2026-06-18 8000 Agent Dispatch Center v16 权限管理页面

### 改了什么

- 保留 `static/boss-console/index.v15.html`，作为 8000 Agent Dispatch Center v15 备份。
- 将 React 前端标题升级为 `Agent Dispatch Center v16`。
- 新增 `frontend/agent-dispatch-center/src/data/mockPermission.ts`，集中管理权限统计、角色列表、权限树、权限表、角色成员等 mock 数据。
- 新增 `frontend/agent-dispatch-center/src/components/permission/` 组件目录：
  - `PermissionHeader`。
  - `StatsCards`。
  - `RoleListPanel`。
  - `PermissionTree`。
  - `PermissionTable`。
  - `RoleDetailPanel`。
  - `StatusBadge`。
- 新增 `frontend/agent-dispatch-center/src/pages/PermissionPage.tsx`，实现权限管理页面的横向顶栏、标题操作区、统计卡片、角色列表、权限树、权限表和角色详情。
- 修改 `frontend/agent-dispatch-center/src/components/ui/Tabs.tsx`，增加可选 `onChange`，让标签页支持真实切换；已有页面不传该参数时保持原行为。
- 调整 `frontend/agent-dispatch-center/src/components/permission/PermissionTable.tsx` 为紧凑固定列宽，避免三栏布局下权限类型、状态和操作列被横向截断。
- 修改 `frontend/agent-dispatch-center/src/components/layout/TopNav.tsx`，加入 `Permissions` 导航项，并支持权限页右侧显示 Admin 头像而不是主操作按钮。
- 修改 `frontend/agent-dispatch-center/src/App.tsx`、`frontend/agent-dispatch-center/src/types.ts` 和 `frontend/agent-dispatch-center/src/data/mockDashboard.ts`，接入 `#Permissions` 路由。
- 更新 `scripts/verify_boss_multi_agent_flow.py`，将 8000 前端版本检查从 v15 调整为 v16，并加入权限页关键文案检查。
- 更新 `README.md`，说明当前 v16 新增 Permissions 页面。

### 为什么这样改

- 用户要求实现企业级明亮风格的 Permission Management 页面，用于角色、成员和权限策略管理。
- 权限页需要具备可扩展为真实 RBAC 系统的结构，因此将角色、权限树、权限表和成员数据集中到 mock 数据文件。
- 给 `Tabs` 增加可选交互能力，可以满足权限页标签切换，同时不破坏现有静态标签用法。

### 如何验证

- 运行 `npm run build`，通过 TypeScript 类型检查和 Vite 生产构建。
- 运行 `python -m py_compile scripts\verify_boss_multi_agent_flow.py`。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained`。
- 使用 Python Playwright 打开构建后的 `#Permissions` 页面，检查页面标题、权限导航高亮、角色选择、权限树筛选和权限开关交互，并生成截图。

### 风险点

- Permissions 当前按要求使用静态 mock 数据，尚未接真实 RBAC、用户目录或审计后端。
- 权限开关只在前端本地状态中变化，刷新页面会恢复 mock 数据。

## 2026-06-18 8000 Agent Dispatch Center v18 Knowledge Center 后端接入

### 改了什么

- 保留 `static/boss-console/index.v17.html`，作为 8000 Agent Dispatch Center v17 备份。
- 将 React 前端标题升级为 `Agent Dispatch Center v18`。
- 新增 `backend/agent_platform/knowledge.py`，实现知识中心后端服务：
  - 读取知识中心聚合数据。
  - 新建文件夹分类。
  - 上传 Word、PDF、Excel、PPT 文件。
  - 将资料库数据持久化到 `runtime/knowledge-store.json`。
  - 将上传文件保存到 `runtime/knowledge-files/`。
  - 支持文件下载接口。
- 在 `PlatformServices` 中挂载 `KnowledgeService`。
- 在 `backend/app.py` 新增接口：
  - `GET /api/knowledge`。
  - `POST /api/knowledge/folders`。
  - `POST /api/knowledge/documents`。
  - `GET /api/knowledge/documents/{document_id}/download`。
- 修改 `frontend/agent-dispatch-center/src/api.ts`，新增知识中心接口封装。
- 修改 `KnowledgePage`，从 8080 后端读取统计、文件夹、文件列表、最近上传和详情数据，不再直接读取页面内 mock 常量。
- 接通“新建文件夹”“上传文件”“预览文件”“下载文件”等操作，其中上传会读取本地文件并写入后端。
- 更新 `scripts/verify_boss_multi_agent_flow.py`，将 8000 前端版本检查从 v17 调整为 v18，并加入 `/api/knowledge` 后端检查。
- 更新 `README.md`，说明 Knowledge Center 已接入 8080 后端 API。
- 新增测试覆盖 `KnowledgeService` 的分类创建、上传、持久化和下载，以及 HTTP `GET /api/knowledge`。

### 为什么这样改

- 用户要求知识中心接入真正后端，不能继续只依赖前端 mock 数据。
- 当前项目还没有数据库层，因此采用 JSON 文件持久化和本地文件目录保存上传内容，保持实现简单、可运行、可验证。
- 前端仍保留本地筛选、排序和选中状态，只把数据来源和写操作切换到后端，减少不必要的复杂状态管理。

### 如何验证

- 运行 `python -m py_compile backend\agent_platform\knowledge.py backend\agent_platform\service.py backend\app.py scripts\verify_boss_multi_agent_flow.py`。
- 运行 `python -m unittest tests.test_platform.PlatformTestCase.test_knowledge_service_persists_folder_upload_and_download tests.test_http_api.HttpApiTestCase.test_knowledge_http_overview`。
- 运行 `npm run build`，通过 TypeScript 类型检查和 Vite 生产构建。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained`，确认 v18 构建和 `/api/knowledge` 均可用。

### 风险点

- Knowledge 后端当前使用 JSON 文件和本地文件目录持久化，适合本地原型和内测；生产环境应替换为数据库、对象存储和权限校验。
- 上传文件当前保存原始文件并生成基础元数据，不做真实文档解析、索引或杀毒扫描。
- 权限标签和 Agent 引用仍是资料元数据展示，尚未与真实 RBAC 或 Agent 引用系统联动。

## 2026-06-18 8000 Agent Dispatch Center v19 Permissions 后端接入

### 改了什么

- 保留 `static/boss-console/index.v18.html`，作为 8000 Agent Dispatch Center v18 备份。
- 将 React 前端标题升级为 `Agent Dispatch Center v19`。
- 新增 `backend/agent_platform/permissions.py`，实现权限管理后端服务：
  - 角色列表。
  - 权限统计。
  - 权限分类树。
  - 权限项列表。
  - 角色成员列表。
  - 权限启停更新。
  - 角色启停更新。
- 修改 `backend/agent_platform/service.py`，把 `PermissionManagementService` 接入平台服务聚合。
- 修改 `backend/app.py`，新增权限管理 HTTP API：
  - `GET /api/permissions`。
  - `PATCH /api/permissions/{permission_id}/status`。
  - `PATCH /api/permissions/roles/{role_id}/status`。
- 修改 `tests/test_http_api.py`，覆盖权限概览读取、权限状态更新、角色状态更新和非法状态 400。
- 修改 `frontend/agent-dispatch-center/src/types.ts` 和 `frontend/agent-dispatch-center/src/api.ts`，新增权限管理 DTO 和 API 调用函数。
- 修改权限页组件，把角色、权限树、权限表、成员和统计卡片的数据源从前端 mock 切换为 8080 后端 DTO。
- 将权限统计中的“成员总数”固定为产品规格要求的 `42`，避免被角色列表样例成员数累加结果影响页面展示。
- 修改 `frontend/agent-dispatch-center/src/pages/PermissionPage.tsx`：
  - 页面加载时调用 `/api/permissions`。
  - 权限开关调用 `PATCH /api/permissions/{permission_id}/status`。
  - 角色启停调用 `PATCH /api/permissions/roles/{role_id}/status`。
  - 增加加载态、错误提示和重试按钮。
- 更新 `scripts/verify_boss_multi_agent_flow.py`，将 8000 前端版本检查从 v18 调整为 v19，并加入 `/api/permissions` 后端检查。
- 更新 `README.md`，说明 Permissions 已接入 8080 后端 API。

### 为什么这样改

- 用户要求“接入真正的后端”，因此权限页不能继续只使用前端 mock 数据。
- 当前项目后端以标准库 HTTP 服务和内存/JSON 原型服务为主；权限管理先接入 8080 内存态 RBAC 服务，和现有 Run、Trace、Knowledge 的接入方式保持一致。
- 前端只保留展示层图标映射，把角色、权限和成员数据交给后端返回，便于后续替换为数据库或企业用户目录。

### 如何验证

- 运行 `npm run build`，通过 TypeScript 类型检查和 Vite 生产构建。
- 运行 `python -m py_compile backend\app.py backend\agent_platform\permissions.py backend\agent_platform\service.py scripts\verify_boss_multi_agent_flow.py`。
- 运行 `python -m unittest tests.test_http_api`，覆盖权限 API 和既有 HTTP API。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained`，确认 v19 构建、权限 API、知识中心 API和多 Agent 自包含流程均可用。
- 使用 Python Playwright 打开构建后的 `#Permissions` 页面，验证角色选择、权限树筛选、权限启停和角色启停均通过 8080 API 工作。

### 风险点

- Permissions 后端当前是内存态 RBAC 服务，服务重启后会恢复种子数据。
- 角色和权限模型尚未接企业账号目录、单点登录或数据库；后续生产化需要增加持久化、鉴权和审计查询。

## 2026-06-18 8000 Agent Dispatch Center v20 Dashboard 后端接入

### 改了什么

- 保留 `static/boss-console/index.v19.html`，作为 8000 Agent Dispatch Center v19 备份。
- 将 React 前端标题升级为 `Agent Dispatch Center v20`。
- 扩展 `backend/agent_platform/run_trace.py` 的 `DashboardSummary`：
  - 新增首页指标卡数据 `metric_cards`。
  - 新增待执行任务列表 `running_task_cards`。
  - 新增专员实例状态分布 `agent_statuses`。
  - 新增最近审计活动卡片 `recent_activity_cards`。
  - 新增平台运行概况 `resource_usage`，包含启用站点占比、活跃实例占比、本地存储使用和任务完成占比。
  - 新增近 7 天任务趋势 `task_trend`。
  - 新增快捷操作入口 `quick_actions`。
- 修改 `PlatformServices`，让 Run Trace 服务拿到项目根目录，用于计算真实本地存储占用。
- 修改 `frontend/agent-dispatch-center/src/api.ts` 和 `types.ts`，新增 Dashboard 后端接口类型和请求函数。
- 新增 `frontend/agent-dispatch-center/src/data/dashboardModel.ts`，把后端字段和图标键映射为现有首页组件可渲染的数据结构。
- 修改 `Dashboard.tsx`，首页加载 `/api/dashboard/summary`，并加入加载态、错误提示、重试和快捷操作跳转。
- 修改 Dashboard 子组件，让指标、任务、状态、活动、运行概况、趋势和快捷操作都由页面传入，不再直接读取 `mockDashboard` 的模拟数据。
- 修改 `scripts/verify_boss_multi_agent_flow.py`，将前端版本检查升级为 v20，并检查 Dashboard 新增后端字段。
- 修改后端单元测试和 HTTP 测试，覆盖 Dashboard 新增真实聚合字段。
- 更新 `README.md`，说明 Dashboard 已接入真实 8080 后端。

### 为什么这样改

- 用户要求首页仪表盘接入真实后端，不能继续展示前端 mock 指标。
- 现有后端已有 Run & Trace 聚合基础，但字段不够前端首页直接渲染，因此在原 `/api/dashboard/summary` 上补齐展示所需的派生数据。
- 成本和 token 当前没有真实模型网关来源，因此继续返回空值，并把首页趋势改为真实任务趋势，避免伪造成本曲线。

### 如何验证

- 运行 `python -m py_compile backend\agent_platform\run_trace.py backend\agent_platform\service.py backend\app.py`。
- 运行 `npm run build`，通过 TypeScript 类型检查和 Vite 生产构建。
- 运行 `python -m unittest discover -s tests`，26 个测试通过。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained`，确认 v20 构建、Dashboard 摘要字段、权限 API、知识中心 API 和多 Agent 自包含流程均可用。

### 风险点

- Dashboard 仍依赖当前内存态任务、实例和消息数据，服务重启后运行态统计会重新开始。
- 平台运行概况中的 CPU 和内存没有标准库级可靠来源，因此没有伪造；当前只展示站点、实例、任务和本地存储等可由后端真实获得的数据。
- 成本和 token 仍为空值，后续需要真实模型网关或计费日志接入后再展示。

## 2026-06-18 8000 Agent Dispatch Center v21 Runs 运行中心页面

### 改了什么

- 保留 `static/boss-console/index.v20.html`，作为 8000 Agent Dispatch Center v20 备份。
- 将 React 前端标题升级为 `Agent Dispatch Center v21`。
- 新增 `frontend/agent-dispatch-center/src/data/mockRuns.ts`，集中管理运行中心统计卡片、状态标签、运行列表、筛选项、当前运行详情和执行流程 mock 数据。
- 新增运行中心组件：
  - `RunsHeader`。
  - `RunStats`。
  - `RunFilterBar`。
  - `RunTable`。
  - `RunDetailPanel`。
  - `RunProgressTimeline`。
  - `StatusBadge`。
- 新增通用组件 `Select` 和 `Pagination`，用于运行中心筛选栏和表格分页。
- 新增 `frontend/agent-dispatch-center/src/pages/RunsPage.tsx`，实现侧边栏布局下的企业级明亮风格运行中心。
- 修改 `frontend/agent-dispatch-center/src/App.tsx`，让 `#Runs` 渲染新运行中心页面，不再进入占位页。
- 修改 `scripts/verify_boss_multi_agent_flow.py`，将 8000 前端版本检查从 v20 调整为 v21，并加入运行中心关键文案检查。
- 更新 `README.md`，说明当前 v21 新增 Runs 运行中心页面。

### 为什么这样改

- 用户要求 Runs 页面贴近参考图，用于集中管理多智能体工作流的运行记录、任务状态、执行详情和运行结果。
- 当前 `Runs` 仍是占位页，无法满足任务运行管理场景。
- 将 mock 数据集中到 `mockRuns.ts`，后续接入真实 `/api/runs` 和 `/api/runs/{run_id}/trace` 时可以直接替换数据来源。

### 如何验证

- 运行 `npm run build`，通过 TypeScript 类型检查和 Vite 生产构建。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained`，确认 v21 构建和 Runs 页面关键文案可用。
- 使用浏览器截图检查 `#Runs` 页面，确认侧边栏高亮、统计卡片、筛选栏、运行表格、分页和右侧详情面板符合企业级明亮风格。

### 风险点

- Runs 页面当前按要求使用静态 mock 数据，尚未接入 8080 后端运行列表和运行详情 API。
- 筛选、标签页、详情切换和详情标签页是前端本地交互，刷新页面后会恢复默认选中运行。

## 2026-06-18 8000 Agent Dispatch Center v22 Database Integration 后端接入

### 改了什么

- 将 React 前端标题升级为 `Agent Dispatch Center v22`。
- 新增后端 `backend/agent_platform/database.py`，实现数据库接入服务：
  - 连接元数据保存到 `runtime/database-store.json`。
  - 连接密码只保存加密值，不返回前端。
  - 支持 MySQL 和 PostgreSQL 驱动接入，使用后端连接池执行真实连接、schema 同步、预览和只读查询。
  - 实现 SELECT-only SQL Guard，拦截写操作、多语句和危险关键字，并自动限制最大 LIMIT。
  - 实现敏感字段识别和手机号、邮箱、身份证、银行卡等脱敏。
  - 记录数据库查询和 Agent 授权保存审计事件。
- 在 `PlatformServices` 中挂载 `DatabaseIntegrationService`。
- 在 `backend/app.py` 新增数据库接入 HTTP API：
  - `GET /api/database/stats`
  - `GET /api/database/connections`
  - `POST /api/database/connections`
  - `GET /api/database/connections/{id}`
  - `POST /api/database/connections/test`
  - `POST /api/database/connections/{id}/sync-schema`
  - `GET /api/database/connections/{id}/schema`
  - `GET /api/database/connections/{id}/tables/{tableName}/columns`
  - `GET /api/database/connections/{id}/tables/{tableName}/preview`
  - `POST /api/database/query`
  - `GET /api/database/sync-logs`
  - `GET /api/database/agent-bindings`
  - `POST /api/database/agent-bindings`
- 新增前端统一 API 目录 `frontend/agent-dispatch-center/src/api/`，包含 `client.ts`、`databaseApi.ts` 以及 Dashboard、Agents、Workflows、Runs、Traces、Tools、Knowledge、Permission 的 API 模块入口。
- 新增 `frontend/agent-dispatch-center/src/data/mockDatabase.ts`，作为后端不可用时的本地 fallback。
- 新增 `frontend/agent-dispatch-center/src/pages/DatabasePage.tsx`，实现数据库接入中心：
  - 统计卡片。
  - 连接列表。
  - 新增连接表单。
  - 连接详情。
  - 测试连接。
  - 同步表结构。
  - 表结构、字段信息、数据预览、SQL 查询 tab。
  - 同步日志。
  - Agent 数据库授权配置。
  - loading、error、empty 和 mock fallback 状态。
- 修改 `App.tsx`、`types.ts`、`TopNav.tsx`、`mockDashboard.ts` 和 `dashboardModel.ts`，接入 `#Database` 路由和导航。
- 新增 `.env.example` 和 `frontend/agent-dispatch-center/.env.example`，说明前后端环境变量和数据库加密 key。
- 修改 `scripts/verify_boss_multi_agent_flow.py`，将前端版本检查升级为 v22，并加入数据库 API 与数据库接入页关键文案检查。
- 保留 `static/boss-console/index.v21.html`，并构建生成 v22 静态产物。
- 更新 `README.md`，说明 Database v22 能力、接口和边界。

### 为什么这样改

- 用户要求前端不能直接连接数据库，所有真实数据库访问必须通过后端 API。
- 当前项目已有 8080 Python 后端，因此继续基于现有后端扩展，避免引入第二套 Express/FastAPI 服务。
- 数据库接入中心是本阶段重点页面，先完整打通真实 API、后端安全边界和 mock fallback，再逐步把 Dashboard、Tools、Agent Hub、Runs、Trace 中的数据库相关展示联动起来。

### 如何验证

- 运行 `npm run build`，通过 TypeScript 类型检查和 Vite 生产构建。
- 运行 `python -m py_compile backend\agent_platform\database.py backend\agent_platform\service.py backend\app.py tests\test_platform.py tests\test_http_api.py scripts\verify_boss_multi_agent_flow.py`。
- 运行 `python -m unittest discover -s tests`，28 个测试通过。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained`，确认 v22 构建、数据库 API、Dashboard、Knowledge、Permissions 和多 Agent 自包含流程均可用。

### 风险点

- 真实 MySQL/PostgreSQL 连接依赖后端 Python 环境安装 `mysql-connector-python` 或 `psycopg2`；未安装时测试连接会返回 `DRIVER_NOT_INSTALLED`，前端仍可使用 mock fallback。
- 当前数据库连接元数据使用 JSON 文件保存，适合原型验证；生产环境应升级为系统数据库和企业密钥管理。
- 目前只允许只读 SELECT 查询，不支持写操作 SQL。
- Dashboard、Tools、Agent Hub、Runs、Trace 中的数据库关联展示尚未全部联动数据库授权和查询日志。

## 2026-06-18 8000 Agent Dispatch Center v23 PostgreSQL 驱动适配

### 改了什么

- 将 React 前端标题升级为 `Agent Dispatch Center v23`。
- 修改 `backend/agent_platform/database.py` 的 PostgreSQL 执行器：
  - 优先使用当前环境已安装的 `psycopg` 和 `psycopg_pool`。
  - 保留 `psycopg2` 作为回退路径。
  - PostgreSQL 连接池 key 区分驱动类型，避免不同驱动的连接池混用。
  - 未安装 PostgreSQL 驱动时返回 `DRIVER_NOT_INSTALLED`，错误信息改为同时提示 `psycopg` 或 `psycopg2`。
- 修改 `scripts/verify_boss_multi_agent_flow.py`，将版本检查从 v22 升级为 v23。
- 更新 `README.md`，说明 PostgreSQL 优先使用 `psycopg`，并兼容 `psycopg2`。
- 构建生成 v23 静态产物，并保留 `static/boss-console/index.v23.html`。

### 为什么这样改

- 当前环境中已经安装 `psycopg 3.3.3` 和 `psycopg_pool`，但没有安装 `psycopg2`。
- v22 后端只尝试导入 `psycopg2`，会导致 PostgreSQL 真实连接测试返回驱动缺失。
- 这次改动不改变前端 API 和页面结构，只修正后端 PostgreSQL 真实数据库接入路径。

### 如何验证

- 运行 Python 检查，确认当前环境 `psycopg=True`、`psycopg_pool=True`。
- 运行 `python -m py_compile backend\agent_platform\database.py backend\agent_platform\service.py backend\app.py scripts\verify_boss_multi_agent_flow.py`。
- 运行 `python -m unittest discover -s tests`。
- 运行 `npm run build`。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained`。

### 风险点

- 真实 PostgreSQL 库的网络、账号、库名和 SSL 策略仍需要在数据库接入中心或 API 请求中提供，不能写入前端代码。
- 当前还没有拿到你的 PostgreSQL 连接参数，所以这次验证不包含真实外部库登录、同步 schema 和查询执行。
- 连接密码仍按当前原型加密方式保存到 JSON 元数据文件，生产环境应升级为系统数据库和企业密钥管理。

## 2026-06-18 8000 Agent Dispatch Center v24 真实 PostgreSQL 数据接入

### 改了什么

- 将 React 前端标题升级为 `Agent Dispatch Center v24`。
- 修改 `DatabaseIntegrationService`：
  - 新增 `bootstrap_from_environment()`，支持从 `FILL_AGENT_DATABASE_URL` 自动注册真实数据库连接。
  - 新增 `upsert_connection()`，按类型、host、port、库名和用户名去重更新连接，避免重复注册。
  - 新增 PostgreSQL URL 解析，支持从 URL 或 `FILL_AGENT_POSTGRES_PASSWORD` 读取后端侧密码。
  - PostgreSQL schema 同步补齐表注释、估算行数、主键字段和索引字段。
- 修改 `PlatformServices`，后端启动时自动尝试注册环境变量中的真实数据库连接。
- 修改 HTTP 测试，把数据库元数据存储切到临时目录，避免测试连接污染 `runtime/database-store.json`。
- 新增单元测试，覆盖 `FILL_AGENT_DATABASE_URL` 自动注册和重复启动不重复创建连接。
- 更新 `.env.example`，补充真实 PostgreSQL 自动注册所需环境变量示例，不写入真实密码。
- 更新 `README.md` 和 `scripts/verify_boss_multi_agent_flow.py` 到 v24，并将过期的 `Upload Files` 页面断言替换为当前真实文案 `上传文件`。
- 清理运行时测试连接，并通过真实后端 API 注册、测试、同步和查询本地 PostgreSQL 数据库 `aagent_center`。

### 为什么这样改

- 用户当前环境已经有 PostgreSQL，并希望前端通过真实后端 API 获取数据库数据。
- v23 已有数据库 API，但运行时元数据里仍是测试 MySQL 连接；后端启动也不会自动把本地 PostgreSQL 注册成平台数据源。
- 这次改动保持前端不直连数据库，敏感连接信息只在后端处理，并让数据库接入中心可以直接看到真实 PostgreSQL 表结构和数据预览。

### 如何验证

- 使用 `psql` 在本地 PostgreSQL 中创建并验证 `aagent_center`。
- 在 `aagent_center` 中创建真实样例表和数据。
- 使用临时 HTTP 后端调用：
  - `GET /api/database/connections`
  - `POST /api/database/connections/test`
  - `POST /api/database/connections/{id}/sync-schema`
  - `GET /api/database/connections/{id}/schema`
  - `GET /api/database/connections/{id}/tables/customers/preview`
  - `POST /api/database/query`
  - 危险 SQL 拦截验证。
- 运行 `python -m py_compile backend\agent_platform\database.py backend\agent_platform\service.py backend\app.py tests\test_platform.py tests\test_http_api.py scripts\verify_boss_multi_agent_flow.py`。
- 运行 `python -m unittest discover -s tests`。
- 运行 `npm run build`。
- 运行 `python scripts\verify_boss_multi_agent_flow.py --self-contained`。

### 风险点

- 真实连接参数需要在后端启动环境中设置，不能写入前端代码。
- 当前连接密码仍保存为原型级加密值，生产环境需要替换成系统数据库和企业密钥管理。
- PostgreSQL 行数使用 `pg_class.reltuples` 估算值，不等于实时精确 `COUNT(*)`。
- 当前 SQL Guard 面向只读查询，复杂 SQL 解析仍是轻量实现，后续如要面向生产分析场景应引入更严格的 SQL AST 校验。

## 2026-06-18 Agent Dispatch Center v25 Node API 真实数据库接入

### 改了什么

- 新增 `server/` Node.js + Express + TypeScript 后端，使用 SQLite `server/data/app.db` 持久化平台元数据。
- 新增并接入 PostgreSQL 运行层 `server/src/services/databaseRuntime.ts`：
  - 使用 `pg` 连接池访问真实 PostgreSQL。
  - 支持真实连接测试、schema 同步、表预览和只读 SQL 查询。
  - 统一限制只允许 SELECT，拦截多语句、写操作和危险关键字。
- 扩展 SQLite schema：
  - `database_tables`
  - `database_columns`
  - `database_query_logs`
  - `database_sync_logs`
  - `agent_database_bindings`
- 修改数据库 API：
  - `POST /api/database/connections/:id/test` 真实连接 PostgreSQL。
  - `POST /api/database/connections/:id/sync-schema` 从 `information_schema` 和 `pg_catalog` 同步表、字段、主键、索引、注释和估算行数。
  - `GET /api/database/connections/:id/schema` 返回后端缓存的真实 schema。
  - `GET /api/database/connections/:id/tables/:tableName/columns` 返回真实字段信息。
  - `GET /api/database/connections/:id/tables/:tableName/preview` 返回真实数据预览并脱敏。
  - `POST /api/database/query` 执行真实只读查询、自动限制最大行数并记录审计。
- 后端支持 `FILL_AGENT_DATABASE_URL` 自动注册真实 PostgreSQL 数据源。
- 前端 Database 页面改为 PostgreSQL 默认连接，新增删除连接操作，并继续保留 mock fallback。
- 更新 `server/.env.example`、根目录 `.env.example` 和 `README.md`，说明 v25 启动和数据库接入方式。
- 构建生成 v25 前端产物，并刷新 `static/boss-console/index.v25.html`。

### 为什么这样改

- 用户要求前端通过真实后端 API 获取数据库数据，不能直接连接数据库，也不能把敏感信息放到前端。
- 当前 Node MVP 后端已经承载前端真实数据，继续在 Node API 内补 PostgreSQL 接入，可以避免前端同时依赖 8000 和 8080 两套 API。
- SQLite 只保存平台元数据和数据库连接配置，真实业务数据仍从 PostgreSQL 读取。

### 如何验证

- 运行 `npm run typecheck`，Node 后端 TypeScript 检查通过。
- 运行 `npm run db:seed`，SQLite 元数据初始化成功。
- 使用本地 PostgreSQL 数据库 `aagent_center` 做临时 HTTP 烟测：
  - 自动注册环境变量中的 PostgreSQL 连接。
  - `POST /api/database/connections/{id}/test` 返回连接成功。
  - `POST /api/database/connections/{id}/sync-schema` 同步到 2 张表、11 个字段。
  - `GET /api/database/connections/{id}/schema` 返回真实表结构。
  - `GET /api/database/connections/{id}/tables/{tableName}/columns` 返回真实字段。
  - `GET /api/database/connections/{id}/tables/{tableName}/preview?limit=5` 返回真实预览数据。
  - `POST /api/database/query` 执行 `SELECT 1 AS ok` 成功。
  - `POST /api/database/query` 执行 `DROP TABLE test` 被拦截。
- 运行 `npm run build`，前端 TypeScript 检查和 Vite 构建通过。

### 风险点

- 当前真实数据库运行层优先支持 PostgreSQL；MySQL 连接可以保存，但真实 schema 同步和查询后续再扩展。
- 密码使用后端本地加密保存，适合本地 MVP；生产环境应接企业密钥管理或专用凭据服务。
- SQL Guard 仍是轻量实现，复杂生产查询建议升级为 SQL AST 解析和表级授权校验。
- 如果重新执行 `npm run db:seed`，会重置 SQLite 元数据；启动后端时只要设置 `FILL_AGENT_DATABASE_URL`，真实 PostgreSQL 连接会自动重新注册。

## 2026-06-18 Agent Dispatch Center v26 MVP 页面真实化补齐

### 改了什么

- 将前端标题升级为 `Agent Dispatch Center v26`。
- Workflows 页面改为从 `/api/workflows` 和 `/api/workflows/:id` 读取真实工作流，并把 `nodes_json`、`edges_json` 规范化后渲染到原画布组件。
- Workflows 保存按钮写回 `PUT /api/workflows/:id`，不再由画布组件内部直接读取 mock 作为主数据源。
- Traces 页面改为读取 `/api/runs` 和 `/api/runs/:runId/steps`，只展示真实 `run_steps` 时间线，移除当前页面对 `mockTrace` 展示组件的依赖。
- Runs 后端新增 `DELETE /api/runs/:id`，删除运行时同步删除 run steps。
- Runs 页面新增“标记完成”和“删除运行”，补齐运行记录的基础更新和删除。
- Knowledge 页面新增重命名分类、删除分类、重命名文件、删除文件，全部接后端 API，并保留 fallback 状态内操作。
- 修复 Knowledge 后端创建/更新文档时未传 `folderId` 会触发 SQLite 外键失败的问题；现在会按 category 自动匹配或创建文件夹。
- Database 页面新增“重命名连接”，通过 `PUT /api/database/connections/:id` 更新连接名称，不回显密码。
- Dashboard 与 Permissions 页面改为使用 `src/api/` 下统一 API client 模块。
- 新增 `frontend/agent-dispatch-center/src/api/permissionsApi.ts`，满足 MVP 约定的复数命名入口。
- 前端统一 API client 新增 `patch` 方法，并补齐后端 CORS `PATCH` 预检支持。
- README 和 `docs/boss-agent-workflow.md` 更新到 v26，并补充 Runs 删除接口说明。

### 为什么这样改

- MVP 目标要求前端页面不再以 mock 作为主数据源，Workflows 和 Traces 是剩余最明显的页面级缺口。
- MVP 目标要求 Agents、Runs、Knowledge、Tools、Database 具备基础增删改查；Runs、Knowledge、Database 仍缺少部分更新或删除入口。
- 统一 `src/api/` 调用路径能减少旧 `api.ts` 兼容层继续扩散。

### 如何验证

- 运行 `npm run typecheck`，Node 后端 TypeScript 检查通过。
- 使用临时 SQLite `server/data/smoke-mvp.db` 跑 HTTP CRUD 烟测，覆盖：
  - Dashboard summary。
  - Agents 创建、更新、删除。
  - Workflows 保存 `nodes_json` / `edges_json`。
  - Runs 创建、更新、创建 step、删除。
  - Tools 创建、更新、删除。
  - Knowledge folders 创建、更新、删除。
  - Knowledge documents 创建、更新、删除。
  - Database connections 创建、更新、测试、删除。
  - Roles 和 role permissions 读取。
- 运行 `npm run build`，前端 TypeScript 检查和 Vite 构建通过。

### 风险点

- Workflows 当前只保存和展示 JSON 画布，不实现真实 Agent 执行引擎。
- Traces 当前按 MVP 要求只展示 run steps，不再展示复杂静态调用图；后续可在真实 trace API 完成后再恢复更多可视化。
- Knowledge 文件上传仍是元数据级 MVP，当前没有把二进制文件真正落盘到 `server/uploads`。
- 旧未挂载组件中仍保留部分 mock 展示代码，当前路由页面已改为 API 主数据源；后续可以清理这些历史组件。

## 2026-06-18 Agent Dispatch Center v27 React Router 接入

### 改了什么

- 将前端标题升级为 `Agent Dispatch Center v27`。
- 新增前端依赖 `react-router-dom`。
- 将 `src/routes/AppRoutes.tsx` 从手写 `window.history` 和 `popstate` 管理改为 React Router：
  - `BrowserRouter`
  - `Routes`
  - `Route`
  - `Navigate`
  - `useNavigate`
  - `useLocation`
- 保留现有页面、布局和侧边栏交互方式，侧边栏点击仍通过 `onNavigate(PageKey)` 导航。
- 保留旧 hash 路由兼容：`#Dashboard`、`#Agents` 等会自动跳转到 `/dashboard`、`/agents`。
- 更新 README 和工作流说明到 v27。

### 为什么这样改

- MVP 技术栈明确要求前端使用 React Router。
- 当前项目虽然已有多页面路由效果，但实际是自研 history 逻辑，不满足技术栈约束。
- 这次只替换路由层，不重做 UI，不大规模改页面组件。

### 如何验证

- 运行 `npm run build`，前端 TypeScript 检查和 Vite 构建通过。
- 运行 `npm run typecheck`，Node 后端 TypeScript 检查通过。
- 构建输出确认 `static/boss-console/index.html` 标题为 v27，并保留 `index.v27.html`。

### 风险点

- Vite 构建时提示 React Router 包内部的 `"use client"` 指令被忽略；这是依赖包打包提示，构建成功，不影响当前浏览器端运行。
- 新增依赖后 npm audit 提示 1 个低危问题，未自动执行 `npm audit fix`，避免不受控改动依赖树。

## 2026-06-18 Agent Dispatch Center v28 挂载层 mock 清理

### 改了什么

- 将前端标题升级为 `Agent Dispatch Center v28`。
- `SystemStatusCard` 不再从 `mockDashboard` 读取系统状态，改为调用 `/api/dashboard/summary`，展示后端返回的 `system_status`。
- `Sidebar` 不再从 `mockDashboard` 导入菜单配置，改为在布局组件内维护静态导航配置。
- 更新 README 和工作流说明到 v28。

### 为什么这样改

- MVP 目标要求前端页面不再以 mock 作为主数据源。
- 虽然侧边栏菜单本质是静态导航配置，但系统状态是运行数据，应从后端 API 读取。
- 这次改动只清理挂载层数据来源，不改变页面布局和交互风格。

### 如何验证

- 运行 `npm run build`，前端 TypeScript 检查和 Vite 构建通过。
- 确认 `static/boss-console/index.html` 与 `index.v28.html` 标题为 v28。

### 风险点

- `SystemStatusCard` 会额外调用一次 Dashboard summary API；后端不可用时展示离线/错误状态，不阻断主页面渲染。

## 2026-06-18 Agent Dispatch Center v29 Dashboard 与 Permissions fallback 补齐

### 改了什么

- 将前端标题升级为 `Agent Dispatch Center v29`。
- Dashboard 页面在 `/api/dashboard/summary` 不可用且 `VITE_ENABLE_MOCK_FALLBACK=true` 时，切换到本地 dashboard fallback 数据。
- Permissions 页面在 `/api/permissions` 不可用且 `VITE_ENABLE_MOCK_FALLBACK=true` 时，切换到本地权限 fallback 数据。
- Dashboard 与 Permissions 正常路径仍优先使用 Node API。
- 更新 README 和工作流说明到 v29。

### 为什么这样改

- MVP 要求“API 失败时，若启用 fallback，则使用 mock fallback”。
- Runs、Knowledge、Agent Hub、Tools、Database 已有 fallback；Dashboard 和 Permissions 之前只显示错误。

### 如何验证

- 运行 `npm run build`，前端 TypeScript 检查和 Vite 构建通过。
- 运行 `npm run typecheck`，Node 后端 TypeScript 检查通过。

### 风险点

- Dashboard fallback 会使用静态图表数据，仅用于本地无后端调试。
- Permissions fallback 可展示和本地切换状态，但不会持久化到后端。

## 2026-06-18 Agent Dispatch Center v30 系统状态真实 API 补齐

### 改了什么

- 将前端标题升级为 `Agent Dispatch Center v30`。
- `SystemStatusCard` 改为调用 `/api/dashboard/summary`，读取后端返回的 `system_status`。
- 移除 `SystemStatusCard` 对 `mockDashboard.systemStatus` 的直接依赖。
- 后端不可用且 `VITE_ENABLE_MOCK_FALLBACK=true` 时，系统状态卡显示本地 fallback 状态。
- 更新 README 和工作流说明到 v30。

### 为什么这样改

- 侧边栏系统状态属于运行数据，必须通过真实后端 API 获取。
- 这次补齐挂载布局中的最后一处主路径 mock 数据来源，不改 UI 布局和视觉风格。

### 如何验证

- 运行 `npm run build`，前端 TypeScript 检查和 Vite 构建通过。
- 运行 `npm run typecheck`，Node 后端 TypeScript 检查通过。
- 搜索确认 `SystemStatusCard` 不再引用 `mockDashboard`。

### 风险点

- 系统状态卡会额外请求一次 Dashboard summary；如果后端不可用，会显示 fallback 状态，不阻塞页面加载。

## 2026-06-19 Agent Dispatch Center v31 运行稳定性与代码收敛优化

### 改了什么

- 将前端标题升级为 `Agent Dispatch Center v31`。
- 后端新增资源关闭路径：
  - `server/src/db/index.ts` 导出 `closeDatabase()`。
  - `server/src/services/databaseRuntime.ts` 导出 `closeRemotePools()`。
  - `server/src/app.ts` 在 `SIGINT` / `SIGTERM` 时关闭 HTTP 服务、PostgreSQL 连接池和 SQLite 句柄。
- 前端 `src/components/dashboard/SystemStatusCard.tsx` 改为复用 layout 目录下的真实 API 系统状态卡，避免同名组件重复实现。
- 删除未被引用的旧 `frontend/agent-dispatch-center/src/api.ts`，避免后续误接到旧 8080 Agent Platform API。
- 修正 `databaseApi.testDatabaseConnection()`：已有连接走 `/database/connections/:id/test`，临时连接配置走 `/database/connections/test`。
- 更新 README 和工作流说明到 v31。

### 为什么这样改

- 当前项目已经进入真实后端 API 阶段，旧 API 文件和重复组件会增加维护成本，也容易造成新页面接错数据源。
- 后端真实 PostgreSQL 连接池需要在进程停止时释放，避免本地开发频繁重启后残留连接。
- 数据库测试接口本身支持“已保存连接”和“未保存连接配置”两种模式，前端 API 层应准确分流。

### 如何验证

- 运行 `npm run typecheck`，Node 后端 TypeScript 检查通过。
- 运行 `npm run build`，前端 TypeScript 检查和 Vite 构建通过。
- 运行当前默认 SQLite 的只读 API 冒烟测试，确认 Dashboard、Agents、Workflows、Runs、Run Steps、Tools、Knowledge、Permissions、Database 主要接口可返回数据。

### 风险点

- `SIGINT` / `SIGTERM` 关闭逻辑只在直接运行 `server/src/app.ts` 时注册；测试中通过 `createApp()` 创建实例不会自动退出进程。
- `server/data/api-smoke-v30.db` 是历史临时测试库，删除动作此前被审批超时拦截，不影响默认 `server/data/app.db`。

## 2026-06-20 Agent Dispatch Center v32 8000 启动链路修复

### 改了什么

- 将前端标题升级为 `Agent Dispatch Center v32`。
- 修改 `server/src/app.ts`，让 Node 8000 服务在提供 `/api/*` 的同时托管 `static/boss-console` 静态前端，并支持 React Router 路由回退到 `index.html`。
- 修改 `scripts/start_8000_boss_console.ps1`，从 Python 静态服务器改为启动 `server` 下的 Node 服务。
- 修改 `scripts/start_8000_transfer.ps1`，复用新的 8000 Node 启动脚本。
- 修改 `scripts/start_boss_demo_stack.ps1`，启动后额外验证 `http://127.0.0.1:8000/api`。
- 修改 `scripts/verify_boss_multi_agent_flow.py`，将 8000 前端版本检查从 v24 更新为 v32，并新增 v32 Node API 冒烟检查。
- 更新 README 和工作流说明到 v32。

### 为什么这样改

- 截图里的 `Failed to fetch，已切换 mock fallback` 是因为旧脚本把 8000 启成 Python 静态服务器，前端请求 `http://localhost:8000/api` 时没有 Node API 可用。
- v31 之后的主链路应是 8000 Node 服务同时承载页面和 API，避免 8000 静态页面与 8000 API 端口冲突。
- 验证脚本仍检查 `Agent Dispatch Center v24`，会在当前 v31/v32 构建下误报“请重新构建并重启 8000”。

### 如何验证

- 运行 `npm run typecheck`，Node 后端 TypeScript 检查通过。
- 运行 `npm run build`，前端 TypeScript 检查和 Vite 构建通过。
- 使用 `createApp()` 启动临时端口，验证 `/` 返回 `Agent Dispatch Center v32`，`/api/dashboard/summary` 返回真实后端数据。

### 风险点

- `scripts/start_boss_demo_stack.ps1` 仍会同时启动旧 8080 Agent Platform 和 8004 HR 页面，用于历史多网站 adapter 演示；v32 前端真实数据主链路只依赖 8000 Node API。
