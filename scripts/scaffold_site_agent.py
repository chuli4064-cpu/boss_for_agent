from __future__ import annotations

import argparse
import json
from pathlib import Path


def slug(value: str) -> str:
    return (
        value.strip()
        .lower()
        .replace(" ", "-")
        .replace("_", "-")
        .replace("/", "-")
    )


def build_manifest(args: argparse.Namespace) -> dict:
    site_id = slug(args.site_id)
    permission_prefix = site_id.replace("-", ".")
    return {
        "site_id": site_id,
        "name": args.name,
        "base_urls": [args.base_url],
        "owner": args.owner,
        "status": "disabled",
        "description": args.description,
        "version": "0.1.0",
        "capabilities": ["查询状态", "填写表单", "提交前确认"],
        "actions": [
            {
                "action_id": "query_status",
                "page_match": "/",
                "description": "查询状态",
                "inputs": [],
                "executor": {
                    "type": "function",
                    "target": "SiteAgentAdapter.queryStatus",
                    "operation": "call",
                },
                "risk_level": "low",
                "requires_confirm": False,
                "permission": f"{permission_prefix}.read",
                "examples": ["查询状态", "帮我看看当前状态"],
            },
            {
                "action_id": "submit_form",
                "page_match": "/",
                "description": "提交表单",
                "inputs": [],
                "executor": {
                    "type": "selector",
                    "target": "#submit-button",
                    "operation": "click",
                },
                "risk_level": "high",
                "requires_confirm": True,
                "permission": f"{permission_prefix}.submit",
                "examples": ["提交", "提交这个表单"],
            },
        ],
    }


def build_embed_snippet(site_id: str, name: str) -> str:
    return f"""<script src="/sdk/agent-sdk.js"></script>
<script>
  window.SiteAgentAdapter = {{
    queryStatus() {{
      return {{status: "ok", message: "已查询当前页面状态。"}};
    }}
  }};

  SiteAgentSDK.registerAgent({{
    apiBase: "",
    siteId: "{site_id}",
    name: "{name}",
    userId: "current-user",
    permissions: []
  }});
</script>
"""


def build_test_notes(site_id: str) -> str:
    return f"""# {site_id} 接入测试

1. 打开目标网站手机视口。
2. 确认右下角出现“智能体助手”。
3. 输入“查询状态”，应执行低风险查询动作。
4. 输入“提交这个表单”，必须先出现确认弹窗。
5. 取消确认后，不应执行提交动作。
6. 确认后，审计日志应出现 `action_confirmed` 和 `action_executed`。
"""


def main() -> int:
    parser = argparse.ArgumentParser(description="Scaffold a site agent integration package.")
    parser.add_argument("--site-id", required=True)
    parser.add_argument("--name", required=True)
    parser.add_argument("--base-url", required=True)
    parser.add_argument("--owner", required=True)
    parser.add_argument("--description", default="内部网站智能体")
    parser.add_argument("--output-dir", type=Path, required=True)
    args = parser.parse_args()

    site_id = slug(args.site_id)
    target = args.output_dir / site_id
    target.mkdir(parents=True, exist_ok=True)

    manifest = build_manifest(args)
    (target / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    (target / "embed-snippet.html").write_text(
        build_embed_snippet(site_id, args.name),
        encoding="utf-8",
    )
    (target / "test-notes.md").write_text(
        build_test_notes(site_id),
        encoding="utf-8",
    )
    print(target)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
