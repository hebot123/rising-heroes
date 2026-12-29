@echo off
cd /d "%~dp0"
if not exist node_modules\express call npm.cmd ci
if errorlevel 1 exit /b 1
if not exist dist\index.html call npm.cmd run build
if errorlevel 1 exit /b 1
echo Open http://127.0.0.1:4173 in your browser. Keep this window open while Rising Heroes is running.
node server.js
pause
