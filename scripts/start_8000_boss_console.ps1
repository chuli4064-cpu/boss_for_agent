$ErrorActionPreference = "Stop"

$Root = Resolve-Path (Join-Path $PSScriptRoot "..")
$Server = Join-Path $Root "server"
$NodeModules = Join-Path $Server "node_modules"

if (-not (Test-Path $NodeModules)) {
    throw "server\node_modules 不存在，请先执行：cd server; npm install"
}

Set-Location $Server
$env:PORT = "8000"
$env:SQLITE_DB_PATH = "./data/app.db"
$env:BOSS_CONSOLE_DIR = "../static/boss-console"
& npm.cmd run start
