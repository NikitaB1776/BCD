@echo off
echo ========================================
echo Stopping All Services
echo ========================================
echo.

echo Killing processes on ports 8000, 5000, and 5173...

REM Kill Python (AI Service on port 8000)
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8000') do (
    echo Stopping AI Service (PID: %%a)
    taskkill /F /PID %%a 2>nul
)

REM Kill Node.js backend (port 5000)
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :5000') do (
    echo Stopping Backend (PID: %%a)
    taskkill /F /PID %%a 2>nul
)

REM Kill Vite frontend (port 5173)
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :5173') do (
    echo Stopping Frontend (PID: %%a)
    taskkill /F /PID %%a 2>nul
)

echo.
echo All services stopped!
echo.
pause
