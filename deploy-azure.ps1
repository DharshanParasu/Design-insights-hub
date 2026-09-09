<#
.SYNOPSIS
    Builds and deploys the Design Insights Hub (.NET 8 + React SPA) to Azure App Service as a ZIP file.

.DESCRIPTION
    1. Validates prerequisites (.NET SDK, Node.js, Azure CLI).
    2. Compiles React SPA (ClientApp) and .NET backend into a self-contained release package.
    3. Archives the release into 'publish.zip' (with correct root-level structure for Azure).
    4. Deploys directly to Azure App Service using Azure CLI (or prepares the zip for manual upload).

.EXAMPLE
    .\deploy-azure.ps1
    (Interactive mode: prompts for your Azure App Name and Resource Group)

.EXAMPLE
    .\deploy-azure.ps1 -AppName "dih-app-prod" -ResourceGroup "rg-design-insights-hub"

.EXAMPLE
    .\deploy-azure.ps1 -OnlyBuildZip
    (Builds publish.zip without deploying so you can upload it manually via Azure Portal)
#>

[CmdletBinding()]
param(
    [Parameter(Mandatory = $false, HelpMessage = "Azure Web App Name (e.g., dih-app-prod)")]
    [string]$AppName,

    [Parameter(Mandatory = $false, HelpMessage = "Azure Resource Group Name (e.g., rg-design-insights-hub)")]
    [string]$ResourceGroup,

    [Parameter(Mandatory = $false)]
    [switch]$OnlyBuildZip,

    [Parameter(Mandatory = $false)]
    [switch]$SkipBuild
)

$ErrorActionPreference = "Stop"

# Helper for colored terminal output
function Write-VoltStep ($step, $message) {
    Write-Host "`n[$step] " -ForegroundColor Cyan -NoNewline
    Write-Host $message -ForegroundColor White
}

function Write-VoltSuccess ($message) {
    Write-Host " [OK] " -ForegroundColor Green -NoNewline
    Write-Host $message -ForegroundColor White
}

function Write-VoltWarn ($message) {
    Write-Host " [!] " -ForegroundColor Yellow -NoNewline
    Write-Host $message -ForegroundColor Yellow
}

function Write-VoltError ($message) {
    Write-Host " [ERROR] " -ForegroundColor Red -NoNewline
    Write-Host $message -ForegroundColor Red
}

Clear-Host
Write-Host "===============================================================" -ForegroundColor Green
Write-Host "  Design Insights Hub - Azure ZIP Deployment Assistant        " -ForegroundColor Green
Write-Host "===============================================================" -ForegroundColor Green

$projectRoot = $PSScriptRoot
$publishDir = Join-Path $projectRoot "publish"
$zipPath = Join-Path $projectRoot "publish.zip"
$configCacheFile = Join-Path $projectRoot ".azure-deploy-config.json"

# Load saved settings if parameters were not provided
if (-not $AppName -or -not $ResourceGroup) {
    if (Test-Path $configCacheFile) {
        try {
            $cached = Get-Content $configCacheFile -Raw | ConvertFrom-Json
            if (-not $AppName -and $cached.AppName) { $AppName = $cached.AppName }
            if (-not $ResourceGroup -and $cached.ResourceGroup) { $ResourceGroup = $cached.ResourceGroup }
        } catch {}
    }
}

# -------------------------------------------------------------
# STEP 1: Verify Prerequisites
# -------------------------------------------------------------
Write-VoltStep "1/5" "Checking build environment..."

# Check .NET SDK
try {
    $dotnetVersion = dotnet --version
    Write-VoltSuccess ".NET SDK detected: v$dotnetVersion"
} catch {
    Write-VoltError ".NET SDK is not installed or not in PATH. Please install .NET 8 SDK."
    exit 1
}

# Check Node.js
try {
    $nodeVersion = node --version
    Write-VoltSuccess "Node.js detected: $nodeVersion"
} catch {
    Write-VoltError "Node.js is not installed or not in PATH. Required to build ClientApp."
    exit 1
}

