from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


DEFAULT_PERMISSIONS = [
    "fill_agent.read",
    "fill_agent.navigate",
    "fill_agent.write",
    "fill_agent.ask",
    "fill_agent.organize",
    "fill_agent.fill",
    "fill_agent.apply",
    "fill_agent.upload",
]


def request_json(method: str, url: str, body: dict | None = None) -> object:
    data = None
    headers = {"Content-Type": "application/json"}
    if body is not None:
        data = json.dumps(body, ensure_ascii=False).encode("utf-8")
    request = Request(url, data=data, method=method, headers=headers)
    try:
        with urlopen(request, timeout=10) as response:
            raw = response.read().decode("utf-8")
    except HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"{method} {url} failed: {exc.code} {detail}") from exc
    except URLError as exc:
        raise RuntimeError(f"{method} {url} failed: {exc.reason}") from exc
    return json.loads(raw or "null")


def request_text(url: str) -> str:
    try:
        with urlopen(url, timeout=10) as response:
            return response.read().decode("utf-8", errors="replace")
    except URLError as exc:
        raise RuntimeError(f"GET {url} failed: {exc.reason}") from exc


def find_chrome() -> str:
    candidates = [
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    ]
    for item in candidates:
        if Path(item).exists():
            return item
    for name in ["chrome", "msedge", "chromium"]:
        found = shutil.which(name)
        if found:
            return found
    raise RuntimeError("未找到 Chrome 或 Edge，无法自动打开 8003 页面")


def open_headless_browser(url: str) -> tuple[subprocess.Popen, tempfile.TemporaryDirectory]:
    profile = tempfile.TemporaryDirectory(prefix="site-agent-browser-")
    chrome = find_chrome()
    process = subprocess.Popen(
        [
            chrome,
            "--headless=new",
            "--disable-gpu",
            "--no-first-run",
            f"--user-data-dir={profile.name}",
            url,
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    time.sleep(4)
    return process, profile


def verify(backend_url: str, target_url: str, objective: str, open_browser: bool) -> dict:
    sites = request_json("GET", f"{backend_url}/api/sites")
    site_ids = {item["site_id"] for item in sites}  # type: ignore[index]
    if "fill-agent-workbench" not in site_ids:
        raise RuntimeError("8080 未注册 fill-agent-workbench")

    html = request_text(target_url)
    if "fill-agent-workbench-adapter.js" not in html:
        raise RuntimeError("8003 首页未加载 fill-agent-workbench-adapter.js")

    browser = None
    profile = None
    if open_browser:
        browser, profile = open_headless_browser(target_url)

    try:
        instance = request_json(
            "POST",
            f"{backend_url}/api/agent-instances",
            {
                "site_id": "fill-agent-workbench",
                "operator": "demo-user",
                "control_mode": "sdk",
                "current_page": "/",
            },
        )
        instance_id = instance["instance_id"]  # type: ignore[index]
        run = request_json(
            "POST",
            f"{backend_url}/api/agent-instances/{instance_id}/tasks",
            {
                "objective": objective,
                "user_id": "demo-user",
                "page_context": {
                    "url": target_url,
                    "title": "资料源智能工作台",
                    "path": "/",
                    "visible_fields": {},
                    "permissions": DEFAULT_PERMISSIONS,
                },
            },
        )
        run_id = run["run_id"]  # type: ignore[index]

        deadline = time.time() + 30
        latest = run
        while time.time() < deadline:
            runs = request_json("GET", f"{backend_url}/api/task-runs?instance_id={instance_id}")
            latest = next(
                item for item in runs  # type: ignore[union-attr]
                if item["run_id"] == run_id
            )
            if latest["status"] in {"completed", "failed", "cancelled"}:
                break
            time.sleep(1)

        return {
            "instance_id": instance_id,
            "run_id": run_id,
            "status": latest["status"],
            "action_id": latest.get("result", {}).get("action", {}).get("action_id"),
            "execution_result": latest.get("result", {}).get("execution_result", {}),
        }
    finally:
        if browser is not None:
            browser.terminate()
            try:
                browser.wait(timeout=5)
            except subprocess.TimeoutExpired:
                browser.kill()
        if profile is not None:
            profile.cleanup()


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify 8080 dispatch -> 8003 execution callback.")
    parser.add_argument("--backend-url", default="http://127.0.0.1:8080")
    parser.add_argument("--target-url", default="http://127.0.0.1:8003/")
    parser.add_argument("--objective", default="打开资料整理")
    parser.add_argument(
        "--no-browser",
        action="store_true",
        help="不自动打开浏览器，要求你已经手动打开 8003 页面",
    )
    args = parser.parse_args()

    try:
        result = verify(
            backend_url=args.backend_url.rstrip("/"),
            target_url=args.target_url,
            objective=args.objective,
            open_browser=not args.no_browser,
        )
    except Exception as exc:
        print(f"验证失败：{exc}", file=sys.stderr)
        return 1

    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if result["status"] == "completed" else 1


if __name__ == "__main__":
    raise SystemExit(main())
