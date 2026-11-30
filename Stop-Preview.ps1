$ErrorActionPreference = 'Stop'
$pidFile = Join-Path $PSScriptRoot '.preview.pid'
if (Test-Path $pidFile) {
    $previewPid = [int](Get-Content $pidFile)
    $previewProcess = Get-CimInstance Win32_Process -Filter "ProcessId = $previewPid"
    if ($previewProcess -and $previewProcess.Name -eq 'node.exe' -and $previewProcess.CommandLine.Contains((Join-Path $PSScriptRoot 'preview-server.mjs'))) {
        Stop-Process -Id $previewPid
    }
    Remove-Item -LiteralPath $pidFile
}
