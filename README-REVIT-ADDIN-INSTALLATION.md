# Revit Bridge - How to Install on Another Laptop

Follow these steps to move the Revit Bridge addin from this PC to your work laptop.

## 📁 Step 1: Package the Files
On **this PC**, go to the following folder and create a ZIP of the `RevitBridge` directory:
- **Path**: `C:\Users\paras\AppData\Roaming\Autodesk\Revit\Addins\2023\`
- **Files to copy**:
  1. `RevitBridge` (The whole folder containing `RevitBridge.dll`, `Fleck.dll`, etc.)
  2. `RevitBridge.addin` (The manifest file)

## 💻 Step 2: Install on Work Laptop
On your **work laptop**, copy those files into the exact same location:
- **Target Path**: `%APPDATA%\Autodesk\Revit\Addins\2023\`
  *(You can paste this path into your file explorer address bar to open it automatically)*

## 🔓 Step 3: Unblock the Files (Critical)
Windows often blocks DLLs copied from other computers. If you skip this, Revit will show a `FileLoadException`.
1. Right-click on **`RevitBridge.dll`** in the new folder.
2. Select **Properties**.
3. At the bottom of the **General** tab, look for **Security** and check the box that says **"Unblock"**.
4. Click **Apply** and then **OK**.
5. **Important:** Repeat this for `Fleck.dll` and `Newtonsoft.Json.dll` in the same folder.

## ⚙️ Step 4: Verify the Path
1. Open the `RevitBridge.addin` file on your work laptop using Notepad.
2. Ensure the `<Assembly>` tag points to where you just pasted the DLL:
   ```xml
   <Assembly>C:\Users\YourUser\AppData\Roaming\Autodesk\Revit\Addins\2023\RevitBridge\RevitBridge.dll</Assembly>
   ```
   *Replace `YourUser` with your actual Windows username.*

## 🚀 Step 5: Launch Revit
1. Open Revit 2023.
2. When the security prompt appears, click **"Always Load"**.
3. You should now see the **"ACC Hub"** tab in your Revit ribbon!

---
**Tip:** If you are using a different version of Revit (e.g., 2024), simply copy the files to the `2024` folder instead of `2023`.
