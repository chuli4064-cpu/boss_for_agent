(function () {
  const PLATFORM_BASE = "http://127.0.0.1:8080";
  const SITE_ID = "fill-agent-workbench";
  const CONTROL_USER_KEY = "fill-agent-workbench.control-user";
  const LAST_TASK_KEY = "fill-agent-workbench.last-task-id";
  const DEFAULT_CONTROL_USER = "demo-user";
  const PERMISSIONS = [
    "fill_agent.read",
    "fill_agent.navigate",
    "fill_agent.write",
    "fill_agent.ask",
    "fill_agent.organize",
    "fill_agent.fill",
    "fill_agent.apply",
    "fill_agent.upload"
  ];

  function result(status, message, extra) {
    return Object.assign({status, message}, extra || {});
  }

  async function apiFetch(path, options) {
    const response = await fetch(path, {credentials: "same-origin", ...(options || {})});
    if (!response.ok) {
      const text = await response.text();
      throw new Error(readError(text, response.statusText));
    }
    return response.json();
  }

  function readError(raw, fallback) {
    try {
      const body = JSON.parse(raw);
      return body.detail || body.error || fallback;
    } catch {
      return raw || fallback;
    }
  }

  async function readUser() {
    try {
      const data = await apiFetch("/api/auth/me");
      return data.user || null;
    } catch {
      return null;
    }
  }

  async function readNotebooks() {
    try {
      const data = await apiFetch("/api/notebooks");
      return data.notebooks || [];
    } catch {
      return [];
    }
  }

  async function readForms() {
    try {
      const data = await apiFetch("/api/forms/documents");
      return data.documents || [];
    } catch {
      return [];
    }
  }

  async function readDocuments(notebookId) {
    if (!notebookId) {
      return [];
    }
    try {
      const data = await apiFetch(`/api/notebooks/${notebookId}/documents`);
      return data.documents || [];
    } catch {
      return [];
    }
  }

  function currentNotebookFrom(notebooks) {
    return notebooks[0] || null;
  }

  function visibleButtons() {
    return Array.from(document.querySelectorAll("button, a"))
      .map((item) => item.textContent.trim())
      .filter(Boolean)
      .slice(0, 80);
  }

  function visibleInputs() {
    return Array.from(document.querySelectorAll("input, textarea, select"))
      .filter((item) => item.type !== "password" && item.type !== "hidden" && item.type !== "file")
      .map((item) => ({
        name: item.name || item.id || item.placeholder || "",
        value: item.value || ""
      }))
      .filter((item) => item.name)
      .slice(0, 60);
  }

  function clickByText(candidates) {
    const controls = Array.from(document.querySelectorAll("button, a"));
    for (const candidate of candidates) {
      const target = controls.find((item) => item.textContent.trim().includes(candidate) || item.title?.includes(candidate));
      if (target) {
        target.click();
        return true;
      }
    }
    return false;
  }

  async function describePage() {
    const [user, notebooks, forms] = await Promise.all([readUser(), readNotebooks(), readForms()]);
    const notebook = currentNotebookFrom(notebooks);
    const documents = await readDocuments(notebook?.id);
    return result("ok", "已读取资料源工作台运行态信息。", {
      url: window.location.href,
      title: document.title,
      user: user ? {id: user.id, username: user.username, role: user.role} : null,
      current_notebook: notebook
        ? {
          id: notebook.id,
          name: notebook.name,
          document_count: notebook.document_count,
          indexed_count: notebook.indexed_count
        }
        : null,
      notebook_count: notebooks.length,
      documents: {
        total: documents.length,
        indexed: documents.filter((item) => item.status === "indexed").length,
        failed: documents.filter((item) => item.status === "failed").length
      },
      form_count: forms.length,
      current_form: forms[0] ? {id: forms[0].id, name: forms[0].source_name, status: forms[0].status} : null,
      visible_buttons: visibleButtons(),
      visible_inputs: visibleInputs(),
      capabilities: [
        "读取当前登录态、资料集、文件、模板和可见页面结构",
        "打开资料集首页、资料问答、资料整理和填表工作区",
        "创建资料集",
        "基于当前资料集提问",
        "生成资料导读、问答集和脑图",
        "启动填表草稿生成",
        "打开手机扫码上传入口"
      ],
      limits: ["不能替用户选择本地文件；页面未登录时只能读取公开 DOM，无法调用业务接口。"]
    });
  }

  function openHome() {
    clickByText(["新建/切换", "返回资料集首页", "资料集首页"]);
    return result("ok", "已尝试打开资料集首页。");
  }

  async function openWorkspace(tabText, tabName) {
    if (!clickByText([tabText])) {
      clickByText(["打开", "进入", "新建/切换"]);
      window.setTimeout(() => clickByText([tabText]), 250);
    }
    return result("ok", `已尝试打开${tabText}工作区。`, {active_tab: tabName});
  }

  async function createNotebook(inputs) {
    const name = String(inputs?.name || inputs?.notebook_name || "").trim();
    if (!name) {
      return result("needs_input", "请提供资料集名称。");
    }
    const notebook = await apiFetch("/api/notebooks", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({name})
    });
    return result("ok", `已创建资料集：${notebook.name || name}`, {notebook_id: notebook.id});
  }

  function safeFilename(name) {
    const value = String(name || "资料.txt").trim() || "资料.txt";
    const cleaned = value.replace(/[\\/:*?"<>|]+/g, "_");
    return /\.[a-z0-9]+$/i.test(cleaned) ? cleaned : `${cleaned}.txt`;
  }

  async function uploadTextToNotebook(notebookId, documentName, content) {
    const form = new FormData();
    const blob = new Blob([content], {type: "text/plain;charset=utf-8"});
    form.append("files", blob, safeFilename(documentName));
    const data = await apiFetch(`/api/notebooks/${notebookId}/documents/upload`, {
      method: "POST",
      body: form
    });
    const documents = data.documents || [];
    const indexed = [];
    const index_errors = [];
    for (const documentItem of documents) {
      try {
        const indexResult = await apiFetch(`/api/documents/${documentItem.id}/index`, {method: "POST"});
        indexed.push(indexResult.document_id || documentItem.id);
      } catch (error) {
        index_errors.push({
          document_id: documentItem.id,
          message: error.message || "索引失败"
        });
      }
    }
    return {documents, indexed, index_errors};
  }

  async function createNotebookWithMaterial(inputs) {
    const name = String(inputs?.name || inputs?.notebook_name || "").trim();
    const content = String(inputs?.content || inputs?.material || inputs?.text || "").trim();
    const documentName = String(inputs?.document_name || inputs?.file_name || `${name || "资料集"}资料.txt`).trim();
    if (!name) {
      return result("needs_input", "请提供资料集名称。");
    }
    if (!content) {
      return result("needs_input", "请提供要传入资料集的资料内容。");
    }

    const notebook = await apiFetch("/api/notebooks", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({name})
    });
    const upload = await uploadTextToNotebook(notebook.id, documentName, content);
    await openWorkspace("资料整理", "guide");
    return result("ok", `已创建资料集并传入资料：${notebook.name || name}`, {
      notebook_id: notebook.id,
      notebook_name: notebook.name || name,
      document_count: upload.documents.length,
      document_ids: upload.documents.map((item) => item.id),
      indexed_document_ids: upload.indexed,
      index_errors: upload.index_errors,
      active_tab: "guide"
    });
  }

  async function askCurrentNotebook(inputs) {
    const question = String(inputs?.question || "").trim();
    if (!question) {
      return result("needs_input", "请提供要询问当前资料集的问题。");
    }
    const notebook = currentNotebookFrom(await readNotebooks());
    if (!notebook) {
      return result("needs_input", "请先创建或选择资料集。");
    }
    await openWorkspace("对话", "chat");
    const data = await apiFetch(`/api/notebooks/${notebook.id}/ask`, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({
        message: question,
        conversation_id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        history: [],
        model_profile: "control_panel"
      })
    });
    return result("ok", "已完成当前资料集问答。", {
      notebook_id: notebook.id,
      answer: data.answer,
      source_count: (data.sources || []).length
    });
  }

  async function generateArtifact(type, inputs) {
    const notebook = currentNotebookFrom(await readNotebooks());
    if (!notebook) {
      return result("needs_input", "请先创建或选择资料集。");
    }
    await openWorkspace("资料整理", "guide");
    const data = await apiFetch(`/api/notebooks/${notebook.id}/artifacts/${type}/generate`, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({
        topic: String(inputs?.topic || "").trim(),
        model_profile: "control_panel"
      })
    });
    return result("ok", "资料整理产物已生成。", {
      notebook_id: notebook.id,
      artifact_id: data.id,
      artifact_type: type
    });
  }

  async function startFillTask() {
    const [notebooks, forms] = await Promise.all([readNotebooks(), readForms()]);
    const notebook = currentNotebookFrom(notebooks);
    const form = forms[0] || null;
    if (!notebook) {
      return result("needs_input", "请先创建或选择资料集。");
    }
    if (!form) {
      return result("needs_input", "请先上传或选择目标表单模板。");
    }
    await openWorkspace("填表", "fill");
    const data = await apiFetch("/api/fill/tasks", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({
        notebook_id: notebook.id,
        document_id: form.id,
        conversation_id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        model_profile: "control_panel"
      })
    });
    window.localStorage.setItem(LAST_TASK_KEY, data.task_id);
    return result("ok", "已启动填表草稿生成。", {
      task_id: data.task_id,
      notebook_id: notebook.id,
      form_id: form.id
    });
  }

  async function applyFillResult() {
    const taskId = window.localStorage.getItem(LAST_TASK_KEY);
    if (!taskId) {
      return result("needs_input", "当前没有由网站专员启动的填表任务。");
    }
    const data = await apiFetch(`/api/fill/tasks/${taskId}/apply`, {method: "POST"});
    return result("ok", data.message || "已尝试写入填表结果。", {
      task_id: taskId,
      total_replacements: data.total_replacements
    });
  }

  async function openMobileUpload() {
    const notebook = currentNotebookFrom(await readNotebooks());
    if (!notebook) {
      return result("needs_input", "请先创建或选择资料集。");
    }
    const data = await apiFetch(`/api/notebooks/${notebook.id}/mobile-upload-sessions`, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({public_base_url: window.location.origin})
    });
    return result("ok", "已生成手机扫码上传入口。", {
      notebook_id: notebook.id,
      upload_url: data.upload_url,
      token: data.token
    });
  }

  function loadScript(src) {
    if (document.querySelector(`script[src="${src}"]`)) {
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.addEventListener("load", resolve, {once: true});
      script.addEventListener("error", () => reject(new Error(`脚本加载失败：${src}`)), {once: true});
      document.head.appendChild(script);
    });
  }

  function registerSdk() {
    if (window.FillAgentWorkbenchRuntimeAgent || !window.SiteAgentSDK) {
      return;
    }
    const controlUser = window.localStorage.getItem(CONTROL_USER_KEY) || DEFAULT_CONTROL_USER;
    window.FillAgentWorkbenchRuntimeAgent = window.SiteAgentSDK.registerAgent({
      apiBase: PLATFORM_BASE,
      siteId: SITE_ID,
      name: "资料源工作台专员",
      userId: controlUser,
      permissions: PERMISSIONS,
      controlMode: "poll",
      pollIntervalMs: 2000
    });
  }

  window.FillAgentWorkbenchAdapter = {
    describePage,
    openHome,
    openChatWorkspace: () => openWorkspace("对话", "chat"),
    openFillWorkspace: () => openWorkspace("填表", "fill"),
    openGuideWorkspace: () => openWorkspace("资料整理", "guide"),
    createNotebook,
    createNotebookWithMaterial,
    askCurrentNotebook,
    generateGuide: (inputs) => generateArtifact("guide", inputs),
    generateFaq: (inputs) => generateArtifact("faq", inputs),
    generateMindMap: (inputs) => generateArtifact("mind_map", inputs),
    startFillTask,
    applyFillResult,
    openMobileUpload
  };

  async function executeActionRequest(payload) {
    if (!payload || payload.type !== "action_request") {
      return result("failed", "收到的命令不是动作请求。");
    }
    if (payload.requires_confirm && !window.confirm(payload.confirm_text || `确认执行 ${payload.action?.description || "关键动作"}？`)) {
      return result("cancelled", "用户取消关键操作。");
    }
    const target = payload.action?.executor?.target || "";
    const callable = target.split(".").reduce((value, key) => value && value[key], window);
    if (typeof callable !== "function") {
      return result("failed", `页面函数不存在：${target}`);
    }
    return callable(payload.inputs || {});
  }

  window.addEventListener("message", async (event) => {
    if (event.origin !== PLATFORM_BASE) {
      return;
    }
    const message = event.data || {};
    if (message.source !== "fill-agent-control" || message.type !== "action_request") {
      return;
    }
    let payload = result("failed", "命令未执行。");
    try {
      payload = await executeActionRequest(message.payload);
    } catch (error) {
      payload = result("failed", error.message || "命令执行失败。");
    }
    event.source?.postMessage({
      source: "fill-agent-workbench",
      type: "action_result",
      command_id: message.command_id,
      payload
    }, event.origin);
  });

  window.opener?.postMessage({
    source: "fill-agent-workbench",
    type: "ready",
    site_id: SITE_ID,
    message: "资料源工作台专员已连接。"
  }, PLATFORM_BASE);

  loadScript(`${PLATFORM_BASE}/sdk/agent-sdk.js`)
    .then(registerSdk)
    .catch((error) => console.warn(error));
})();
