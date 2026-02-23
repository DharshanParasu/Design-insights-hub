# Deploying to Azure App Service (Windows)

This guide explains how to deploy the **Design Insights Hub** to Azure in 5 simple steps.

---

## ⚠️ Prerequisites
- Access to the **Azure Portal**.
- A generated `deployment-package.zip` (Run `deploy-package.bat` in the project root to create it).

---

## 🚀 Deployment Steps

### Step 1: Create the Web App in Azure
1. Log in to the [Azure Portal](https://portal.azure.com).
2. Click **"Create a resource"** and search for **"Web App"**.
3. **Instance Details**:
   - **Name**: Choose a unique name (e.g., `design-insights-hub`).
   - **Publish**: Code.
   - **Runtime stack**: Node 20 LTS.
   - **Operating System**: **Windows**.
   - **Region**: Choose the region closest to your users.
4. Click **Review + create** then **Create**.

### Step 2: Upload the ZIP Package
1. Once the resource is created, go to the **Web App** page.
2. Search for **"Advanced Tools"** in the left sidebar or scroll down to the "Development Tools" section.
3. Click **"Go ->"** to open the Kudu dashboard.
4. In the top menu, click **Debug console** -> **PowerShell**.
5. You will see a file browser. Navigate to `site -> wwwroot`.
6. **Drag and drop** your `deployment-package.zip` from your computer directly into the file list in the browser. It will automatically unzip and replace the files.

### Step 3: Configure Environment Variables
1. Back in the Azure Portal for your Web App, go to **Settings** -> **Configuration**.
2. Click **"+ New application setting"** for each of the following (copy from your local `.env` file):
   - `APS_CLIENT_ID`
   - `APS_CLIENT_SECRET` (Required: Now securely held by the Node.js backend)
   - `APS_REDIRECT_URL` (Set this to `https://<your-app-name>.azurewebsites.net/api/auth/callback`)
   - *Add any other variables your app requires.*
3. Click **Save** (at the top) and confirm.

### Step 4: Update Autodesk APS Callback URL
1. Log in to the [Autodesk APS Portal](https://aps.autodesk.com/myapps).
2. Select your application.
3. Update the **Callback URL** to match the deployment:
   `https://<your-app-name>.azurewebsites.net/api/auth/callback`
4. Click **Save**.

### Step 5: Verify
Open your browser and navigate to `https://<your-app-name>.azurewebsites.net`. Your application should be live!

---

## 🛠️ Troubleshooting
- **404 on Refresh**: Ensure the `web.config` file is present in the `wwwroot` folder.
- **Login Issues**: Double-check that the `APS_REDIRECT_URL` in Azure matches exactly what you entered in the Autodesk APS Portal.
