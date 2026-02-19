# CI/CD Deployment Guide (Azure DevOps)

This guide details how to automate the deployment of the **Design Insights Hub** using Azure DevOps Repos and Pipelines.

---

## 🛠️ Step 1: Push Code to Azure DevOps Repo
1. Create a new Project in [Azure DevOps](https://dev.azure.com).
2. Go to **Repos** -> **Files**.
3. Copy the Remote URL.
4. In VS Code Terminal, run:
   ```bash
   git init
   git add .
   git commit -m "Initial commit with Azure CI/CD"
   git remote add origin YOUR_REPO_URL
   git push -u origin main
   ```

---

## 🏗️ Step 2: Create a Service Connection
*This allows Azure DevOps to talk to your Azure Portal.*
1. In Azure DevOps, go to **Project Settings** (bottom left).
2. Click **Service connections** -> **New service connection**.
3. Select **Azure Resource Manager** -> **Service principal (automatic)**.
4. Select your Subscription and Resource Group.
5. Give it a name (e.g., `Azure-Subscription-Link`). **Copy this name.**

---

## 🚀 Step 3: Set Up the Pipeline
1. Go to **Pipelines** -> **Create Pipeline**.
2. Select **Azure Repos Git** -> Select your repo.
3. Select **Existing Azure Pipelines YAML file**.
4. Path: `/azure-pipelines.yml`.
5. **Update the Variables**:
   Inside the editor, replace:
   - `azureServiceConnectionId`: with the name from Step 2.
   - `webAppName`: with your Azure Web App name.
6. Click **Run**.

---

## 🔐 Step 4: Environment Variables
### Method A: Azure Portal (Recommended)
Add your secrets (APS Client ID, etc.) in **Azure Portal** -> **Web App** -> **Configuration**. CI/CD will preserve these settings.

### Method B: Pipeline Library
1. In Azure DevOps, go to **Pipelines** -> **Library**.
2. Create a **Variable Group** (e.g., `prod-env`).
3. Link it in your `azure-pipelines.yml` if you need build-time variables.

---

## 🔄 Step 5: Update Autodesk APS Callback
Ensure your [Autodesk APS App](https://aps.autodesk.com/myapps) has the production URL:
`https://<your-app-name>.azurewebsites.net/api/aps/callback/oauth`

---

## ✅ Benefits of this approach
- **Zero Manual Effort**: Every time you push code to `main`, the app updates automatically.
- **Reliability**: Pipelines ensure the build is always clean and consistent.
- **Traceability**: You can see exactly what version of code is currently live.
