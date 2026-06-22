const siteList = document.querySelector("#site-list");
const auditList = document.querySelector("#audit-list");
const actionList = document.querySelector("#action-list");
const resultPanel = document.querySelector("#expense-result");
const registerForm = document.querySelector("#register-site-form");
const registerResult = document.querySelector("#register-result");
const agentSiteSelect = document.querySelector("#agent-site-select");
const launchAgentForm = document.querySelector("#launch-agent-form");
const dispatchTaskForm = document.querySelector("#dispatch-task-form");
const activeInstanceInput = document.querySelector("#active-instance");
const instanceList = document.querySelector("#instance-list");
const runList = document.querySelector("#run-list");
const controlResult = document.querySelector("#control-result");
let selectedSiteId = "expense-system";
let activeInstanceId = "";
let sitesCache = [];
let instancesCache = [];
let localRunsCache = [];
let bridgeWindow = null;
let controlApiAvailable = true;

window.ExpenseDemo = {
  fillForm(inputs) {
    const amount = document.querySelector("#amount");
    const category = document.querySelector("#category");
    if (inputs.amount !== undefined && inputs.amount !== "") {
      amount.value = inputs.amount;
    }
    if (inputs.category) {
      category.value = inputs.category;
    }
    resultPanel.textContent = `已填入报销信息：${amount.value} 元，类型 ${category.value}。`;
    return {status: "ok", message: "已填写报销表单。"};
  },

  queryStatus() {
    resultPanel.textContent = "当前状态：草稿，最近一次审批通过率 92%，可继续提交。";
    return {status: "ok", message: "已查询报销状态。"};
  }
};

document.querySelector("#submit-button").addEventListener("click", () => {
  const amount = document.querySelector("#amount").value;
  const category = document.querySelector("#category").value;
  const invoice = document.querySelector("#invoice").value;
  if (!amount || !invoice) {
    resultPanel.textContent = "缺少报销金额或发票编号，请补充后再提交。";
    return;
  }
  resultPanel.textContent = `已提交 ${amount} 元 ${category} 报销单，发票编号 ${invoice}。`;
});

async function loadSites() {
  const response = await fetch("/api/sites");
  const sites = await response.json();
  sitesCache = sites;
  siteList.innerHTML = "";
  actionList.innerHTML = "";
  renderAgentSiteOptions(sites);

  sites.forEach((site) => {
    const card = document.createElement("article");
    card.className = "site-card";
    card.innerHTML = `
      <h3>${site.name}</h3>
      <div class="site-meta">
        <div>负责人：${site.owner}</div>
        <div>版本：${site.version}</div>
        <div>状态：${site.status === "enabled" ? "已启用" : "已停用"}</div>
      </div>
      <p>${site.description}</p>
      <div class="tag-row">${site.capabilities.map((item) => `<span class="tag">${item}</span>`).join("")}</div>
      <div class="site-card-actions">
        <button type="button" data-detail="${site.site_id}">查看动作</button>
        <button type="button" class="${site.status === "enabled" ? "danger-button" : ""}" data-status="${site.site_id}" data-next-status="${site.status === "enabled" ? "disabled" : "enabled"}">
          ${site.status === "enabled" ? "停用" : "启用"}
        </button>
      </div>
    `;
    siteList.appendChild(card);

    if (site.site_id === selectedSiteId) {
      renderActions(site);
    }
  });
}

function renderAgentSiteOptions(sites) {
  const selected = agentSiteSelect.value;
  agentSiteSelect.innerHTML = sites
    .map((site) => `<option value="${site.site_id}" ${site.status !== "enabled" ? "disabled" : ""}>${site.name}（${site.status === "enabled" ? "已启用" : "已停用"}）</option>`)
    .join("");
  if (selected && sites.some((site) => site.site_id === selected && site.status === "enabled")) {
    agentSiteSelect.value = selected;
  } else if (sites.some((site) => site.site_id === "fill-agent-workbench" && site.status === "enabled")) {
    agentSiteSelect.value = "fill-agent-workbench";
  } else {
    const firstEnabled = sites.find((site) => site.status === "enabled");
    if (firstEnabled) {
      agentSiteSelect.value = firstEnabled.site_id;
    }
  }
}

