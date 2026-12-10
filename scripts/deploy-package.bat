@echo off
cd /d "%~dp0.."
echo ==========================================
echo   AZURE DEPLOYMENT PACKAGING SCRIPT
echo ==========================================

REM 1. Trigger the production build
echo STEP 1: Building production assets...
IF EXIST dist rmdir /s /q dist
call npm run build

REM 2. Prepare deployment folder
echo STEP 2: Preparing staging area...
IF EXIST azure-deployments rmdir /s /q azure-deployments
mkdir azure-deployments

REM 3. Preparing backend and frontend files
echo STEP 3: Assembling files...
xcopy /e /y dist\* azure-deployments\dist\
copy server.js azure-deployments\
copy web.config azure-deployments\

REM 4. Creating Optimized Backend package.json
echo STEP 4: Creating light-weight backend package.json...
echo { > azure-deployments\package.json
echo   "name": "design-insights-hub-backend", >> azure-deployments\package.json
echo   "type": "module", >> azure-deployments\package.json
echo   "scripts": { "start": "node server.js" }, >> azure-deployments\package.json
echo   "dependencies": { >> azure-deployments\package.json
echo     "express": "^5.2.1", >> azure-deployments\package.json
echo     "cors": "^2.8.6", >> azure-deployments\package.json
echo     "axios": "^1.13.5", >> azure-deployments\package.json
echo     "dotenv": "^17.3.1" >> azure-deployments\package.json
echo   } >> azure-deployments\package.json
echo } >> azure-deployments\package.json

REM 5. Installing backend dependencies for Azure
echo STEP 5: Installing backend dependencies locally (Lightning Fast!)...
cd azure-deployments
call npm install --no-audit --no-fund
cd ..

REM 6. Create ZIP package using tar
echo STEP 6: Creating ZIP package...
IF EXIST deployment-package.zip del deployment-package.zip
cd azure-deployments
tar -a -c -f ..\deployment-package.zip *
cd ..

REM 5. Cleanup
echo STEP 5: Cleaning up...
rmdir /s /q azure-deployments

echo ==========================================
echo SUCCESS: deployment-package.zip is ready!
echo ==========================================
pause
