param([string]$Upstream = $env:TAR1090_PREVIEW_UPSTREAM)
$ErrorActionPreference = 'Stop'
$pidFile = Join-Path $PSScriptRoot '.preview.pid'
if (Test-Path $pidFile) {
    $previewProcess = Get-CimInstance Win32_Process -Filter "ProcessId = $([int](Get-Content $pidFile))" -ErrorAction SilentlyContinue
    if ($previewProcess -and $previewProcess.Name -eq 'node.exe' -and $previewProcess.CommandLine.Contains((Join-Path $PSScriptRoot 'preview-server.mjs'))) {
        Write-Output 'Preview already running: http://127.0.0.1:5190/?interface=modern'
        exit
    }
}
$nodePath = (Get-Command node).Source
if ([string]::IsNullOrWhiteSpace($Upstream)) { throw 'Pass -Upstream with an existing tar1090 base URL, or set TAR1090_PREVIEW_UPSTREAM.' }
$previousUpstream = $env:TAR1090_PREVIEW_UPSTREAM
$env:TAR1090_PREVIEW_UPSTREAM = $Upstream
try {
$previewProcess = Start-Process -FilePath $nodePath -ArgumentList ('"' + (Join-Path $PSScriptRoot 'preview-server.mjs') + '"') -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $PSScriptRoot '.preview.stdout.log') -RedirectStandardError (Join-Path $PSScriptRoot '.preview.stderr.log')
} finally { $env:TAR1090_PREVIEW_UPSTREAM = $previousUpstream }
$previewProcess.Id | Set-Content $pidFile
Write-Output 'Preview: http://127.0.0.1:5190/?interface=modern'
