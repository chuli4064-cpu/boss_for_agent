from __future__ import annotations

import argparse
import functools
import json
import os
import re
import subprocess
import sys
import tempfile
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urljoin

from verify_8003_control_flow import request_json, request_text


ROOT_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT_DIR))


OBJECTIVE = (
    "请资料源专员在8003新建资料集，资料集名称是客户资料，文档名是访谈.txt，"
    "资料内容是：客户关注交付周期。然后让人事任务台专员为李雷创建跟进待办。"
)


def wait_run(backend_url: str, instance_id: str, run_id: str, timeout: int = 45) -> dict:
    deadline = time.time() + timeout
    latest: dict | None = None
    while time.time() < deadline:
        runs = request_json("GET", f"{backend_url}/api/task-runs?instance_id={instance_id}")
        latest = next((item for item in runs if item["run_id"] == run_id), None)  # type: ignore[union-attr]
        if latest and latest["status"] in {"completed", "failed", "cancelled"}:
            return latest
        time.sleep(1)
    return {
        **(latest or {"run_id": run_id, "instance_id": instance_id}),
        "status": "timeout",
        "result": {
            **((latest or {}).get("result", {})),
            "message": "等待目标网页领取命令超时",
        },
    }


def verify_loaded(backend_url: str, boss_url: str, hr_url: str, boss_api_url: str = "") -> dict:
    sites = request_json("GET", f"{backend_url}/api/sites")
    by_site = {item["site_id"]: item for item in sites}  # type: ignore[index]
    if by_site.get("fill-agent-workbench", {}).get("version") != "0.2.0":
        raise RuntimeError("8080 尚未加载 fill-agent-workbench 0.2.0，请重启 8080")
    if by_site.get("hr-task-portal", {}).get("status") != "enabled":
        raise RuntimeError("8080 尚未加载 enabled 的 hr-task-portal，请重启 8080")

    verify_v12_backend_apis(backend_url)

    boss_html = request_text(boss_url)
    if "Agent Dispatch Center v32" not in boss_html:
        raise RuntimeError("8000 尚未加载 Agent Dispatch Center v32，请重新构建并重启 8000")
    boss_bundle = boss_html
    for asset_path in re.findall(r'src="(\./assets/[^"]+\.js)"', boss_html):
        boss_bundle += "\n" + request_text(urljoin(boss_url, asset_path))
    required_console_sections = [
        "Dashboard",
        "多智能体协同调度平台",
        "Agent Hub",
        "Runs",
        "运行中心",
        "Agent 资产池",
        "平台运行概况",
        "编排中心",
        "Run Trace",
        "权限管理",
        "知识中心",
        "数据库接入中心",
        "新增连接",
        "SQL 查询",
    ]
    missing_sections = [section for section in required_console_sections if section not in boss_bundle]
    if missing_sections:
        raise RuntimeError(f"8000 Agent Dispatch Center 缺少模块：{', '.join(missing_sections)}")
    if boss_api_url:
        verify_v31_node_apis(boss_api_url.rstrip("/"))

    hr_html = request_text(hr_url)
    if "hr-task-portal-adapter.js" not in hr_html:
        raise RuntimeError("8004 页面未加载 hr-task-portal-adapter.js")

    plan = request_json(
        "POST",
        f"{backend_url}/api/boss/plan",
        {
            "objective": OBJECTIVE,
            "urls": {
                "fill-agent-workbench": "http://127.0.0.1:8003/",
                "hr-task-portal": hr_url,
            },
        },
    )
    site_order = [item["site_id"] for item in plan["assignments"]]  # type: ignore[index]
    if site_order != ["fill-agent-workbench", "hr-task-portal"]:
        raise RuntimeError(f"老板计划站点顺序不正确：{site_order}")
    if not plan["handoffs"]:  # type: ignore[index]
        raise RuntimeError("老板计划缺少专员交接消息")
    return plan  # type: ignore[return-value]


