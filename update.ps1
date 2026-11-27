# Builds Edulink Desktop and installs it for the current user (Start menu
# and desktop shortcuts come from the installer). Run update.bat (double-click) after any change.
$ErrorActionPreference = "Stop"
Set-Location -Path $PSScriptRoot

$appName    = "Edulink Desktop"

function Step($msg) { Write-Host ""; Write-Host "== $msg" -ForegroundColor Cyan }

# 1. Only reinstall packages when they're missing or package.json changed.
$stamp = Join-Path $PSScriptRoot "node_modules\.installed-stamp"
$needInstall = -not (Test-Path (Join-Path $PSScriptRoot "node_modules\@tauri-apps\cli")) -or
               -not (Test-Path $stamp) -or
               ((Get-Item "package.json").LastWriteTime -gt (Get-Item $stamp).LastWriteTime)
if ($needInstall) {
    Step "Installing packages (only needed this time)"
    npm install
    if ($LASTEXITCODE -ne 0) { throw "npm install failed" }
    New-Item -ItemType File -Force -Path $stamp | Out-Null
} else {
    Step "Packages already installed, skipping npm install"
}

# 2. Build the app and its installer. Windows only shows notifications
#    properly for installed apps, so we install it rather than copy the .exe.
Step "Building (the first build takes a few minutes, later ones are quicker)"
npx tauri build --bundles nsis
if ($LASTEXITCODE -ne 0) { throw "Build failed - see the errors above" }
$setup = Get-ChildItem (Join-Path $PSScriptRoot "src-tauri\target\release\bundle\nsis\*-setup.exe") |
         Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $setup) { throw "Build finished but the installer wasn't found" }

# 3. Close the running app (including the tray), then install silently.
Step "Installing"
Get-Process -Name "edulink-desktop", $appName -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Milliseconds 600
Start-Process -FilePath $setup.FullName -ArgumentList "/S" -Wait

# 4. Remove the old copy and shortcuts made by earlier versions of this script.
$oldDir = Join-Path $env:LOCALAPPDATA "Programs\EdulinkDesktop"
if (Test-Path $oldDir) { Remove-Item -Recurse -Force $oldDir -ErrorAction SilentlyContinue }
$desktopLnk = Join-Path ([Environment]::GetFolderPath("Desktop")) "$appName.lnk"
if (Test-Path $desktopLnk) {
    $target = (New-Object -ComObject WScript.Shell).CreateShortcut($desktopLnk).TargetPath
    if ($target -like "*Programs\EdulinkDesktop*") { Remove-Item -Force $desktopLnk }
}
$oldStart = Join-Path ([Environment]::GetFolderPath("Programs")) "$appName.lnk"
if (Test-Path $oldStart) {
    $target = (New-Object -ComObject WScript.Shell).CreateShortcut($oldStart).TargetPath
    if ($target -like "*Programs\EdulinkDesktop*") { Remove-Item -Force $oldStart }
}

# 5. Start it.
$installed = @(
    (Join-Path $env:LOCALAPPDATA "$appName\edulink-desktop.exe"),
    (Join-Path $env:LOCALAPPDATA "$appName\$appName.exe")
) | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $installed) {
    $installed = Get-ChildItem (Join-Path $env:LOCALAPPDATA $appName) -Filter *.exe -ErrorAction SilentlyContinue |
                 Where-Object { $_.Name -notlike "uninstall*" } | Select-Object -First 1 -ExpandProperty FullName
}
Step "Done - starting $appName"
if ($installed) { Start-Process $installed } else { Write-Host "Installed. Open Edulink Desktop from the Start menu." }
