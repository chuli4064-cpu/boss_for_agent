$ErrorActionPreference = "Stop"

$Root = Resolve-Path (Join-Path $PSScriptRoot "..")
$Pwsh = "C:\Program Files\PowerShell\7\pwsh.exe"
$Runtime = Join-Path $Root "runtime"
$PidFile = Join-Path $Runtime "boss-demo-pids.json"

New-Item -ItemType Directory -Force -Path $Runtime | Out-Null

function Stop-PortListener {
    param([int]$Port)

    $connections = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
    foreach ($connection in $connections) {
        $processId = [int]$connection.OwningProcess
        if ($processId -le 0) {
            continue
        }
        $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
        if (-not $process) {
            continue
        }
        Write-Host "Stopping existing listener on ${Port}: PID ${processId} ($($process.ProcessName))"
        Stop-Process -Id $processId -Force
    }
}

function Start-StackServer {
    param(
        [string]$Name,
        [string]$ScriptPath
    )

    $stdout = Join-Path $Runtime "boss-demo-${Name}.out.log"
    $stderr = Join-Path $Runtime "boss-demo-${Name}.err.log"
    $argumentList = "-NoLogo -NoProfile -ExecutionPolicy Bypass -File `"$ScriptPath`""
    $process = Start-Process `
        -FilePath $Pwsh `
        -ArgumentList $argumentList `
        -WorkingDirectory $Root `
        -WindowStyle Hidden `
        -RedirectStandardOutput $stdout `
        -RedirectStandardError $stderr `
        -PassThru
    return @{
        name = $Name
        pid = $process.Id
        script = $ScriptPath
        stdout = $stdout
        stderr = $stderr
    }
}

foreach ($port in @(8080, 8000, 8004)) {
    Stop-PortListener -Port $port
}

$servers = @(
    @{Name = "8080"; Script = (Join-Path $Root "scripts\start_8080_agentscope.ps1")},
    @{Name = "8000"; Script = (Join-Path $Root "scripts\start_8000_boss_console.ps1")},
    @{Name = "8004"; Script = (Join-Path $Root "scripts\start_8004_hr_portal.ps1")}
)

$started = @()
foreach ($server in $servers) {
    $started += Start-StackServer -Name $server.Name -ScriptPath $server.Script
    Start-Sleep -Seconds 1
}

$started | ConvertTo-Json -Depth 4 | Set-Content -Path $PidFile -Encoding UTF8
Start-Sleep -Seconds 4

Write-Host "Boss demo stack started."
Write-Host "8000 Boss console: http://127.0.0.1:8000/"
Write-Host "8080 Agent platform: http://127.0.0.1:8080/"
Write-Host "8004 HR task portal: http://127.0.0.1:8004/"
Write-Host "PID file: $PidFile"

& "C:\Users\lichuang\miniconda3\envs\agent\python.exe" (Join-Path $Root "scripts\verify_boss_multi_agent_flow.py") --boss-api-url "http://127.0.0.1:8000"