def verify_v31_node_apis(boss_api_url: str) -> None:
    dashboard = request_json("GET", f"{boss_api_url}/api/dashboard/summary")
    for field in ["total_runs", "metric_cards", "system_status", "quick_actions"]:
        if field not in dashboard:
            raise RuntimeError(f"v31 8000 /api/dashboard/summary 缺少字段：{field}")

    agents = request_json("GET", f"{boss_api_url}/api/agents")
    if not isinstance(agents, list) or not agents:
        raise RuntimeError("v31 8000 /api/agents 未返回 Agent 列表")

    runs = request_json("GET", f"{boss_api_url}/api/runs")
    if not isinstance(runs, list) or not runs:
        raise RuntimeError("v31 8000 /api/runs 未返回运行列表")
    first_run_id = runs[0].get("id", "")  # type: ignore[index]
    if not first_run_id:
        raise RuntimeError("v31 8000 /api/runs 返回项缺少 id")
    steps = request_json("GET", f"{boss_api_url}/api/runs/{first_run_id}/steps")
    if not isinstance(steps, list):
        raise RuntimeError("v31 8000 /api/runs/{runId}/steps 未返回步骤列表")

    database_stats = request_json("GET", f"{boss_api_url}/api/database/stats")
    for field in ["totalConnections", "onlineConnections", "totalTables", "todayQueries", "errorConnections"]:
        if field not in database_stats:
            raise RuntimeError(f"v31 8000 /api/database/stats 缺少字段：{field}")


def verify_v12_backend_apis(backend_url: str) -> None:
    runs = request_json("GET", f"{backend_url}/api/runs?limit=5")
    if not isinstance(runs, list):
        raise RuntimeError("v12 /api/runs 未返回运行列表")

    dashboard = request_json("GET", f"{backend_url}/api/dashboard/summary")
    required_dashboard_fields = [
        "enabled_sites",
        "active_agents",
        "running_tasks",
        "success_rate",
        "avg_duration_ms",
        "cost_total",
        "token_total",
        "metric_cards",
        "agent_statuses",
        "resource_usage",
        "task_trend",
        "quick_actions",
    ]
    missing_dashboard_fields = [
        field for field in required_dashboard_fields
        if field not in dashboard
    ]
    if missing_dashboard_fields:
        raise RuntimeError(f"v12 Dashboard 摘要缺少字段：{', '.join(missing_dashboard_fields)}")
    if dashboard["cost_total"] is not None or dashboard["token_total"] is not None:
        raise RuntimeError("v12 Dashboard 摘要不应伪造成本或 token 数据")
    if not any(item.get("title") == "待执行任务" for item in dashboard.get("metric_cards", [])):  # type: ignore[union-attr]
        raise RuntimeError("v20 /api/dashboard/summary 未返回首页指标卡")
    if not dashboard.get("task_trend", {}).get("values"):  # type: ignore[union-attr]
        raise RuntimeError("v20 /api/dashboard/summary 未返回任务趋势")

    tools = request_json("GET", f"{backend_url}/api/tools?site_id=hr-task-portal")
    if not any(item.get("action_id") == "create_onboarding_task" for item in tools):  # type: ignore[union-attr]
        raise RuntimeError("v12 /api/tools 未返回 hr-task-portal 动作清单")
    permissions = request_json("GET", f"{backend_url}/api/permissions")
    if not any(item.get("id") == "super_admin" for item in permissions.get("roles", [])):  # type: ignore[union-attr]
        raise RuntimeError("v19 /api/permissions 未返回 super_admin 角色")
    if not any(item.get("id") == "audit_log_delete" for item in permissions.get("permissions", [])):  # type: ignore[union-attr]
        raise RuntimeError("v19 /api/permissions 未返回审计日志删除权限")
    knowledge = request_json("GET", f"{backend_url}/api/knowledge")
    if not any(item.get("name") == "企业介绍手册.pdf" for item in knowledge.get("documents", [])):  # type: ignore[union-attr]
        raise RuntimeError("v18 /api/knowledge 未返回知识中心文档")
    if not any(item.get("name") == "全部资料" for item in knowledge.get("folders", [])):  # type: ignore[union-attr]
        raise RuntimeError("v18 /api/knowledge 未返回知识中心文件夹")
    database_stats = request_json("GET", f"{backend_url}/api/database/stats")
    for field in ["totalConnections", "onlineConnections", "totalTables", "todayQueries", "errorConnections"]:
        if field not in database_stats:
            raise RuntimeError(f"v24 /api/database/stats 缺少字段：{field}")
    database_connections = request_json("GET", f"{backend_url}/api/database/connections")
    if not isinstance(database_connections, list):
        raise RuntimeError("v24 /api/database/connections 未返回连接列表")
    database_bindings = request_json("GET", f"{backend_url}/api/database/agent-bindings")
    if not any(item.get("agentId") == "agent_analysis" for item in database_bindings):  # type: ignore[union-attr]
        raise RuntimeError("v24 /api/database/agent-bindings 未返回默认 Agent 授权配置")

    if not runs:
        return
    first_run = runs[0]  # type: ignore[index]
    run_id = first_run.get("run_id", "")
    detail = request_json("GET", f"{backend_url}/api/runs/{run_id}")
    if detail.get("run_id") != run_id:  # type: ignore[union-attr]
        raise RuntimeError("v12 /api/runs/{run_id} 未返回正确运行详情")
    trace = request_json("GET", f"{backend_url}/api/runs/{run_id}/trace")
    if "timeline" not in trace or "tool_invocations" not in trace:  # type: ignore[operator]
        raise RuntimeError("v12 /api/runs/{run_id}/trace 缺少追踪字段")


