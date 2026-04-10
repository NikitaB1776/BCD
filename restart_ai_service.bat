@echo off
echo ========================================
echo Restarting AI Service
echo ========================================
echo.

echo Stopping any running Python processes on port 8000...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8000') do (
    taskkill /F /PID %%a 2>nul
)

timeout /t 2 /nobreak >nul

echo Starting AI Service...
cd /d %~dp0ai-service
if exist "%~dp0.venv311\Scripts\python.exe" (
    start "AI Service - Port 8000" cmd /k "..\.venv311\Scripts\python.exe app.py"
) else (
    echo ERROR: .venv311 not found. Real AI models require Python 3.11 environment.
    echo Please create it and install dependencies, then retry.
    goto :end
)

echo.
echo ========================================
echo AI Service restarted!
echo ========================================
echo Check the new window for startup logs
echo Look for: 
echo   - "Image predictor created. Loaded: True"
echo   - "Tabular predictor created. Loaded: True"
echo.
pause

:end