# Check Azure CLI
$hasAzureCli = [bool](Get-Command az -ErrorAction SilentlyContinue)
if ($hasAzureCli) {
    Write-VoltSuccess "Azure CLI (az) detected."
} else {
    Write-VoltWarn "Azure CLI (az) is not found in PATH."
    Write-VoltWarn "The script will build 'publish.zip' and provide the 1-click drag & drop link."
}

# -------------------------------------------------------------
# STEP 2: Prompt for Azure Details (if deploying)
# -------------------------------------------------------------
if (-not $OnlyBuildZip) {
    if (-not $AppName) {
        $defaultApp = if ($AppName) { $AppName } else { "dih-app-prod" }
        $AppName = Read-Host "`nEnter your Azure App Service Name (e.g. $defaultApp)"
        if (-not $AppName) { $AppName = $defaultApp }
    }

    if (-not $ResourceGroup) {
        $defaultRg = if ($ResourceGroup) { $ResourceGroup } else { "rg-design-insights-hub" }
        $ResourceGroup = Read-Host "Enter your Azure Resource Group Name (e.g. $defaultRg)"
        if (-not $ResourceGroup) { $ResourceGroup = $defaultRg }
    }

    # Save to config cache for future runs
    @{ AppName = $AppName; ResourceGroup = $ResourceGroup } | ConvertTo-Json | Set-Content $configCacheFile -Force
}

# -------------------------------------------------------------
# STEP 3: Build & Publish Project
# -------------------------------------------------------------
if (-not $SkipBuild) {
    Write-VoltStep "2/5" "Building .NET 8 Backend and React Frontend..."

    # Clean old publish directory and zip
    if (Test-Path $publishDir) {
        Write-Host "Cleaning previous publish directory..." -ForegroundColor Gray
        Remove-Item -Path $publishDir -Recurse -Force
    }
    if (Test-Path $zipPath) {
        Remove-Item -Path $zipPath -Force
    }

    # Run dotnet publish
    Write-Host "Running: dotnet publish designinsightshub.csproj -c Release -o ./publish" -ForegroundColor Gray
    dotnet publish "$projectRoot\designinsightshub.csproj" -c Release -o $publishDir

    if ($LASTEXITCODE -ne 0) {
        Write-VoltError "Build failed! Please check the compile errors above."
        exit $LASTEXITCODE
    }

    # Verify output
    $wwwrootIndex = Join-Path $publishDir "wwwroot\index.html"
    if (Test-Path $wwwrootIndex) {
        Write-VoltSuccess "Frontend and backend successfully compiled into './publish'."
    } else {
        Write-VoltWarn "Warning: 'wwwroot/index.html' was not found in './publish'. Double-check ClientApp build."
    }
} else {
    Write-VoltStep "2/5" "Skipping build step (-SkipBuild specified)..."
}

# -------------------------------------------------------------
# STEP 4: Package into ZIP file
# -------------------------------------------------------------
Write-VoltStep "3/5" "Packaging deployment bundle into 'publish.zip'..."

if (-not (Test-Path $publishDir)) {
    Write-VoltError "Publish folder '$publishDir' not found. Run without -SkipBuild."
    exit 1
}

# Delete old zip if present
if (Test-Path $zipPath) { Remove-Item -Path $zipPath -Force }

# Use .NET ZipFile to ensure root-level file layout
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory($publishDir, $zipPath)

$zipSizeMb = [Math]::Round((Get-Item $zipPath).Length / 1MB, 2)
Write-VoltSuccess "Created '$zipPath' ($zipSizeMb MB)."