def dispatch_plan(backend_url: str, plan: dict) -> dict:
    instances: dict[str, dict] = {}
    runs: dict[str, dict] = {}
    for assignment in plan["assignments"]:
        instance = request_json(
            "POST",
            f"{backend_url}/api/agent-instances",
            {
                "site_id": assignment["site_id"],
                "operator": "demo-user",
                "control_mode": "sdk",
                "current_page": assignment["page_context"].get("path", "/"),
            },
        )
        instances[assignment["assignment_id"]] = instance  # type: ignore[assignment]

    for assignment in plan["assignments"]:
        for handoff in plan["handoffs"]:
            if handoff["to_assignment_id"] != assignment["assignment_id"]:
                continue
            from_run = runs.get(handoff["from_assignment_id"], {})
            request_json(
                "POST",
                f"{backend_url}/api/agent-messages",
                {
                    "from_instance_id": instances[handoff["from_assignment_id"]]["instance_id"],
                    "from_site_id": handoff["from_site_id"],
                    "to_instance_id": instances[handoff["to_assignment_id"]]["instance_id"],
                    "to_site_id": handoff["to_site_id"],
                    "channel": handoff["channel"],
                    "content": handoff["content"],
                    "payload": {
                        **handoff["payload"],
                        "upstream_run_id": from_run.get("run_id", ""),
                        "upstream_status": from_run.get("status", ""),
                        "upstream_execution_result": from_run.get("result", {}).get("execution_result", {}),
                    },
                },
            )

        instance = instances[assignment["assignment_id"]]
        run = request_json(
            "POST",
            f"{backend_url}/api/agent-instances/{instance['instance_id']}/tasks",
            {
                "objective": assignment["objective"],
                "user_id": "demo-user",
                "page_context": assignment["page_context"],
            },
        )
        latest = wait_run(backend_url, instance["instance_id"], run["run_id"])  # type: ignore[index]
        runs[assignment["assignment_id"]] = latest
        if latest["status"] != "completed":
            break

    messages = request_json("GET", f"{backend_url}/api/agent-messages?site_id=hr-task-portal")
    return {
        "instances": instances,
        "runs": runs,
        "messages": messages,
    }


class QuietStaticHandler(SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: object) -> None:
        return


