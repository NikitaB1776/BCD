@echo off
echo ========================================
echo Installing AI Service Dependencies
echo ========================================
echo.
echo This will install TensorFlow, scikit-learn, XGBoost and other ML libraries...
echo.

cd /d %~dp0ai-service

echo.
echo Installing core packages...
pip install fastapi uvicorn python-multipart pydantic python-dotenv

echo.
echo Installing data processing packages...
pip install pandas numpy pillow joblib

echo.
echo Installing ML packages (this may take a few minutes)...
pip install tensorflow scikit-learn xgboost opencv-python matplotlib

echo.
echo ========================================
echo Installation Complete!
echo ========================================
echo.
echo Now running diagnostic check...
echo.

cd /d %~dp0
python diagnose.py

echo.
echo ========================================
echo Next Steps:
echo   1. Check the diagnostic output above
echo   2. Restart the AI service: cd ai-service ^&^& python app.py
echo   3. Run: start.bat
echo   4. Visit http://localhost:5173
echo ========================================
echo.
pause
