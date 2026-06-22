from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT_DIR))

from backend.agent_platform.registry import ActionRegistry, ManifestError
from backend.agent_platform.schemas import SiteAgent


def validate_file(path: Path) -> None:
    with path.open("r", encoding="utf-8") as handle:
        payload = json.load(handle)
    site = SiteAgent.from_dict(payload)
    ActionRegistry.validate_site(site)


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate a site agent action manifest.")
    parser.add_argument("manifest", type=Path, help="Path to a manifest JSON file")
    args = parser.parse_args()

    try:
        validate_file(args.manifest)
    except (KeyError, json.JSONDecodeError, ManifestError, TypeError) as exc:
        print(f"INVALID: {exc}", file=sys.stderr)
        return 1

    print(f"OK: {args.manifest}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
