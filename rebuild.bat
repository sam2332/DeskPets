@echo off
echo Building ZenGarden...
echo.
echo Building main process...
call npm run build:main
if %errorlevel% neq 0 (
    echo Main build failed!
    pause
    exit /b 1
)

echo Building renderer...
call npm run build:renderer
if %errorlevel% neq 0 (
    echo Renderer build failed!
    pause
    exit /b 1
)

echo Packaging exe...
call npm run package
if %errorlevel% neq 0 (
    echo Packaging failed!
    pause
    exit /b 1
)

echo.
echo Build complete! Exe is in the release folder.
pause