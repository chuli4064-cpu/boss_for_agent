from __future__ import annotations

import runpy
from pathlib import Path


ROOT_DIR = Path(__file__).resolve().parents[3]
runpy.run_path(str(ROOT_DIR / "scripts" / "scaffold_site_agent.py"), run_name="__main__")
