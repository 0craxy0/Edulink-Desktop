@echo off
rem Double-click to build and install the latest Edulink Desktop.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0update.ps1"
if errorlevel 1 (
  echo.
  echo Something went wrong. Copy the red error text above and send it to Claude.
  pause
  exit /b 1
)
timeout /t 3 >nul