def start_static_server(port: int, directory: Path) -> ThreadingHTTPServer:
    handler = functools.partial(QuietStaticHandler, directory=str(directory))
    server = bind_server(port, handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server


def start_backend_server(port: int) -> ThreadingHTTPServer:
    os.environ["AGENT_MODEL_PROVIDER"] = "agentscope"
    from backend.app import AgentPlatformHandler

    server = bind_server(port, AgentPlatformHandler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server


def bind_server(port: int, handler: type[SimpleHTTPRequestHandler]) -> ThreadingHTTPServer:
    try:
        return ThreadingHTTPServer(("127.0.0.1", port), handler)
    except OSError:
        if port == 0:
            raise
        return ThreadingHTTPServer(("127.0.0.1", 0), handler)


def start_self_contained_stack() -> dict[str, object]:
    backend = start_backend_server(0)
    boss = start_static_server(0, ROOT_DIR / "static" / "boss-console")
    hr = start_static_server(0, ROOT_DIR / "static" / "hr-task-portal")
    return {
        "servers": [backend, boss, hr],
        "backend_url": server_url(backend),
        "boss_url": server_url(boss) + "/",
        "hr_url": server_url(hr) + "/",
    }


def server_url(server: ThreadingHTTPServer) -> str:
    host, port = server.server_address[:2]
    return f"http://{host}:{port}"




def open_polling_browser(url: str) -> tuple[subprocess.Popen, tempfile.TemporaryDirectory]:
    errors: list[str] = []
    for browser in polling_browser_candidates():
        profile = tempfile.TemporaryDirectory(
            prefix="site-agent-polling-browser-",
            ignore_cleanup_errors=True,
        )
        process = subprocess.Popen(
            [
                browser,
                "--headless=new",
                "--disable-gpu",
                "--no-sandbox",
                "--no-first-run",
                "--disable-crash-reporter",
                "--disable-breakpad",
                "--disable-background-timer-throttling",
                "--disable-renderer-backgrounding",
                "--disable-backgrounding-occluded-windows",
                "--disable-features=CalculateNativeWinOcclusion",
                "--remote-debugging-port=9222",
                f"--user-data-dir={profile.name}",
                url,
            ],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        time.sleep(6)
        if process.poll() is None:
            return process, profile
        errors.append(f"{browser} exited with {process.returncode}")
        profile.cleanup()
    raise RuntimeError("无头浏览器启动失败：" + "；".join(errors))


def polling_browser_candidates() -> list[str]:
    candidates = [
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    ]
    return [item for item in candidates if Path(item).exists()]


def stop_servers(servers: list[ThreadingHTTPServer]) -> None:
    for server in servers:
        server.shutdown()
        server.server_close()


def hr_smoke_dispatch(backend_url: str, hr_url: str) -> dict:
    browser, profile = open_polling_browser(hr_url)
    try:
        fill_instance = request_json(
            "POST",
            f"{backend_url}/api/agent-instances",
            {
                "site_id": "fill-agent-workbench",
                "operator": "demo-user",
                "control_mode": "sdk",
                "current_page": "/",
            },
        )
        hr_instance = request_json(
            "POST",
            f"{backend_url}/api/agent-instances",
            {
                "site_id": "hr-task-portal",
                "operator": "demo-user",
                "control_mode": "sdk",
                "current_page": "/",
            },
        )
        message = request_json(
            "POST",
            f"{backend_url}/api/agent-messages",
            {
                "from_instance_id": fill_instance["instance_id"],  # type: ignore[index]
                "from_site_id": "fill-agent-workbench",
                "to_instance_id": hr_instance["instance_id"],  # type: ignore[index]
                "to_site_id": "hr-task-portal",
                "channel": "material_packet",
                "content": "资料源工作台专员已准备测试资料包，请人事任务台专员创建跟进待办。",
                "payload": {
                    "notebook_name": "自包含验证资料集",
                    "document_name": "验证资料.txt",
                    "employee_name": "李雷",
                    "task_title": "跟进自包含验证资料",
                    "content": "这是自包含验证脚本传给人事专员的资料摘要。",
                },
            },
        )
        run = request_json(
            "POST",
            f"{backend_url}/api/agent-instances/{hr_instance['instance_id']}/tasks",  # type: ignore[index]
            {
                "objective": "创建人事待办",
                "user_id": "demo-user",
                "page_context": {
                    "url": hr_url,
                    "title": "人事任务台",
                    "path": "/",
                    "visible_fields": {
                        "employee_name": "李雷",
                        "task_title": "跟进自包含验证资料",
                        "source_material": "这是自包含验证脚本传给人事专员的资料摘要。",
                    },
                    "permissions": ["hr_task.read", "hr_task.write", "hr_task.announce"],
                },
            },
        )
        latest = wait_run(
            backend_url,
            hr_instance["instance_id"],  # type: ignore[index]
            run["run_id"],  # type: ignore[index]
            timeout=45,
        )
        debug: dict[str, object] = {
            "audit_tail": request_json("GET", f"{backend_url}/api/audit?limit=20"),
        }
        if latest["status"] == "timeout":
            debug["commands_after_timeout"] = request_json(
                "GET",
                f"{backend_url}/api/site-commands?site_id=hr-task-portal&user_id=demo-user",
            )
        return {
            "message": message,
            "run": latest,
            "debug": debug,
        }
    finally:
        browser.terminate()
        try:
            browser.wait(timeout=5)
        except Exception:
            browser.kill()
        profile.cleanup()


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify 8000 Boss Agent -> 8003/8004 employee agents.")
    parser.add_argument("--backend-url", default="http://127.0.0.1:8080")
    parser.add_argument("--boss-url", default="http://127.0.0.1:8000/")
    parser.add_argument("--boss-api-url", default="")
    parser.add_argument("--hr-url", default="http://127.0.0.1:8004/")
    parser.add_argument(
        "--dispatch",
        action="store_true",
        help="真实派发任务，要求 8003 和 8004 页面已打开并加载 adapter",
    )
    parser.add_argument(
        "--self-contained",
        action="store_true",
        help="在当前进程使用临时端口启动 8080、8000、8004 对应服务，用于隔离验证前后端",
    )
    parser.add_argument(
        "--hr-smoke",
        action="store_true",
        help="打开 8004 无头浏览器，真实派发人事待办命令并等待回传",
    )
    parser.add_argument(
        "--open-8003-browser",
        action="store_true",
        help="配合 --dispatch 时额外打开 8003 无头浏览器；若 8003 需要登录态，请不要使用",
    )
    args = parser.parse_args()
    backend_url = args.backend_url.rstrip("/")
    servers: list[ThreadingHTTPServer] = []
    opened_8003 = None
    opened_8003_profile = None
    opened_hr = None
    opened_hr_profile = None

    try:
        if args.self_contained:
            stack = start_self_contained_stack()
            servers = stack["servers"]  # type: ignore[assignment]
            backend_url = str(stack["backend_url"])
            args.boss_url = str(stack["boss_url"])
            args.hr_url = str(stack["hr_url"])
            time.sleep(2)
        plan = verify_loaded(backend_url, args.boss_url, args.hr_url, args.boss_api_url)
        result = {
            "status": "loaded",
            "plan_summary": plan["summary"],
            "assignments": [item["site_id"] for item in plan["assignments"]],
            "handoff_count": len(plan["handoffs"]),
            "framework_status": plan["framework_status"],
        }
        if args.hr_smoke:
            result["hr_smoke"] = hr_smoke_dispatch(backend_url, args.hr_url)
            result["status"] = (
                "completed"
                if result["hr_smoke"]["run"]["status"] == "completed"
                else "incomplete"
            )
        if args.dispatch:
            opened_hr, opened_hr_profile = open_polling_browser(args.hr_url)
            if args.open_8003_browser:
                opened_8003, opened_8003_profile = open_polling_browser("http://127.0.0.1:8003/")
            result["dispatch"] = dispatch_plan(backend_url, plan)
            statuses = [item["status"] for item in result["dispatch"]["runs"].values()]
            result["status"] = "completed" if statuses and all(item == "completed" for item in statuses) else "incomplete"
    except Exception as exc:
        print(f"验证失败：{exc}", file=sys.stderr)
        return 1
    finally:
        if opened_8003 is not None:
            opened_8003.terminate()
            try:
                opened_8003.wait(timeout=5)
            except Exception:
                opened_8003.kill()
        if opened_8003_profile is not None:
            opened_8003_profile.cleanup()
        if opened_hr is not None:
            opened_hr.terminate()
            try:
                opened_hr.wait(timeout=5)
            except Exception:
                opened_hr.kill()
        if opened_hr_profile is not None:
            opened_hr_profile.cleanup()
        if servers:
            stop_servers(servers)

    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if result["status"] in {"loaded", "completed"} else 1


if __name__ == "__main__":
    raise SystemExit(main())
