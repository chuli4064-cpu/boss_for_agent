# 资料源工作台专员接入说明

## 目标

把 `http://127.0.0.1:8003/` 上的资料源智能工作台接入 `http://127.0.0.1:8080/` 内部网站智能体平台，让 8080 可以创建“资料源工作台专员”、派发任务，并由 8003 页面里的专属适配器执行动作。

## 已完成的平台侧能力

- 已新增 `fill-agent-workbench` 动作清单：`data/manifests/fill-agent-workbench.json`。
- 已新增运行态适配器：`static/targets/fill-agent-workbench-adapter.js`。
- 已新增 8080 到网页端的命令队列：
  - `GET /api/site-commands?site_id=fill-agent-workbench&user_id=...`
  - `POST /api/site-commands/{command_id}/complete`
- 已增强 SDK：`static/sdk/agent-sdk.js` 支持 `controlMode: "poll"`，可以轮询领取控制台派发的命令。
- 已保持安全边界：所有命令仍必须匹配动作清单，高风险动作仍必须由用户确认。
- 已修复控制台派发逻辑：任务使用当前选中专员实例的 `operator` 作为 `user_id`，网页端默认用 `demo-user` 轮询。
- 已新增浏览器桥接降级：当旧 8080 进程没有 `/api/agent-instances` 接口时，8080 前端会用 `/api/conversations` 规划动作，再通过 `postMessage` 把动作发给 8003 适配器执行。

## 运行态适配器

适配器地址：

```text
http://127.0.0.1:8080/targets/fill-agent-workbench-adapter.js
```

该脚本会：

- 暴露 `window.FillAgentWorkbenchAdapter`。
- 加载 `http://127.0.0.1:8080/sdk/agent-sdk.js`。
- 以 `site_id = fill-agent-workbench` 注册“资料源工作台专员”。
- 使用 `demo-user` 轮询 8080 控制台命令。
- 通过 8003 的同源业务 API 和页面 DOM 完成动作。

如果要临时测试，不改 8003 文件，可以在 8003 页面控制台执行：

```javascript
const script = document.createElement("script");
script.src = "http://127.0.0.1:8080/targets/fill-agent-workbench-adapter.js";
document.head.appendChild(script);
```

适配器加载后也会监听来自 `http://127.0.0.1:8080` 的桥接命令。旧 8080 后端缺少命令队列接口时，可以在 8080 控制台里启动“资料源工作台专员”，前端会自动打开 8003 窗口并尝试注入脚本；若浏览器阻止跨源 `javascript:` 注入，就使用上面的控制台脚本手动加载。

如果要持久接入，优先运行安装脚本：

```powershell
cd 'C:\Users\lichuang\Documents\New project'
& 'C:\Users\lichuang\miniconda3\envs\agent\python.exe' scripts\install_8003_adapter.py
```

脚本会修改 `E:\LLZ\code_for_llz\fill_agent\app\static\workbench\index.html`，先备份原文件，再插入：

```html
<script src="http://127.0.0.1:8080/targets/fill-agent-workbench-adapter.js"></script>
```

重复运行脚本不会重复插入。当前会话无法直接写入该外部目录时，需要在宿主机终端运行上述命令。

## 旧源码适配器补丁

已生成过一个针对 `frontend/src/App.tsx` 的源码级补丁：

```powershell
git -C 'E:\LLZ\code_for_llz\fill_agent' apply --ignore-space-change --whitespace=nowarn 'C:\Users\lichuang\Documents\New project\runtime\fill-agent-workbench-adapter.patch'
```

但当前目标项目的 `frontend/src/App.tsx` 已缺失，且 Git 历史中的版本不是本次读取到的 6000 行工作区版本，因此不建议继续使用这个源码补丁，除非先恢复正确源码。

## 适配器动作

- `describePage`：返回当前页面、用户、资料集、资料文件、模板、填表任务和能力清单。
- `openHome`：返回资料集首页。
- `openChatWorkspace`：打开资料问答工作区。
- `openFillWorkspace`：打开填表工作区。
- `openGuideWorkspace`：打开资料整理工作区。
- `createNotebook`：创建资料集。
- `createNotebookWithMaterial`：创建资料集并把文本资料上传为文档。
- `askCurrentNotebook`：基于当前资料集提问。
- `generateGuide`：生成资料导读。
- `generateFaq`：生成资料问答集。
- `generateMindMap`：生成资料脑图。
- `startFillTask`：用户确认后启动填表草稿生成。
- `applyFillResult`：用户确认后写入填表结果。
- `openMobileUpload`：打开手机扫码上传入口。

## 测试步骤

1. 持久注入 8003 adapter：

```powershell
cd 'C:\Users\lichuang\Documents\New project'
& 'C:\Users\lichuang\miniconda3\envs\agent\python.exe' scripts\install_8003_adapter.py
```

2. 启动 8080 平台：

```powershell
cd 'C:\Users\lichuang\Documents\New project'
.\scripts\start_8080_agentscope.ps1
```

3. 确认 8003 首页已加载 adapter：

```powershell
(Invoke-WebRequest -UseBasicParsing 'http://127.0.0.1:8003/').Content.Contains('fill-agent-workbench-adapter.js')
```

