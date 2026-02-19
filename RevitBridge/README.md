# RevitBridge — Design Insights Hub ↔ Revit Plugin

A Revit add-in that creates a WebSocket bridge between the Design Insights Hub web app and Autodesk Revit. Select elements in the web viewer, sync to Revit — elements get highlighted or isolated instantly.

**Compatible with Revit 2023, 2024, and 2025+** (all use .NET Framework 4.8).

## Architecture

```
[Design Insights Hub]  ──WebSocket──►  [Revit Plugin WS Server :9001]  ──ExternalEvent──►  [Revit API]
```

## Prerequisites

- **Revit 2023 or later** installed
- **.NET Framework 4.8** (comes with Windows 10/11)
- **dotnet CLI** or **Visual Studio 2022**

## Build

The project uses a `RevitVersion` MSBuild property (defaults to `2023`). Override it to target your version:

### Option A: dotnet CLI
```powershell
cd RevitBridge

# For Revit 2023 (default):
dotnet build -c Release

# For Revit 2024:
dotnet build -c Release /p:RevitVersion=2024

# For Revit 2025:
dotnet build -c Release /p:RevitVersion=2025
```

### Option B: Visual Studio
1. Open `RevitBridge.sln` in Visual Studio 2022
2. To change version, edit `<RevitVersion>` in `RevitBridge.csproj` (line 5)
3. Build → Build Solution (Ctrl+Shift+B)

## Install

Copy the built files to your Revit version's Addins folder:

```powershell
# Set your Revit version:
$revitYear = "2023"   # Change to 2024 or 2025 as needed

$dest = "$env:APPDATA\Autodesk\Revit\Addins\$revitYear\RevitBridge"
New-Item -ItemType Directory -Path $dest -Force
Copy-Item "bin\Release\*" $dest -Recurse
Copy-Item "RevitBridge.addin" "$env:APPDATA\Autodesk\Revit\Addins\$revitYear\"
```

Launch Revit — the WebSocket server starts automatically on `ws://localhost:9001`.

## Supported Commands

| Action | Description |
|--------|-------------|
| `highlight` | Selects elements in Revit (blue highlight) + zooms to fit |
| `isolate` | Temporarily hides all elements except selected ones |
| `reset` | Clears isolation and selection |

## Logs

Debug logs: `%APPDATA%\RevitBridge\bridge.log`

## Troubleshooting

- **Port 9001 blocked?** Add a Windows Firewall exception for Revit.
- **Plugin not loading?** Verify `.addin` path & DLL location. Check `bridge.log`.
- **Elements not found?** The model in Revit must match the one in the web viewer. Mapping uses Revit `UniqueId` ↔ APS `externalId`.
