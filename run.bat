@echo off
setlocal
set "ROOT=%~dp0"

where python >nul 2>nul || (echo Python was not found. Install Python 3.12 and try again. & goto :fail)
where npm >nul 2>nul || (echo npm was not found. Install Node.js and try again. & goto :fail)

echo.
echo === Backend ===
if not exist "%ROOT%backend\.venv\Scripts\python.exe" (
  echo Creating the virtual environment...
  python -m venv "%ROOT%backend\.venv" || goto :fail
)
echo Installing backend requirements...
"%ROOT%backend\.venv\Scripts\python.exe" -m pip install -r "%ROOT%backend\requirements.txt" || goto :fail

echo Starting the backend in its own window (port 8000). The first start downloads BiomedCLIP weights and can take a few minutes.
start "Backend (port 8000)" /D "%ROOT%backend" cmd /k ".venv\Scripts\python.exe -m uvicorn app:app --port 8000"

echo.
echo === Frontend ===
cd /d "%ROOT%frontend" || goto :fail
call npm install || goto :fail
call npm run dev -- --open
goto :eof

:fail
echo.
echo Setup failed. Read the message above.
pause
exit /b 1