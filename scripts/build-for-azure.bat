@echo off
cd /d "%~dp0.."
echo Starting clean production build for Azure...

IF EXIST dist (
    echo Cleaning existing dist folder...
    rmdir /s /q dist
)

IF EXIST azure-deployments (
    echo Cleaning existing deployments folder...
    rmdir /s /q azure-deployments
)

echo Running npm install...
call npm install

echo Running production build...
call npm run build

echo Build complete!
pause
