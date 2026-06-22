$ErrorActionPreference = "Stop"

$Root = Resolve-Path (Join-Path $PSScriptRoot "..")
$Python = "C:\Users\lichuang\miniconda3\envs\agent\python.exe"
$Directory = Join-Path $Root "static\hr-task-portal"

Set-Location $Root
& $Python -m http.server 8004 --bind 127.0.0.1 --directory $Directory
