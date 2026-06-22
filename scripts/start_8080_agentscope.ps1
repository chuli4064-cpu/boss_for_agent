$ErrorActionPreference = "Stop"

$Root = Resolve-Path (Join-Path $PSScriptRoot "..")
$Python = "C:\Users\lichuang\miniconda3\envs\agent\python.exe"

$env:AGENT_MODEL_PROVIDER = "agentscope"
Set-Location $Root
& $Python backend\app.py --host 127.0.0.1 --port 8080