4. 自动验证 8080 派发到 8003 执行回传：

```powershell
cd 'C:\Users\lichuang\Documents\New project'
& 'C:\Users\lichuang\miniconda3\envs\agent\python.exe' scripts\verify_8003_control_flow.py
```

验证脚本会：

- 检查 8080 是否注册 `fill-agent-workbench`。
- 检查 8003 首页是否加载 adapter。
- 自动打开一个无头 Chrome 或 Edge 页面访问 8003。
- 从 8080 创建“资料源工作台专员”实例。
- 派发“打开资料整理”任务。
- 等待 8003 页面 SDK 领取命令、执行动作并回传结果。
- 只读取 `/api/task-runs`，不会调用 `/api/site-commands` 消费网页命令。

如果你已经手动打开了 `http://127.0.0.1:8003/` 并保持登录态，可以改用：

```powershell
& 'C:\Users\lichuang\miniconda3\envs\agent\python.exe' scripts\verify_8003_control_flow.py --no-browser
```

5. 临时接入 8003 页面：

在 `http://127.0.0.1:8003/` 的浏览器控制台执行：

```javascript
const script = document.createElement("script");
script.src = "http://127.0.0.1:8080/targets/fill-agent-workbench-adapter.js";
document.head.appendChild(script);
```

6. 或者手工持久接入 8003 页面：

在 `app/static/workbench/index.html` 的 `</body>` 前加入适配器脚本标签。

7. 打开 `http://127.0.0.1:8080/`：

- 在智能体社区里确认存在“资料源工作台专员”。
- 在网站专员控制台启动该专员，操作人保持 `demo-user`，或在 8003 localStorage 中设置同名控制用户。
- 派发任务，例如“打开资料整理”或“看看当前工作台状态”。
- 8003 页面应领取命令并执行，8080 任务记录应更新为完成或失败。

## 8000 用自然语言向 8003 传入资料

新增了一个 8000 发起页面：

```powershell
cd 'C:\Users\lichuang\Documents\New project'
.\scripts\start_8000_transfer.ps1
```

打开：

```text
http://127.0.0.1:8000/
```

日常使用方式是在 8000 页面输入一句自然语言，例如：

```text
帮我在 8003 新建一个资料集，资料集名称是 8000客户资料，文档名是 客户访谈.txt，资料内容是：客户A关注交付周期，客户B关注售后服务。
```

点击“按这句话执行”后，页面会先识别出资料集名称、文档名称和资料内容，再通过 8080 把任务派发给 8003 专员。高级设置默认不用填写，只在调试端口或检查识别结果时使用。

使用前需要：

- 8080 用当前代码重启，确保加载最新 `fill-agent-workbench-adapter.js` 和动作清单。
- 8003 页面已打开并登录，且已通过 `scripts\install_8003_adapter.py` 持久加载 adapter。
- 8000 页面里的操作人默认和 adapter 一致，都是 `demo-user`。

8000 页面提交自然语言任务后会：

1. 调用 8080 创建 `fill-agent-workbench` 网站专员实例。
2. 向该实例派发 `创建资料集并传入资料` 任务。
3. 从自然语言中识别 `资料集名称`、`文档名称`、`资料内容`，并作为 `visible_fields` 传给 8080。
4. 8080 选择动作 `create_notebook_with_material`。
5. 8003 adapter 领取命令，调用 8003 登录态接口创建资料集。
6. 8003 adapter 把资料内容打成 `.txt` 文件并上传到新资料集。
7. 8003 adapter 尝试索引上传后的文档，并把结果回传给 8080。

下面的命令行脚本只用于开发验证，不是日常操作入口：

```powershell
cd 'C:\Users\lichuang\Documents\New project'
& 'C:\Users\lichuang\miniconda3\envs\agent\python.exe' scripts\verify_8003_material_transfer.py
```

如果你已经手动打开了 8003 页面，可以使用：

```powershell
& 'C:\Users\lichuang\miniconda3\envs\agent\python.exe' scripts\verify_8003_material_transfer.py --no-browser
```

旧 8080 进程临时验证：

- 已通过 `POST /api/sites` 动态注册 `fill-agent-workbench`。
- 已通过 `POST /api/conversations` 验证“打开资料整理”会规划为 `open_guide_workspace`，执行目标为 `FillAgentWorkbenchAdapter.openGuideWorkspace`。

## 风险点

- 当前运行中的 `http://127.0.0.1:8080/` 是旧进程，缺少 `/api/agent-instances` 和 `/api/site-commands`；浏览器桥接降级可以临时控制，完整后端队列仍需停止 PID `100752` 后用当前代码重启。
- 8003 静态 HTML 是同步盘重解析文件，当前会话无法直接写入；可以手动注入脚本或授权写入。
- 目标项目 `frontend/src/App.tsx` 当前缺失，不能直接重新构建前端。
- 该接入方式依赖 8003 页面保持打开和登录态；页面关闭时无法领取命令。
- 浏览器安全策略不允许脚本替用户选择本地文件，上传动作只能打开上传入口或生成扫码上传会话。
- 命令队列当前为 8080 进程内存态，重启后会丢失；生产版本应持久化。
