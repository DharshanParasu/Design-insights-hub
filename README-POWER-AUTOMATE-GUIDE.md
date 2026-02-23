# Power Automate Chatbot Integration Guide

This guide explains how to connect your **Design Insights Hub Chatbot** to **Microsoft Power Automate**. By linking your frontend chatbot to Power Automate, you can easily create custom conversational workflows that interact with your Microsoft 365 environment (Teams, Outlook, SharePoint, Dataverse) and external services without writing complex backend integrations.

---

## �️ Architecture Overview

The flow of information works as a synchronous HTTP request:
1. **User Input:** A user types a message in the Design Insights Hub Chatbot.
2. **Chatbot Request:** The React application sends a `POST` request to a Power Automate HTTP Trigger, including the message and context (like user ID or active project).
3. **Power Automate Processing:** The Flow runs. It can use AI Builder, call external APIs, query SharePoint lists, create Teams messages, or check Autodesk Construction Cloud (ACC) data.
4. **Power Automate Response:** The Flow ends with a `Response` action that sends the generated text or data back to the React app.
5. **Chatbot Output:** The Chatbot displays the response to the user.

---

## 🛠️ Step 1: Create the Power Automate Flow

1. Go to [Power Automate](https://make.powerautomate.com/).
2. Click **Create** > **Instant cloud flow**.
3. Name it (e.g., "Design Insights Chatbot Engine").
4. Select the trigger: **When an HTTP request is received** and click **Create**.

### Configure the HTTP Trigger
1. In the trigger settings, set the **Method** to `POST`.
2. Click **Use sample payload to generate schema** and paste the following JSON:
   ```json
   {
       "message": "Hello, how many RFIs are open?",
       "userId": "user123",
       "projectId": "proj456",
       "context": "dashboard"
   }
   ```
3. Click **Done**. Power Automate will generate the schema.
4. Expand **Advanced options** and ensure the Method is explicitly `POST`.

### Add Processing Logic (The "Brain")
Add actions to process the user's message. Some examples:
- **Conditionals:** If `message` contains "RFI", query a SharePoint list for open RFIs.
- **AI Builder:** Use "Create text with GPT using a prompt" to process the user's natural language and generate a human-like response based on data you fetch.
- **Actions:** E.g., if the user says "Create an issue", use Microsoft Planner or Azure DevOps connectors to create a task.

### Add the HTTP Response
1. Add a new action: **Response** (Premium connector usually, but standard for some HTTP request responses).
2. Set the **Status Code** to `200`.
3. In the **Body**, construct a JSON response for your chatbot. For example:
   ```json
   {
       "reply": "There are currently 4 open RFIs for this project.",
       "actionTaken": "query_rfi"
   }
   ```
4. **Save** the flow.
5. Go back to the **HTTP Trigger** at the top. Power Automate has now generated an **HTTP POST URL**. Copy this URL.

---

## 💻 Step 2: Configure the React Chatbot

Now, connect your frontend chatbot component to the URL.

### 1. Store the URL Securely
Add the copied URL to your `.env` file (and Azure Configuration later):
```env
VITE_POWER_AUTOMATE_CHATBOT_URL=https://prod-12.centralus.logic.azure.com:443/workflows/...
```

### 2. Update Your Chatbot Service
Modify the function that handles user message submission in your chatbot code (e.g., `AIChatBot.jsx` or a dedicated service file):

```javascript
// Example Chatbot integration function
export const sendMessageToPowerAutomate = async (userMessage, currentContext) => {
    const url = import.meta.env.VITE_POWER_AUTOMATE_CHATBOT_URL;
    
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                message: userMessage,
                userId: "current-user", // Replace with actual user ID
                projectId: currentContext?.projectId || "N/A",
                context: currentContext?.viewName || "general"
            })
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        
        // Return the formatted reply from Power Automate
        return data.reply || "I didn't understand the response from the server.";

    } catch (error) {
        console.error("Chatbot Error:", error);
        return "Sorry, I am having trouble connecting to the service right now.";
    }
};
```

---

## 🔒 Security Best Practices

- **CORS:** Ensure your Power Automate flow and Azure API API Management (if used) allow Cross-Origin Resource Sharing (CORS) from your frontend domain (`https://your-app.azurewebsites.net`).
- **Authentication:** For enterprise applications, don't expose the Power Automate webhook URL directly to the browser if possible. Instead, have your React app call a secure backend API (like an Azure Function or Node.js endpoint) that authenticates the user, and then *that* backend calls the Power Automate URL securely.
