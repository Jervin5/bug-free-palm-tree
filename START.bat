@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 24 LTS from nodejs.org and try again. & pause & exit /b 1)
node server.mjs --open
pause
