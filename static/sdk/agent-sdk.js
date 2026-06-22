(function () {
  const SENSITIVE_TYPES = new Set(["password", "hidden", "file"]);
  const SENSITIVE_NAMES = ["password", "token", "secret", "credential"];

  function ensureSdkStyles() {
    if (document.querySelector("style[data-site-agent-sdk]")) {
      return;
    }
    const style = document.createElement("style");
    style.dataset.siteAgentSdk = "true";
    style.textContent = `
      .agent-widget-button {
        position: fixed;
        right: 16px;
        bottom: 16px;
        z-index: 2147483000;
        border: 0;
        border-radius: 999px;
        padding: 10px 14px;
        background: #111827;
        color: #fff;
        font: 14px/1.2 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        box-shadow: 0 10px 28px rgba(15, 23, 42, 0.2);
      }
      .agent-panel {
        position: fixed;
        right: 16px;
        bottom: 68px;
        z-index: 2147483000;
        display: none;
        width: min(360px, calc(100vw - 32px));
        max-height: min(560px, calc(100vh - 96px));
        overflow: hidden;
        border: 1px solid #d1d5db;
        border-radius: 10px;
        background: #fff;
        color: #111827;
        box-shadow: 0 18px 48px rgba(15, 23, 42, 0.22);
        font: 14px/1.45 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }
      .agent-panel[data-open="true"] {
        display: flex;
        flex-direction: column;
      }
      .agent-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 14px;
        border-bottom: 1px solid #e5e7eb;
      }
      .agent-header h2 {
        margin: 0;
        font-size: 15px;
      }
      .agent-close,
      .agent-form button,
      .confirm-actions button {
        border: 1px solid #d1d5db;
        border-radius: 8px;
        padding: 8px 10px;
        background: #f9fafb;
        color: #111827;
        font: inherit;
      }
      .agent-form button,
      .confirm-actions button[data-confirm] {
        border-color: #111827;
        background: #111827;
        color: #fff;
      }
      .agent-messages {
        display: flex;
        flex-direction: column;
        gap: 8px;
        overflow: auto;
        padding: 12px;
      }
      .agent-message {
        max-width: 86%;
        border-radius: 9px;
        padding: 8px 10px;
        white-space: pre-wrap;
      }
      .agent-message.assistant {
        align-self: flex-start;
        background: #f3f4f6;
      }
      .agent-message.user {
        align-self: flex-end;
        background: #111827;
        color: #fff;
      }
      .agent-form {
        display: flex;
        gap: 8px;
        padding: 12px;
        border-top: 1px solid #e5e7eb;
      }
      .agent-form input {
        min-width: 0;
        flex: 1;
        border: 1px solid #d1d5db;
        border-radius: 8px;
        padding: 8px 10px;
        font: inherit;
      }
      .confirm-overlay {
        position: fixed;
        inset: 0;
        z-index: 2147483001;
        display: none;
        align-items: center;
        justify-content: center;
        background: rgba(17, 24, 39, 0.46);
        padding: 18px;
      }
      .confirm-overlay[data-open="true"] {
        display: flex;
      }
      .confirm-box {
        width: min(360px, 100%);
        border-radius: 10px;
        background: #fff;
        padding: 18px;
        color: #111827;
        box-shadow: 0 18px 48px rgba(15, 23, 42, 0.28);
        font: 14px/1.45 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }
      .confirm-box h3 {
        margin: 0 0 8px;
        font-size: 16px;
      }
      .confirm-actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 14px;
      }
    `;
    document.head.appendChild(style);
  }

  class PageContextCollector {
    collect(extraPermissions) {
      const visibleFields = {};
      document.querySelectorAll("input, select, textarea").forEach((field) => {
        if (this.isSensitive(field) || !this.isVisible(field)) {
          return;
        }
        const key = field.name || field.id;
        if (!key) {
          return;
        }
        visibleFields[key] = field.value;
      });

      const businessObject = document.querySelector("[data-business-object-id]");
      return {
        url: window.location.href,
        title: document.title,
        path: window.location.pathname || "/",
        visible_fields: visibleFields,
        permissions: extraPermissions || [],
        business_object_id: businessObject
          ? businessObject.getAttribute("data-business-object-id")
          : null
      };
    }

    isSensitive(field) {
      const type = String(field.getAttribute("type") || "").toLowerCase();
      const name = String(field.name || field.id || "").toLowerCase();
      return SENSITIVE_TYPES.has(type) || SENSITIVE_NAMES.some((item) => name.includes(item));
    }

    isVisible(field) {
      const style = window.getComputedStyle(field);
      return style.display !== "none" && style.visibility !== "hidden";
    }
  }

  class EventReporter {
    constructor(apiBase) {
      this.apiBase = apiBase;
    }

    async report(eventType, payload) {
      try {
        await fetch(`${this.apiBase}/api/events`, {
          method: "POST",
          headers: {"Content-Type": "application/json"},
          body: JSON.stringify({event_type: eventType, payload})
        });
      } catch (error) {
        console.warn("Agent event report failed", error);
      }
    }
  }

  class ConfirmGuard {
    constructor() {
      this.overlay = document.createElement("div");
      this.overlay.className = "confirm-overlay";
      this.overlay.innerHTML = `
        <div class="confirm-box" role="dialog" aria-modal="true" aria-labelledby="agent-confirm-title">
          <h3 id="agent-confirm-title">确认关键操作</h3>
          <p data-confirm-text></p>
          <div class="confirm-actions">
            <button type="button" class="secondary-button" data-cancel>取消</button>
            <button type="button" data-confirm>确认执行</button>
          </div>
        </div>
      `;
      document.body.appendChild(this.overlay);
    }

    request(text, payload) {
      this.overlay.dataset.open = "true";
      this.overlay.querySelector("[data-confirm-text]").textContent = text;
      return new Promise((resolve) => {
        const close = (confirmed) => {
          this.overlay.dataset.open = "false";
          this.overlay.querySelector("[data-confirm]").removeEventListener("click", onConfirm);
          this.overlay.querySelector("[data-cancel]").removeEventListener("click", onCancel);
          resolve(confirmed);
        };
        const onConfirm = () => close(true);
        const onCancel = () => close(false);
        this.overlay.querySelector("[data-confirm]").addEventListener("click", onConfirm);
        this.overlay.querySelector("[data-cancel]").addEventListener("click", onCancel);
      });
    }
  }

  class ActionExecutor {
    async execute(response) {
      const action = response.action;
      const executor = action.executor;
      if (executor.type === "selector") {
        return this.executeSelector(executor, response.inputs);
      }
      if (executor.type === "function") {
        return this.executeFunction(executor, response.inputs);
      }
      if (executor.type === "scroll") {
        return this.executeScroll(executor);
      }
      throw new Error(`不支持的执行器类型：${executor.type}`);
    }

    async executeSelector(executor, inputs) {
      const target = document.querySelector(executor.target);
      if (!target) {
        throw new Error(`页面上找不到元素：${executor.target}`);
      }
      if (executor.operation === "input") {
        target.value = inputs.value || "";
        target.dispatchEvent(new Event("input", {bubbles: true}));
        return {status: "ok", message: "已输入字段"};
      }
      target.click();
      return {status: "ok", message: "已点击页面元素"};
    }

    async executeFunction(executor, inputs) {
      const callable = executor.target.split(".").reduce((value, key) => value && value[key], window);
      if (typeof callable !== "function") {
        throw new Error(`页面函数不存在：${executor.target}`);
      }
      const result = await callable(inputs || {});
      return result || {status: "ok", message: "页面函数已执行"};
    }

    async executeScroll(executor) {
      const target = document.querySelector(executor.target);
      if (!target) {
        throw new Error(`页面上找不到元素：${executor.target}`);
      }
      target.scrollIntoView({behavior: "smooth", block: "center"});
      return {status: "ok", message: "已滚动到目标区域"};
    }
  }

  class AgentWidget {
    constructor(config) {
      this.config = config;
      ensureSdkStyles();
      this.collector = new PageContextCollector();
      this.reporter = new EventReporter(config.apiBase || "");
      this.confirmGuard = new ConfirmGuard();
      this.executor = new ActionExecutor();
      this.commandPolling = false;
      this.commandTimer = null;
      this.mount();
      this.addAssistantMessage("我可以根据动作清单帮你操作当前内部网站。");
      if (config.controlMode === "poll") {
        this.startCommandPolling();
      }
    }

    mount() {
      this.button = document.createElement("button");
      this.button.className = "agent-widget-button";
      this.button.type = "button";
      this.button.textContent = "智能体助手";

      this.panel = document.createElement("section");
      this.panel.className = "agent-panel";
      this.panel.setAttribute("aria-label", "智能体助手");
      this.panel.innerHTML = `
        <div class="agent-header">
          <h2>${this.config.name || "网站助手"}</h2>
          <button type="button" class="agent-close" aria-label="关闭">关闭</button>
        </div>
        <div class="agent-messages" aria-live="polite"></div>
        <form class="agent-form">
          <input name="message" autocomplete="off" placeholder="例如：帮我提交这张报销单">
          <button type="submit">发送</button>
        </form>
      `;

      document.body.appendChild(this.button);
      document.body.appendChild(this.panel);

      this.button.addEventListener("click", () => this.toggle());
      this.panel.querySelector(".agent-close").addEventListener("click", () => this.close());
      this.panel.querySelector(".agent-form").addEventListener("submit", (event) => {
        event.preventDefault();
        const input = this.panel.querySelector("input[name='message']");
        const message = input.value.trim();
        if (!message) {
          return;
        }
        input.value = "";
        this.send(message);
      });
    }

    toggle() {
      const open = this.panel.dataset.open === "true";
      this.panel.dataset.open = open ? "false" : "true";
    }

    close() {
      this.panel.dataset.open = "false";
    }

    async send(message) {
      this.addMessage("user", message);
      try {
        const response = await fetch(`${this.config.apiBase || ""}/api/conversations`, {
          method: "POST",
          headers: {"Content-Type": "application/json"},
          body: JSON.stringify({
            site_id: this.config.siteId,
            user_id: this.config.userId || "current-user",
            message,
            page_context: this.collector.collect(this.config.permissions || [])
          })
        });
        const payload = await response.json();
        await this.handleResponse(payload);
      } catch (error) {
        this.addAssistantMessage(`执行失败：${error.message}`);
      }
    }

    async handleResponse(payload) {
      if (payload.type === "assistant_message") {
        this.addAssistantMessage(payload.message);
        return {status: payload.severity === "error" ? "failed" : "completed", message: payload.message};
      }
      if (payload.type !== "action_request") {
        this.addAssistantMessage("后端返回了无法识别的响应。");
        return {status: "failed", error: "无法识别的响应"};
      }

      if (payload.requires_confirm) {
        const confirmed = await this.confirmGuard.request(payload.confirm_text, {
          site_id: payload.site_id,
          action_id: payload.action.action_id,
          conversation_id: payload.conversation_id
        });
        if (!confirmed) {
          await this.reporter.report("action_cancelled", {
            site_id: payload.site_id,
            action_id: payload.action.action_id,
            conversation_id: payload.conversation_id
          });
          this.addAssistantMessage("已取消关键操作。");
          return {status: "cancelled", message: "用户取消关键操作"};
        }
        await this.confirmAction(payload);
      }

      const startedAt = performance.now();
      try {
        const result = await this.executor.execute(payload);
        const executionStatus = result && result.status === "needs_input" ? "failed" : "completed";
        await this.reporter.report("action_executed", {
          site_id: payload.site_id,
          action_id: payload.action.action_id,
          conversation_id: payload.conversation_id,
          confirmation_token: payload.confirmation_token || "",
          duration_ms: Math.round(performance.now() - startedAt),
          result
        });
        this.addAssistantMessage(result.message || `已执行：${payload.action.description}`);
        return {status: executionStatus, result};
      } catch (error) {
        await this.reporter.report("action_failed", {
          site_id: payload.site_id,
          action_id: payload.action.action_id,
          conversation_id: payload.conversation_id,
          error: error.message
        });
        this.addAssistantMessage(`动作执行失败：${error.message}`);
        return {status: "failed", error: error.message};
      }
    }

    startCommandPolling() {
      if (this.commandTimer) {
        return;
      }
      const interval = Math.max(Number(this.config.pollIntervalMs || 2000), 1000);
      const poll = () => {
        this.pollCommands().catch((error) => {
          console.warn("Agent command polling failed", error);
        });
      };
      this.commandTimer = window.setInterval(poll, interval);
      poll();
    }

    async pollCommands() {
      if (this.commandPolling) {
        return;
      }
      this.commandPolling = true;
      try {
        const query = new URLSearchParams({
          site_id: this.config.siteId,
          user_id: this.config.userId || "current-user",
          limit: "1"
        });
        if (this.config.agentInstanceId) {
          query.set("instance_id", this.config.agentInstanceId);
        }
        const response = await fetch(`${this.config.apiBase || ""}/api/site-commands?${query.toString()}`);
        if (!response.ok) {
          return;
        }
        const commands = await response.json();
        for (const command of commands) {
          await this.executeCommand(command);
        }
      } finally {
        this.commandPolling = false;
      }
    }

    async executeCommand(command) {
      let execution = {status: "failed", error: "命令未执行"};
      try {
        this.addAssistantMessage(`收到控制台任务：${command.payload?.action?.description || "执行页面动作"}`);
        execution = await this.handleResponse(command.payload);
      } catch (error) {
        execution = {status: "failed", error: error.message};
      }
      await fetch(`${this.config.apiBase || ""}/api/site-commands/${command.command_id}/complete`, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
          status: execution.status || "completed",
          result: execution
        })
      });
    }

    async confirmAction(payload) {
      const response = await fetch(`${this.config.apiBase || ""}/api/action-confirmations`, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
          site_id: payload.site_id,
          action_id: payload.action.action_id,
          conversation_id: payload.conversation_id,
          confirmation_token: payload.confirmation_token,
          user_id: this.config.userId || "current-user"
        })
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "确认关键操作失败");
      }
    }

    addAssistantMessage(text) {
      this.addMessage("assistant", text);
    }

    addMessage(role, text) {
      const item = document.createElement("div");
      item.className = `agent-message ${role}`;
      item.textContent = text;
      this.panel.querySelector(".agent-messages").appendChild(item);
      item.scrollIntoView({block: "end"});
    }
  }

  window.SiteAgentSDK = {
    registerAgent(config) {
      return new AgentWidget(config);
    },
    PageContextCollector,
    ActionExecutor,
    ConfirmGuard,
    EventReporter
  };
})();
