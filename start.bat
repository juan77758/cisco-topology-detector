@echo off
echo ==========================================
echo   Network Topology Analyzer - Cisco
echo ==========================================
echo.

echo Verificando node_modules...
if not exist "node_modules" (
    echo Instalando dependencias...
    npm install
    echo.
)

echo Iniciando servidor...
echo.
echo ==========================================
echo   Abre http://localhost:3000 en tu navegador
echo   NO abras el archivo index.html directamente
echo ==========================================
echo.

node src/server.js
pause