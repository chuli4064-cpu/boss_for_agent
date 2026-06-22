(function () {
  const apiBase = "http://127.0.0.1:8080";
  const sdkUrl = `${apiBase}/sdk/agent-sdk.js`;
  const permissions = ["hr_task.read", "hr_task.write", "hr_task.announce"];

  function loadSdk() {
    if (window.SiteAgentSDK) {
      register();
      return;
    }
    const script = document.createElement("script");
    script.src = sdkUrl;
    script.onload = register;
    document.head.appendChild(script);
  }

  function app() {
    if (!window.HRTaskPortalApp) {
      throw new Error("HRTaskPortalApp 尚未初始化");
    }
    return window.HRTaskPortalApp;
  }

  function summarizeState(state) {
    const openTasks = state.tasks.filter((task) => task.status !== "done");
    const doneTasks = state.tasks.filter((task) => task.status === "done");
    return {
      status: "ok",
      message: `当前有 ${openTasks.length} 条进行中人事待办，${doneTasks.length} 条已完成待办，${state.notices.length} 条公告。`,
      open_task_count: openTasks.length,
      done_task_count: doneTasks.length,
      notice_count: state.notices.length,
      latest_task: state.tasks[0] || null
    };
  }

  function describeDesk() {
    return summarizeState(app().getState());
  }

  function createOnboardingTask(inputs) {
    return app().createTask({
      employee_name: inputs.employee_name || "待分配员工",
      task_title: inputs.task_title || "跟进上游资料",
      source_material: inputs.source_material || "上游专员未提供资料摘要"
    });
  }

  function publishNotice(inputs) {
    return app().publishNotice({
      notice_title: inputs.notice_title || "人事通知",
      notice_body: inputs.notice_body || "无公告正文"
    });
  }

  function markLatestTaskDone() {
    return app().markLatestTaskDone();
  }

  function register() {
    if (!window.SiteAgentSDK || window.__hrTaskPortalAgentRegistered) {
      return;
    }
    window.__hrTaskPortalAgentRegistered = true;
    window.SiteAgentSDK.registerAgent({
      apiBase,
      siteId: "hr-task-portal",
      name: "人事任务台专员",
      userId: localStorage.getItem("site-agent-user") || "demo-user",
      permissions,
      controlMode: "poll",
      pollIntervalMs: 1200
    });
    fetch(`${apiBase}/api/events`, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({
        event_type: "agent_ready",
        payload: {
          site_id: "hr-task-portal",
          user_id: localStorage.getItem("site-agent-user") || "demo-user",
          page_url: window.location.href
        }
      })
    }).catch(() => {});
    window.parent?.postMessage(
      {
        source: "hr-task-portal",
        type: "ready",
        message: "人事任务台专员已连接 8080。"
      },
      "*"
    );
  }

  window.HRTaskPortalAdapter = {
    describeDesk,
    createOnboardingTask,
    publishNotice,
    markLatestTaskDone
  };

  loadSdk();
})();
