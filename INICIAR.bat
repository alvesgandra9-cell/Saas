@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Instale o Node.js LTS em https://nodejs.org e rode de novo. & pause & exit /b)
if not exist .env copy .env.example .env >nul
if not exist node_modules call npm install
start "" http://localhost:3000
npm start
pause
