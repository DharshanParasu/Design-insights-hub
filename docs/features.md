# Features

Design Insights Hub puts dashboards, model checking, the Revit round trip, 4D, 5D and 6D, and AI on one live
model. Each section below has a short explainer, screenshots and a video.

- [Live model connection](#live-model-connection)
- [Drag-and-drop dashboards](#drag-and-drop-dashboards)
- [Model Checker](#model-checker)
- [Revit Bridge](#revit-bridge)
- [4D, 5D and 6D](#4d-5d-and-6d)
- [AI queries and MCP](#ai-queries-and-mcp)

---

## Live model connection

The hub reads Revit models published to Forma (Autodesk Construction Cloud) through the
**AEC Data Model GraphQL API** on Autodesk Platform Services. There is no export and no ETL step, so every
figure is as current as the model. Users sign in with their Autodesk account and see the projects they already
have access to. Models that open in the Autodesk viewer open in the hub; it has been tested on models of
300,000+ elements.

<img src="media/architecture.jpg" alt="Architecture" width="100%">

---

## Drag-and-drop dashboards

| Step | What you do |
|---|---|
| 1 | Pick a live model. Nothing to export. |
| 2 | Drop in components: 3D viewer, property filter, pie, donut, bar and line charts, KPI cards, data tables, schedule visuals, model health. |
| 3 | Click any part of a chart: every widget and the 3D view filter with it. **Clear** resets the view. |
| 4 | Publish, and the team works from the same live dashboard. Dashboards can be synced to the project for reuse. |

<img src="media/screenshots/01-dashboard-builder.jpg" alt="Dashboard builder" width="49%"> <img src="media/screenshots/02-dashboard-published.jpg" alt="Published dashboard" width="49%">
<img src="media/screenshots/03-click-to-filter.jpg" alt="Click to filter" width="49%">

**Video:** [Dashboard builder (0:41)](media/videos/01-dashboard-builder.mp4)

---

## Model Checker

The Model Checker checks every element against your project or client standards.

1. **Rule set.** A folder of rules with a filter that picks the elements it applies to, for example one category.
2. **Rules.** A property and a condition: **Exists**, or a **regex pattern** for naming conventions. Rule sets can be imported and exported as JSON.
3. **Model health.** A score for every rule and rule set, and an overall score for the model.
4. **See failures.** Open a rule to see passed, failed and excluded counts; click it and failing elements turn red in the 3D viewer.

**How a rule is scored (example):** 842 elements → 611 in the rule set's filter → 357 passed, 254 failed →
rule score 357 ÷ (357 + 254) = 58%. A rule set's score is the mean of its rules; the model's score is the mean
of its rule sets.

<img src="media/screenshots/04-model-checker-rule-sets.jpg" alt="Rule sets" width="49%"> <img src="media/screenshots/05-model-checker-rules.jpg" alt="Adding rules" width="49%">
<img src="media/screenshots/06-model-health.jpg" alt="Model health" width="49%"> <img src="media/screenshots/07-failing-elements-in-red.jpg" alt="Failing elements in red" width="49%">

**Video:** [Model Checker (1:00)](media/videos/02-model-checker.mp4)

---

## Revit Bridge

The Revit Bridge is a desktop plugin that links the hub to the model the designer has open in Revit, so
results move straight into Revit.

| Action | What happens in Revit |
|---|---|
| Sync colours | Pass and fail colours appear on the elements |
| Highlight | Elements selected in the hub are highlighted |
| Isolate | Only the elements that need fixing stay visible |
| Clear and reset | Colours and view return to normal, ready for the next check |

<img src="media/screenshots/08-revit-bridge-colours.jpg" alt="Colours in Revit" width="49%"> <img src="media/screenshots/09-revit-bridge-isolate.jpg" alt="Isolate" width="49%">

**Video:** [Revit Bridge (0:40)](media/videos/03-revit-bridge.mp4) ·
**Install:** [guides/revit-bridge-install.md](guides/revit-bridge-install.md) ·
**Source:** [`RevitBridge/`](../RevitBridge/)

---

## 4D, 5D and 6D

Programme, cost and carbon data link to model elements by shared keys, using plain spreadsheets (one tab,
headers in row 1).

| Dimension | Spreadsheet | Linked by | Result |
|---|---|---|---|
| 4D | Programme | Activity ID | A timeline that plays construction stage by stage in 3D |
| 5D | Cost | Quantity item | Cost from live quantities, for example `[Volume] × [Unit Cost]` |
| 6D | Carbon | Material | Embodied carbon that follows the model |

Calculated columns support formulas with functions such as `ROUND` and `IF`.

<img src="media/screenshots/10-link-programme-cost-carbon.jpg" alt="Linking data" width="49%"> <img src="media/screenshots/11-4d-timeline.jpg" alt="4D timeline" width="49%">

**Video:** [4D, 5D and 6D (0:27)](media/videos/04-4d-5d-6d.mp4)

---

## AI queries and MCP

- **Ask in plain language.** For example, "Which foundations are missing a Mark?" A large language model turns the question into an AEC Data Model GraphQL query, runs it on the live model, and returns the answer with the elements highlighted in 3D.
- **Build with AI through MCP.** An MCP server exposes the hub's own tools (add a chart, KPI card or filter, write a model-checking rule) to an AI assistant, which builds a dashboard for you to review.
- **Grounded and reviewed.** Answers come from the model's real properties, and users review what the AI builds before publishing.

<img src="media/gifs/ai-and-mcp.gif" alt="AI and MCP" width="70%">

**Video:** [AI and MCP (0:29)](media/videos/05-ai-and-mcp.mp4)
