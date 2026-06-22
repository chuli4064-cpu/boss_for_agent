$ErrorActionPreference = "Stop"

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
        Write-Host "Stopping listener on ${Port}: PID ${processId} ($($process.ProcessName))"
        Stop-Process -Id $processId -Force
    }
}

foreach ($port in @(8080, 8000, 8004)) {
    Stop-PortListener -Port $port
}

Write-Host "Boss demo stack stopped. Port 8003 was not touched."
