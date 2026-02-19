@echo off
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

REM 3. Flatten structure (Move contents of dist to root of azure-deployments)
echo STEP 3: Flattening structure and adding web.config...
xcopy /e /y dist\* azure-deployments\
copy web.config azure-deployments\

REM 4. Create ZIP package using tar (Linux compatible separators)
echo STEP 4: Creating ZIP package...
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
