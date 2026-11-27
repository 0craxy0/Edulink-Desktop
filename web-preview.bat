@echo off
rem Runs the web (Chromebook) version on this PC at http://localhost:8080
cd /d "%~dp0"
echo Starting the web version at http://localhost:8080  (close this window to stop it)
npx --yes http-server ui -p 8080 -c-1 -o /