function renderActions(site) {
  actionList.innerHTML = "";
  site.actions.forEach((action) => {
    const item = document.createElement("li");
    item.textContent = `${action.description} / 风险：${riskText(action.risk_level)} / 权限：${action.permission}`;
    actionList.appendChild(item);
  });
}

async function loadAudit() {
  const response = await fetch("/api/audit?limit=20");
  const entries = await response.json();
  auditList.innerHTML = "";

  if (entries.length === 0) {
    auditList.innerHTML = '<div class="audit-entry">暂无执行日志。</div>';
    return;
  }

  entries.forEach((entry) => {
    const item = document.createElement("div");
    item.className = "audit-entry";
    const actionId = entry.payload.action_id || entry.payload.action?.action_id || "-";
    item.innerHTML = `
      <strong>${entry.event_type}</strong>
      <span>${new Date(entry.created_at).toLocaleString()} / 动作：${actionId}</span>
    `;
    auditList.appendChild(item);
  });
}

function riskText(risk) {
  if (risk === "high") {
    return "高";
  }
  if (risk === "medium") {
    return "中";
  }
  return "低";
}

document.querySelector("#refresh-sites").addEventListener("click", loadSites);
document.querySelector("#refresh-audit").addEventListener("click", loadAudit);
document.querySelector("#refresh-instances").addEventListener("click", async () => {
  await loadInstances();
  await loadRuns();
});

siteList.addEventListener("click", async (event) => {
  const detailButton = event.target.closest("[data-detail]");
  if (detailButton) {
    selectedSiteId = detailButton.dataset.detail;
    const response = await fetch(`/api/sites/${selectedSiteId}`);
    renderActions(await response.json());
    return;
  }

  const statusButton = event.target.closest("[data-status]");
  if (!statusButton) {
    return;
  }
  const siteId = statusButton.dataset.status;
  const nextStatus = statusButton.dataset.nextStatus;
  await fetch(`/api/sites/${siteId}/status`, {
    method: "PATCH",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({status: nextStatus})
  });
  await loadSites();
  await loadAudit();
});

registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(registerForm);
  const siteId = String(form.get("site_id")).trim();
  const permissionPrefix = siteId.replaceAll("-", ".");
  const payload = {
    site_id: siteId,
    name: String(form.get("name")).trim(),
    base_urls: [String(form.get("base_url")).trim()],
    owner: String(form.get("owner")).trim(),
    status: "disabled",
    description: String(form.get("description")).trim() || "内部网站智能体",
    version: "0.1.0",
    capabilities: ["查询状态", "提交前确认"],
    actions: [
      {
        action_id: "query_status",
        page_match: "/",
        description: "查询状态",
        inputs: [],
        executor: {type: "function", target: "SiteAgentAdapter.queryStatus", operation: "call"},
        risk_level: "low",
        requires_confirm: false,
        permission: `${permissionPrefix}.read`,
        examples: ["查询状态"]
      },
      {
        action_id: "submit_form",
        page_match: "/",
        description: "提交表单",
        inputs: [],
        executor: {type: "selector", target: "#submit-button", operation: "click"},
        risk_level: "high",
        requires_confirm: true,
        permission: `${permissionPrefix}.submit`,
        examples: ["提交表单"]
      }
    ]
  };

  const response = await fetch("/api/sites", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify(payload)
  });
  const result = await response.json();
  if (!response.ok) {
    registerResult.textContent = `注册失败：${result.error}`;
    return;
  }
  registerResult.textContent = `已注册 ${result.name}，当前为停用状态。`;
  registerForm.reset();
  selectedSiteId = result.site_id;
  await loadSites();
  await loadAudit();
});

launchAgentForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(launchAgentForm);
  const response = await fetch("/api/agent-instances", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({
      site_id: String(form.get("site_id")),
      operator: String(form.get("operator") || "demo-user"),
      control_mode: "sdk",
      current_page: String(form.get("current_page") || "/")
    })
  });
  const result = await response.json();
  if (!response.ok) {
    if (String(form.get("site_id")) === "fill-agent-workbench") {
      const instance = createBridgeInstance(form);
      setActiveInstance(instance.instance_id);
      openBridgeWindow();
      controlResult.textContent = "已启动浏览器桥接专员。若 8003 未自动连接，请在 8003 控制台注入适配器脚本。";
      await loadInstances();
      await loadRuns();
      return;
    }
    controlResult.textContent = `启动失败：${result.error}`;
    return;
  }
  setActiveInstance(result.instance_id);
  controlResult.textContent = `已启动 ${result.site_name} 专员。`;
  await loadInstances();
  await loadAudit();
});

dispatchTaskForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!activeInstanceId) {
    controlResult.textContent = "请先启动或选择一个网站专员。";
    return;
  }
  const form = new FormData(dispatchTaskForm);
  const objective = String(form.get("objective") || "").trim();
  if (!objective) {
    controlResult.textContent = "任务目标不能为空。";
    return;
  }
  if (activeInstance()?.control_mode === "browser-bridge") {
    await dispatchBridgeTask(objective, String(form.get("permissions") || ""));
    dispatchTaskForm.reset();
    dispatchTaskForm.querySelector("input[name='permissions']").value = defaultPermissionsForActiveInstance();
    return;
  }
  const response = await fetch(`/api/agent-instances/${activeInstanceId}/tasks`, {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({
      objective,
      user_id: activeInstanceOperator(),
      page_context: buildControlPageContext(String(form.get("permissions") || ""))
    })
  });
  const result = await response.json();
  if (!response.ok) {
    controlResult.textContent = `派发失败：${result.error}`;
    return;
  }
  controlResult.textContent = runSummary(result);
  dispatchTaskForm.reset();
  dispatchTaskForm.querySelector("input[name='permissions']").value = defaultPermissionsForActiveInstance();
  await loadInstances();
  await loadRuns();
  await loadAudit();
});

instanceList.addEventListener("click", async (event) => {
  if (event.target.closest("[data-bridge-open]")) {
    openBridgeWindow();
    return;
  }

  const selectButton = event.target.closest("[data-instance-select]");
  if (selectButton) {
    setActiveInstance(selectButton.dataset.instanceSelect);
    await loadRuns();
    return;
  }

  const statusButton = event.target.closest("[data-instance-status]");
  if (!statusButton) {
    return;
  }
  const response = await fetch(`/api/agent-instances/${statusButton.dataset.instanceStatus}/status`, {
    method: "PATCH",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({status: statusButton.dataset.nextStatus})
  });
  const result = await response.json();
  if (!response.ok) {
    controlResult.textContent = `控制失败：${result.error}`;
    return;
  }
  controlResult.textContent = `${result.site_name} 专员状态已更新为 ${statusText(result.status)}。`;
  await loadInstances();
  await loadRuns();
  await loadAudit();
});

window.addEventListener("message", (event) => {
  if (event.origin !== "http://127.0.0.1:8003") {
    return;
  }
  const message = event.data || {};
  if (message.source !== "fill-agent-workbench") {
    return;
  }
  if (message.type === "ready") {
    controlResult.textContent = message.message || "资料源工作台专员已连接。";
    return;
  }
  if (message.type !== "action_result") {
    return;
  }
  const run = localRunsCache.find((item) => item.run_id === message.command_id);
  if (run) {
    run.status = message.payload?.status === "failed" ? "failed" : message.payload?.status === "cancelled" ? "cancelled" : "completed";
    run.result = {
      ...run.result,
      execution_result: message.payload
    };
  }
  const instance = activeInstance();
  if (instance?.control_mode === "browser-bridge") {
    instance.status = "idle";
  }
  controlResult.textContent = message.payload?.message || "8003 页面已回传执行结果。";
  renderInstances(instancesCache);
  renderRuns(activeInstanceId ? localRunsCache.filter((item) => item.instance_id === activeInstanceId) : localRunsCache);
});

async function loadInstances() {
  const response = await fetch("/api/agent-instances");
  if (!response.ok) {
    controlApiAvailable = false;
    instancesCache = instancesCache.filter((instance) => instance.control_mode === "browser-bridge");
    renderInstances(instancesCache);
    return;
  }
  const instances = await response.json();
  controlApiAvailable = true;
  instancesCache = instances;
  renderInstances(instances);
}

