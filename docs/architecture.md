# Architecture

![Architecture](media/architecture.jpg)

```mermaid
flowchart TB
    subgraph Autodesk["Autodesk Platform Services"]
        F["Forma (ACC)<br/>published Revit models"]
        AEC["AEC Data Model API<br/>GraphQL"]
        VW["Viewer SDK"]
        AUTH["OAuth 2.0"]
    end
    subgraph Hub["Design Insights Hub"]
        UI["React 19 + Vite front end<br/>dashboards · Model Checker · 4D/5D/6D"]
        API["Node.js back end (server.js)<br/>token exchange, secrets"]
    end
    XL["Programme, cost and carbon<br/>spreadsheets"] --> UI
    F --> AEC --> UI
    VW --> UI
    UI <--> API <--> AUTH
    UI <-->|WebSocket| RB["Revit Bridge plugin (C#)"] <--> RV["Revit"]
    LLM["LLM + MCP server"] <--> UI
```

## Components

| Part | Technology | Role |
|---|---|---|
| Front end | React 19, Vite, Tailwind CSS, Chart.js, Framer Motion | Dashboards, builder, Model Checker, 4D/5D/6D, viewer |
| Back end | Node.js, Express (`server.js`) | Autodesk OAuth and token exchange; keeps the client secret off the front end |
| Data | AEC Data Model API (GraphQL), Viewer property database | Live model properties, no ETL |
| 3D | Autodesk Viewer SDK | Model display, colouring, isolation and selection |
| Revit Bridge | C# Revit add-in with a local WebSocket | Pushes colours, highlight and isolation into the open Revit model |
| AI | Large language model and an MCP server | Plain-language queries and AI-built dashboards |
| CI/CD | Azure Pipelines (`azure-pipelines.yml`), Azure App Service | Build and deployment |

## Data flow
1. The user signs in with Autodesk; the back end exchanges the code for tokens.
2. The front end queries the AEC Data Model API for the selected model's elements and properties.
3. Widgets aggregate those properties live; Model Checker rules run on the same data.
4. Spreadsheets for programme, cost and carbon are joined to elements by shared keys.
5. Results go to the 3D viewer and, through the Revit Bridge, to the open Revit model.

## Security
See [guides/aps-security.md](guides/aps-security.md). Credentials live in environment variables on the back
end only. Never commit a real `.env` or `appsettings.json` with secrets.
