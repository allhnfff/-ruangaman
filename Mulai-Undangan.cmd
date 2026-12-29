@echo off
setlocal
cd /d "%~dp0"
where.exe node.exe >nul 2>nul
if errorlevel 1 (
 echo Node.js 24 atau lebih baru diperlukan.
 pause
 exit /b 1
)
set "PORT=4318"
set "APP_ORIGIN=http://127.0.0.1:4318"
echo Kode pengelola bersifat rahasia. Jangan bagikan layar ini.
echo Buka http://127.0.0.1:4318/ untuk masuk.
node.exe server.mjs --owner-code --open
if errorlevel 1 pause