function renderInstances(instances) {
  if (instances.length === 0) {
    instanceList.innerHTML = '<div class="instance-item">暂无运行中的网站专员。</div>';
    return;
  }
  instanceList.innerHTML = instances.map((instance) => `
    <div class="instance-item">
      <strong>${instance.site_name}</strong>
      <div>实例：${shortId(instance.instance_id)} / 操作人：${instance.operator}</div>
      <div>当前任务：${instance.current_task || "待命"}</div>
      <span class="status-badge">${statusText(instance.status)}</span>
      <div class="instance-actions">
        <button type="button" data-instance-select="${instance.instance_id}">选择</button>
        ${instance.control_mode === "browser-bridge" ? '<button type="button" data-bridge-open="true">打开 8003</button>' : `
          <button type="button" data-instance-status="${instance.instance_id}" data-next-status="running">继续</button>
          <button type="button" data-instance-status="${instance.instance_id}" data-next-status="paused">暂停</button>
          <button type="button" data-instance-status="${instance.instance_id}" data-next-status="takeover">接管</button>
          <button type="button" class="danger-button" data-instance-status="${instance.instance_id}" data-next-status="stopped">终止</button>
        `}
      </div>
    </div>
  `).join("");
}

async function loadRuns() {
  if (!controlApiAvailable || activeInstance()?.control_mode === "browser-bridge") {
    renderRuns(activeInstanceId ? localRunsCache.filter((run) => run.instance_id === activeInstanceId) : localRunsCache);
    return;
  }
  const query = activeInstanceId ? `?instance_id=${activeInstanceId}` : "";
  const response = await fetch(`/api/task-runs${query}`);
  if (!response.ok) {
    renderRuns([]);
    return;
  }
  const runs = await response.json();
  renderRuns(runs);
}

function renderRuns(runs) {
  if (runs.length === 0) {
    runList.innerHTML = '<div class="run-item">暂无任务运行记录。</div>';
    return;
  }
  runList.innerHTML = runs.map((run) => `
    <div class="run-item">
      <strong>${run.objective}</strong>
      <div>运行：${shortId(run.run_id)} / 状态：${runStatusText(run.status)}</div>
      <div>${renderRunSteps(run.steps)}</div>
    </div>
  `).join("");
}

function setActiveInstance(instanceId) {
  activeInstanceId = instanceId;
  activeInstanceInput.value = instanceId ? shortId(instanceId) : "";
  dispatchTaskForm.querySelector("input[name='permissions']").value = defaultPermissionsForActiveInstance();
}

function activeInstance() {
  return instancesCache.find((instance) => instance.instance_id === activeInstanceId) || null;
}

function activeInstanceOperator() {
  return activeInstance()?.operator || "demo-user";
}

function defaultPermissionsForActiveInstance() {
  if (activeInstance()?.site_id === "fill-agent-workbench") {
    return "fill_agent.read,fill_agent.navigate,fill_agent.write,fill_agent.ask,fill_agent.organize,fill_agent.fill,fill_agent.apply,fill_agent.upload";
  }
  if (activeInstance()?.site_id === "hr-task-portal") {
    return "hr_task.read,hr_task.write,hr_task.announce";
  }
  return "expense.read,expense.edit,expense.submit";
}

function createBridgeInstance(form) {
  const siteId = String(form.get("site_id"));
  const site = sitesCache.find((item) => item.site_id === siteId);
  const instance = {
    instance_id: `bridge-${Date.now()}`,
    site_id: siteId,
    site_name: site?.name || siteId,
    operator: String(form.get("operator") || "demo-user"),
    control_mode: "browser-bridge",
    status: "idle",
    current_task: "",
    current_page: String(form.get("current_page") || "/"),
    active_run_id: null
  };
  instancesCache = [instance, ...instancesCache.filter((item) => item.instance_id !== instance.instance_id)];
  return instance;
}

function openBridgeWindow() {
  bridgeWindow = window.open("http://127.0.0.1:8003/", "fill-agent-workbench-agent");
  window.setTimeout(() => {
    tryInjectBridgeScript();
  }, 1600);
}

