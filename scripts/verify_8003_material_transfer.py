from __future__ import annotations

import argparse
import json
import sys
import time

from verify_8003_control_flow import (
    DEFAULT_PERMISSIONS,
    open_headless_browser,
    request_json,
    request_text,
)


def verify_material_transfer(
    backend_url: str,
    target_url: str,
    notebook_name: str,
    document_name: str,
    content: str,
    open_browser: bool,
) -> dict:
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
                "objective": "创建资料集并传入资料",
                "user_id": "demo-user",
                "page_context": {
                    "url": target_url,
                    "title": "资料源智能工作台",
                    "path": "/",
                    "visible_fields": {
                        "name": notebook_name,
                        "document_name": document_name,
                        "content": content,
                    },
                    "permissions": DEFAULT_PERMISSIONS,
                },
            },
        )
        run_id = run["run_id"]  # type: ignore[index]

        deadline = time.time() + 60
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
            except Exception:
                browser.kill()
        if profile is not None:
            profile.cleanup()


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify creating a notebook and uploading text material into 8003.")
    parser.add_argument("--backend-url", default="http://127.0.0.1:8080")
    parser.add_argument("--target-url", default="http://127.0.0.1:8003/")
    parser.add_argument("--notebook-name", default=f"8000传入资料集-{int(time.time())}")
    parser.add_argument("--document-name", default="8000传入资料.txt")
    parser.add_argument("--content", default="这是从 8000 发起，经 8080 派发，由 8003 页面写入资料集的测试资料。")
    parser.add_argument(
        "--no-browser",
        action="store_true",
        help="不自动打开浏览器，要求你已经手动打开 8003 页面",
    )
    args = parser.parse_args()

    try:
        result = verify_material_transfer(
            backend_url=args.backend_url.rstrip("/"),
            target_url=args.target_url,
            notebook_name=args.notebook_name,
            document_name=args.document_name,
            content=args.content,
            open_browser=not args.no_browser,
        )
    except Exception as exc:
        print(f"验证失败：{exc}", file=sys.stderr)
        return 1

    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if result["status"] == "completed" else 1


if __name__ == "__main__":
    raise SystemExit(main())
