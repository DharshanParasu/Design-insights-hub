<div align="center">

<img src="public/design-insights-logo.svg" width="96" alt="Design Insights Hub logo">

# Design Insights Hub

**From days to minutes.** A web-based, drag-and-drop BIM analytics platform built on the
**AEC Data Model API** and **Autodesk Platform Services**: a Model Checker, a Revit Bridge, 4D, 5D and 6D,
AI queries and live dashboards, all on one live model.

![React](https://img.shields.io/badge/React-19-4D3DF7?style=flat-square&logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-4D3DF7?style=flat-square&logo=vite&logoColor=white)
![APS](https://img.shields.io/badge/Autodesk_Platform_Services-AEC_Data_Model-4D3DF7?style=flat-square)
![Revit](https://img.shields.io/badge/Revit-Bridge_plugin-4D3DF7?style=flat-square)

[**Watch the walkthrough**](docs/media/videos/design-insights-hub-walkthrough.mp4) ·
[**Features**](docs/features.md) ·
[**User guide**](docs/user-guide.md) ·
[**Architecture**](docs/architecture.md) ·
[**Presentation**](docs/presentation/)

<img src="docs/media/banner.jpg" alt="Design Insights Hub overview" width="100%">

</div>

---

## Why it exists

BIM models hold the data every project needs, but getting it out is slow. Teams extract it with Dynamo
scripts, Revit schedules, Power BI connectors or by hand, and most of it needs a specialist. By the time the
dashboard is ready, the model has moved on, so teams wait **until the next day, or up to a week**, for
answers the model already holds.

Design Insights Hub reads the model **live**. There is no export and no ETL step: every chart, check and
figure comes straight from the current model, and any project role can build what they need by drag and drop.

| | Before | With Design Insights Hub |
|---|---|---|
| Time to an answer | 1 to 7 days | Minutes |
| How data gets out | Scripts, schedules, exports | Live from the AEC Data Model API |
| Who can build it | Specialists | Any project role |
| Checks, programme, cost, carbon | Separate tools | One platform |

## Impact

Users reported:

| Result | Share of users |
|---|---|
| Faster access to information | **100%** |
| Had what they needed within five minutes | **73%** |
| Less dashboard setup effort | **91%** |
| Faster issue investigation | **82%** |
| Less manual model review | **82%** |
| Easy or very easy to use | **91%** |

## Features at a glance

<table>
<tr>
<td width="50%" valign="top">

### Drag-and-drop dashboards
Pick a live model, drop in 3D viewer, KPI cards, filters, pie, donut, bar and line charts, tables and
schedule visuals. Click any chart and every widget and the 3D view filter with it.

<img src="docs/media/gifs/dashboard-builder.gif" alt="Building a dashboard" width="100%">

</td>
<td width="50%" valign="top">

### Model Checker
Rule sets with a filter, then rules made of a property and a condition (exists, or a regex pattern).
Every element is checked and scored per rule, per rule set and for the whole model. Failing elements turn
red in 3D.

<img src="docs/media/gifs/model-checker.gif" alt="Model Checker" width="100%">

</td>
</tr>
<tr>
<td width="50%" valign="top">

### Revit Bridge
A Revit plugin links the hub to the model open in Revit. Sync the pass and fail colours, highlight or isolate
elements, and clear them again, with no exports.

<img src="docs/media/gifs/revit-bridge.gif" alt="Revit Bridge" width="100%">

</td>
<td width="50%" valign="top">

### 4D, 5D and 6D
Link programme, cost and carbon spreadsheets to model elements by shared keys. Play the construction
timeline in 3D, and get cost and embodied carbon from live quantities.

<img src="docs/media/gifs/4d-timeline.gif" alt="4D timeline" width="100%">

</td>
</tr>
<tr>
<td colspan="2" valign="top">

### AI queries and MCP
Ask the model a question in plain language ("Which foundations are missing a Mark?"). A large language model
turns it into an AEC Data Model GraphQL query, runs it on the live model and highlights the answer in 3D.
Through an MCP server, an AI assistant builds dashboards: charts, KPI cards, filters and model-checking rules,
ready for you to review.

<img src="docs/media/gifs/ai-and-mcp.gif" alt="AI and MCP" width="60%">

</td>
</tr>
</table>

More detail, screenshots and a short video for each feature: [**docs/features.md**](docs/features.md).

## Videos

| Video | Length |
|---|---|
| [Full narrated walkthrough](docs/media/videos/design-insights-hub-walkthrough.mp4) ([captions](docs/media/videos/design-insights-hub-walkthrough.vtt)) | 4:41 |
| [Dashboard builder](docs/media/videos/01-dashboard-builder.mp4) | 0:41 |
| [Model Checker](docs/media/videos/02-model-checker.mp4) | 1:00 |
| [Revit Bridge](docs/media/videos/03-revit-bridge.mp4) | 0:40 |
| [4D, 5D and 6D](docs/media/videos/04-4d-5d-6d.mp4) | 0:27 |
| [AI and MCP](docs/media/videos/05-ai-and-mcp.mp4) | 0:29 |

## How it works

```mermaid
flowchart LR
    M["Revit model<br/>published to Forma"] -->|live| A["AEC Data Model API<br/>GraphQL on APS"]
    A --> H["Design Insights Hub<br/>web app"]
    S["Programme · Cost · Carbon<br/>spreadsheets"] --> H
    H --> R["Every project role<br/>dashboards and checks"]
    H <-->|"colours, highlight, isolate"| B["Revit Bridge plugin"]
    B <--> V["Revit"]
    AI["AI assistant<br/>LLM + MCP"] <--> H
```

Full write-up: [**docs/architecture.md**](docs/architecture.md).

## Getting started

### Prerequisites
- Node.js 18 or later
- An Autodesk Platform Services app (Client ID and Client Secret) with access to your Forma (ACC) hub

### Install and run

```bash
npm install
cp .env.example .env      # then fill in your own APS values
npm run dev               # front end (Vite)
npm start                 # Node.js back end (server.js)
```

`.env` keeps your APS credentials on the back end only; the front end never sees the secret.
See [docs/guides/aps-security.md](docs/guides/aps-security.md).

### Revit Bridge
Install the plugin by following [docs/guides/revit-bridge-install.md](docs/guides/revit-bridge-install.md).
The source is in [`RevitBridge/`](RevitBridge/).

## Repository layout

```text
.
├── src/                    React app: dashboards, charts, Model Checker, viewer, services
├── RevitBridge/            Revit plugin (C#) that links the hub to the open Revit model
├── server.js               Node.js back end: APS OAuth and token exchange
├── public/                 Static assets and the Design Insights Hub logo
├── scripts/                Windows build and deployment helpers
├── docs/
│   ├── features.md         Feature explainers with screenshots and videos
│   ├── user-guide.md       Step-by-step guide
│   ├── architecture.md     How the parts fit together
│   ├── guides/             Deployment, security, Revit Bridge install, Power Automate
│   ├── design-notes/       Design notes
│   ├── media/              Videos, GIFs and screenshots
│   └── presentation/       Single-file HTML presentation and slide images
└── azure-pipelines.yml     CI/CD pipeline
```

## Presentation

A single-file HTML deck with every video built in: [docs/presentation/Design-Insights-Hub-Presentation.html](docs/presentation/Design-Insights-Hub-Presentation.html).
Download it and open it in any browser (arrow keys to move, F for full screen).

<p>
<img src="docs/presentation/slides/slide-02.jpg" width="32%">
<img src="docs/presentation/slides/slide-05.jpg" width="32%">
<img src="docs/presentation/slides/slide-09.jpg" width="32%">
</p>

## Author

Built by **Dharshan P R** ([@DharshanParasu](https://github.com/DharshanParasu)).
