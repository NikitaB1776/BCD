@echo off
echo ========================================
echo Starting Breast Cancer Detection System
echo ========================================
echo.

echo Starting services in separate windows...
echo.

REM Start AI Service (Python FastAPI)
echo [1/3] Starting AI Service (Port 8000)...
if exist "%~dp0.venv311\Scripts\python.exe" (
	start "AI Service - Port 8000" cmd /k "cd /d %~dp0ai-service && ..\.venv311\Scripts\python.exe app.py"
) else (
	echo ERROR: .venv311 not found. Real AI models require Python 3.11 environment.
	echo Please create it and install dependencies, then retry.
	echo Example:
	echo   py -3.11 -m venv .venv311
	echo   .\.venv311\Scripts\python.exe -m pip install -r ai-service\requirements.txt
	goto :end
)
timeout /t 3 /nobreak >nul

REM Start Backend (Node.js Express)
echo [2/3] Starting Backend (Port 5000)...
start "Backend - Port 5000" cmd /k "cd /d %~dp0backend && npm start"
timeout /t 3 /nobreak >nul

REM Start Frontend (React Vite)
echo [3/3] Starting Frontend (Port 5173)...
start "Frontend - Port 5173" cmd /k "cd /d %~dp0frontend && npm run dev"
timeout /t 2 /nobreak >nul

echo.
echo ========================================
echo All services started!
echo ========================================
echo.
echo Services running:
echo   - AI Service:  http://localhost:8000
echo   - Backend API: http://localhost:5000
echo   - Frontend:    http://localhost:5173
echo.
echo Press any key to close this window...
echo (Services will continue running in separate windows)
pause >nul

:end
