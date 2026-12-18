@echo off
setlocal
cd /d "%~dp0"
if not exist node_modules\ws\package.json (
  call npm ci
  if errorlevel 1 goto failed
)
if not exist dist\server.mjs (
  call npm run build
  if errorlevel 1 goto failed
)
echo Open http://127.0.0.1:4173 in Chrome or Edge
call npm start
if errorlevel 1 goto failed
exit /b 0
:failed
echo Check README.md and the log above.
pause
exit /b 1
