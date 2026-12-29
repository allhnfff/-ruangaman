@echo off
setlocal
cd /d "%~dp0"
where.exe node.exe >nul 2>nul
if errorlevel 1 (
 echo Node.js 24 atau lebih baru diperlukan.
 pause
 exit /b 1
)
set "PORT=4317"
echo Buka http://127.0.0.1:4317/ lalu gunakan jendela privat untuk akun kedua.
echo Tutup demo dengan Ctrl+C.
node.exe server.mjs --demo --open
if errorlevel 1 pause