function tryInjectBridgeScript() {
  if (!bridgeWindow || bridgeWindow.closed) {
    return;
  }
  const code = `
    (() => {
      if (window.FillAgentWorkbenchAdapter) return;
      const script = document.createElement("script");
      script.src = "http://127.0.0.1:8080/targets/fill-agent-workbench-adapter.js";
      document.head.appendChild(script);
    })()
  `;
  try {
    bridgeWindow.location.href = `javascript:${encodeURIComponent(code)}`;
  } catch {
    controlResult.textContent = bridgeInjectionHelp();
  }
}

async function dispatchBridgeTask(objective, permissionText) {
  const instance = activeInstance();
  if (!instance) {
    controlResult.textContent = "请先启动浏览器桥接专员。";
    return;
  }
  if (!bridgeWindow || bridgeWindow.closed) {
    openBridgeWindow();
  }
  const response = await fetch("/api/conversations", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({
      site_id: instance.site_id,
      user_id: instance.operator,
      message: objective,
      page_context: buildControlPageContext(permissionText)
    })
  });
  const plan = await response.json();
  const run = {
    run_id: `bridge-run-${Date.now()}`,
    instance_id: instance.instance_id,
    site_id: instance.site_id,
    objective,
    status: plan.type === "action_request" ? "planned" : "failed",
    steps: plan.type === "action_request" ? [{
      description: plan.action.description,
      risk_level: plan.action.risk_level,
      requires_confirm: plan.requires_confirm
    }] : [],
    result: plan
  };
  localRunsCache = [run, ...localRunsCache];
  instance.current_task = objective;
  instance.status = "running";
  if (plan.type !== "action_request") {
    controlResult.textContent = plan.message || "任务没有匹配到动作。";
    renderInstances(instancesCache);
    renderRuns(localRunsCache);
    return;
  }
  bridgeWindow?.postMessage({
    source: "fill-agent-control",
    type: "action_request",
    command_id: run.run_id,
    payload: plan
  }, "http://127.0.0.1:8003");
  controlResult.textContent = `已通过浏览器桥接派发：${plan.action.description}。${bridgeInjectionHelp()}`;
  renderInstances(instancesCache);
  renderRuns(localRunsCache);
}

function bridgeInjectionHelp() {
  return "如 8003 未执行，请在 8003 控制台运行：const s=document.createElement('script');s.src='http://127.0.0.1:8080/targets/fill-agent-workbench-adapter.js';document.head.appendChild(s);";
}

function buildControlPageContext(permissionText) {
  const permissions = permissionText.split(",").map((item) => item.trim()).filter(Boolean);
  return {
    url: window.location.href,
    title: document.title,
    path: "/",
    visible_fields: {
      amount: document.querySelector("#amount")?.value || "",
      category: document.querySelector("#category")?.value || ""
    },
    permissions,
    business_object_id: document.querySelector("[data-business-object-id]")?.dataset.businessObjectId || null
  };
}

function runSummary(run) {
  if (run.status === "waiting_confirmation") {
    return "任务已规划，下一步是高风险动作，需要目标网页里的用户确认。";
  }
  if (run.status === "planned") {
    return "任务已规划，可以由目标网页 SDK 执行。";
  }
  if (run.status === "failed") {
    return run.result.message || "任务规划失败。";
  }
  return run.result.message || "任务已完成。";
}

function renderRunSteps(steps) {
  if (!steps.length) {
    return "无可执行步骤。";
  }
  return steps.map((step) => `${step.description}（${riskText(step.risk_level)}风险，${step.requires_confirm ? "需确认" : "无需确认"}）`).join("；");
}

function shortId(value) {
  return String(value || "").slice(0, 8);
}

function statusText(status) {
  const map = {
    idle: "待命",
    running: "运行中",
    paused: "已暂停",
    takeover: "人工接管",
    stopped: "已终止"
  };
  return map[status] || status;
}

function runStatusText(status) {
  const map = {
    planned: "已规划",
    waiting_confirmation: "等待确认",
    completed: "已完成",
    failed: "失败",
    cancelled: "已取消"
  };
  return map[status] || status;
}

SiteAgentSDK.registerAgent({
  apiBase: "",
  siteId: "expense-system",
  name: "报销系统助手",
  userId: "demo-user",
  permissions: ["expense.read", "expense.edit", "expense.submit"]
});

loadSites();
loadInstances();
loadRuns();
loadAudit();
