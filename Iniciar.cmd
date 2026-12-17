@echo off
cd /d "%~dp0"
node servidor.mjs --abrir
if errorlevel 1 pause
