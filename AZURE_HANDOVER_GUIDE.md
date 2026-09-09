# Design Insights Hub — Azure Deployment & Infrastructure Handover Guide

> **Audience**: Azure Cloud Engineers, DevOps Team, System Administrators, and DBAs.  
> **Target Environment**: Microsoft Azure Cloud  
> **Application Stack**: ASP.NET Core 8 Web API + React 18 SPA (`ClientApp/`) + Azure SQL Database  

---

## 1. Architecture Overview

The **Design Insights Hub (DIH)** is built as a unified Single Page Application (SPA) with a .NET 8 backend API. 

```
┌─────────────────────────────────────────────────────────┐
│                    End User Browser                     │
│               (React 18 SPA / VoltFlow UI)              │
└────────────────────────────┬────────────────────────────┘
                             │ HTTPS
┌────────────────────────────▼────────────────────────────┐
│                    Azure App Service                    │
│             https://<app-name>.azurewebsites.net        │
│                                                         │
│  • Static Files / SPA Routes (index.html, JS bundles)   │
│  • REST API Controllers (/api/projects, /api/dashboards)│
│  • Autodesk OAuth 2.0 Token Exchange (/api/auth/*)      │
└────────────────────────────┬────────────────────────────┘
                             │ Encrypted TLS (Port 1433)
┌────────────────────────────▼────────────────────────────┐
│                  Azure SQL Database                     │
│               <server>.database.windows.net             │
│                                                         │
│  • 22 Relational Tables (Projects, Dashboards, Audits)  │
│  • Auto-migrated via EF Core 8 on startup               │
└─────────────────────────────────────────────────────────┘
```

---

## 2. Azure Resources to Provision

| Resource | Recommended SKU / Tier | Notes |
|---|---|---|
| **1x Azure App Service** | Linux or Windows, **B1** (Dev/Test) or **P1v3** (Production) | Runtime Stack: **.NET 8** |
| **1x App Service Plan** | Matches the tier above | Can be shared across non-prod apps |
| **1x Azure SQL Server** | Logical Server (`<name>.database.windows.net`) | Enable "Allow Azure services to access server" |
| **1x Azure SQL Database** | **General Purpose - Serverless** (Auto-pause enabled) or **Basic (5 DTU)** | Minimal initial cost; scales automatically |

---

## 3. Step-by-Step Deployment Instructions

### Step 1: Provision the Azure SQL Database
1. In the Azure Portal, create an **Azure SQL Database** (e.g. `dih-prod-db`) on an Azure SQL logical server.
2. In the Server's **Networking / Firewall rules**:
   - Enable **"Allow Azure services and resources to access this server"** (checked).
   - Add client IP if testing from local workstations.
3. Under **Settings > Connection strings**, copy the **ADO.NET** connection string. It looks like:
   ```
   Server=tcp:<your-server>.database.windows.net,1433;Initial Catalog=dih-prod-db;Persist Security Info=False;User ID=<admin-user>;Password=<admin-password>;MultipleActiveResultSets=False;Encrypt=True;TrustServerCertificate=False;Connection Timeout=30;
   ```

> [!NOTE]
> **No Manual SQL Scripts Required!**  
> The .NET 8 application uses Entity Framework Core with automatic schema creation (`EnsureCreated` / Migrations) on application startup. As soon as the App Service boots and connects to the database, it will automatically create all 22 tables, indexes, and relationships.

---

### Step 2: Configure Azure App Service Application Settings
In the Azure Portal, navigate to:  
**App Service > Configuration > Application settings** (or **Environment variables** in newer portal versions) and add the following keys:

| Setting Name | Value / Format | Purpose |
|---|---|---|
| `DATABASE_CONNECTION_STRING` | `Server=tcp:<server>.database.windows.net,1433;Initial Catalog=dih-prod-db;User ID=...;Password=...;Encrypt=True;TrustServerCertificate=False;` | Tells the app to use Azure SQL Server |
| `APS_CLIENT_ID` | `<Autodesk Client ID>` | Autodesk Platform Services App ID |
| `APS_CLIENT_SECRET` | `<Autodesk Client Secret>` | Autodesk App Secret |
| `APS_REDIRECT_URL` | `https://<your-app-name>.azurewebsites.net/api/auth/callback` | OAuth 2.0 callback destination |
| `APS_FRONTEND_URL` | `https://<your-app-name>.azurewebsites.net` | Target frontend origin |
| `ASPNETCORE_ENVIRONMENT` | `Production` | Enables production security & caching |

Save the configuration (this will restart the Web App).

---

### Step 3: Update Autodesk APS Developer Portal
1. Log into [Autodesk Developer Portal](https://aps.autodesk.com/myapps).
2. Open the registered APS application.
3. In **Callback URL**, add:
   ```
   https://<your-app-name>.azurewebsites.net/api/auth/callback
   ```
4. Save changes.

---

### Step 4: Build & Deploy the Code

#### Option A: Automated CI/CD via Azure DevOps (Pre-Configured)
The repository includes an up-to-date pipeline file: [`azure-pipelines.yml`](./azure-pipelines.yml).
1. In **Azure DevOps > Project Settings > Service Connections**, create an **Azure Resource Manager** connection (`Azure-Service-Connection`).
2. In **Pipelines**, create a new Pipeline pointing to `azure-pipelines.yml`.
3. Set variable `webAppName` to your Azure Web App name.
4. Run pipeline. It will:
   - Install .NET 8 and Node.js 20.
   - Run `dotnet publish -c Release`. (This automatically triggers `npm run build` in `ClientApp/` and bundles all React files into `wwwroot/`).
   - Zip and deploy directly to Azure App Service via `zipDeploy`.

#### Option B: Manual Publish via Visual Studio or .NET CLI
Run from the root of the repository:
```bash
# 1. Build and publish release package
dotnet publish designinsightshub.csproj -c Release -o ./publish

# 2. Deploy using Azure CLI
az webapp deploy --resource-group <your-resource-group> --name <your-app-name> --src-path ./publish --type zip
```

---

## 4. Post-Deployment Verification Checklist

Once deployed, verify the installation by testing these 3 URLs in your browser:

1. **Frontend App**: `https://<your-app-name>.azurewebsites.net/`
   - Should render the Design Insights Hub login screen and VoltFlow UI.
2. **Swagger API Docs**: `https://<your-app-name>.azurewebsites.net/swagger`
   - Should display all REST API endpoints (`/api/projects`, `/api/dashboards`, `/api/governance`, `/api/audit`, `/api/users`).
3. **Database Health Check**: `https://<your-app-name>.azurewebsites.net/api/projects`
   - Should return HTTP 200 with JSON `[]` (empty array if no projects created yet), confirming successful Azure SQL Database connectivity.

---

## 5. Summary of Built-In Resiliency Features

- **Transient Connection Retry**: Configured with `EnableRetryOnFailure(maxRetryCount: 5, maxRetryDelay: 30s)` to survive Azure SQL transient hiccups.
- **Offline / Browser-First Fallback**: If Azure SQL is ever offline, the React client automatically caches changes in browser `localStorage` and queues them in an offline outbox to sync when the database recovers.
- **52-Week Snapshot Retention**: Automated background pruning prevents database bloat over years of audits.
