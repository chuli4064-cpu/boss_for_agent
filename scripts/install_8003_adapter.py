from __future__ import annotations

import argparse
from datetime import datetime
from pathlib import Path


DEFAULT_INDEX = Path(
    r"E:\LLZ\code_for_llz\fill_agent\app\static\workbench\index.html",
)
DEFAULT_SCRIPT = "http://127.0.0.1:8080/targets/fill-agent-workbench-adapter.js"


def inject_adapter(index_path: Path, script_url: str) -> bool:
    html = index_path.read_text(encoding="utf-8")
    if script_url in html or "fill-agent-workbench-adapter.js" in html:
        return False

    script_tag = f'    <script src="{script_url}"></script>'
    marker = "    <title>资料源智能工作台</title>"
    if marker not in html:
        raise RuntimeError(f"未找到插入位置：{marker}")

    backup_path = index_path.with_suffix(
        index_path.suffix + f".bak-{datetime.now().strftime('%Y%m%d%H%M%S')}",
    )
    backup_path.write_text(html, encoding="utf-8")
    html = html.replace(marker, f"{marker}\n{script_tag}", 1)
    index_path.write_text(html, encoding="utf-8")
    return True


def main() -> int:
    parser = argparse.ArgumentParser(description="Install the 8003 site agent adapter.")
    parser.add_argument("--index", default=str(DEFAULT_INDEX))
    parser.add_argument("--script-url", default=DEFAULT_SCRIPT)
    args = parser.parse_args()

    index_path = Path(args.index)
    if not index_path.exists():
        raise FileNotFoundError(index_path)

    changed = inject_adapter(index_path, args.script_url)
    if changed:
        print(f"已注入 adapter：{index_path}")
    else:
        print(f"adapter 已存在，无需重复注入：{index_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