if ($OnlyBuildZip) {
    $targetUrlName = if ($AppName) { $AppName } else { "<your-app-name>" }
    Write-Host "`n===============================================================" -ForegroundColor Green
    Write-Host "  ZIP CREATED SUCCESSFULLY!                                   " -ForegroundColor Green
    Write-Host "===============================================================" -ForegroundColor Green
    Write-Host "Location: $zipPath" -ForegroundColor White
    Write-Host "`nYou can deploy this zip file directly to Azure:" -ForegroundColor Yellow
    Write-Host "Option 1 (Easiest - Drag & Drop in Browser):" -ForegroundColor Green
    Write-Host "  1. Open: https://$targetUrlName.scm.azurewebsites.net/ZipDeployUI" -ForegroundColor Cyan
    Write-Host "  2. Drag & drop 'publish.zip' directly onto the file list area." -ForegroundColor White
    Write-Host "  3. Azure will automatically unpack, start, and run the app!" -ForegroundColor White
    Write-Host "`nOption 2 (Using Azure CLI):" -ForegroundColor Green
    Write-Host "  az webapp deploy --resource-group <rg-name> --name <app-name> --src-path publish.zip --type zip" -ForegroundColor White
    exit 0
}

# -------------------------------------------------------------
# STEP 5: Deploy to Azure App Service
# -------------------------------------------------------------
Write-VoltStep "4/5" "Deploying 'publish.zip' to Azure App Service ($AppName)..."

if ($hasAzureCli) {
    # Check if user is logged into Azure
    Write-Host "Verifying Azure authentication..." -ForegroundColor Gray
    $accountCheck = az account show 2>$null
    if (-not $accountCheck) {
        Write-VoltWarn "You are not logged into Azure CLI. Launching 'az login'..."
        az login
    }

    Write-Host "Deploying zip package to Azure (this takes ~1-2 minutes)..." -ForegroundColor Gray
    az webapp deploy `
        --resource-group $ResourceGroup `
        --name $AppName `
        --src-path $zipPath `
        --type zip `
        --clean true

    if ($LASTEXITCODE -eq 0) {
        Write-VoltStep "5/5" "Deployment Complete!"
        Write-Host "`n===============================================================" -ForegroundColor Green
        Write-Host "  SUCCESS! Design Insights Hub is Live on Azure!             " -ForegroundColor Green
        Write-Host "===============================================================" -ForegroundColor Green
        Write-Host "Web App URL : https://$AppName.azurewebsites.net" -ForegroundColor Cyan
        Write-Host "API Swagger : https://$AppName.azurewebsites.net/swagger" -ForegroundColor Cyan
        Write-Host "Health Check: https://$AppName.azurewebsites.net/api/projects" -ForegroundColor Cyan
        Write-Host "===============================================================" -ForegroundColor Green
        Write-Host "`nReminder: Ensure you have configured your App Settings in Azure Portal:" -ForegroundColor Yellow
        Write-Host "  - DATABASE_CONNECTION_STRING (Azure SQL)" -ForegroundColor Gray
        Write-Host "  - APS_CLIENT_ID & APS_CLIENT_SECRET" -ForegroundColor Gray
        Write-Host "  - APS_REDIRECT_URL = https://$AppName.azurewebsites.net/api/auth/callback" -ForegroundColor Gray
    } else {
        Write-VoltError "Azure deployment failed. Check Azure CLI output above."
    }
} else {
    Write-Host "`n===============================================================" -ForegroundColor Yellow
    Write-Host "  MANUAL ZIP UPLOAD INSTRUCTIONS                              " -ForegroundColor Yellow
    Write-Host "===============================================================" -ForegroundColor Yellow
    Write-Host "Since Azure CLI is not installed, upload 'publish.zip' directly:"
    Write-Host "1. In your browser, open Kudu ZipDeploy:" -ForegroundColor White
    Write-Host "   https://$AppName.scm.azurewebsites.net/ZipDeployUI" -ForegroundColor Cyan
    Write-Host "2. Drag and drop '$zipPath' into the file area." -ForegroundColor White
    Write-Host "3. Azure will extract and deploy the files automatically!" -ForegroundColor White
}
