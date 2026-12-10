# User guide

A quick, step-by-step guide to using Design Insights Hub. For what each feature does and why, see
[features.md](features.md).

## 1. Sign in and open a project
1. Open the hub and choose **Login with Autodesk**, then **Allow**.
2. The hub lists every Forma (ACC) project you can access. Link a project, or open one you already linked.

## 2. Build a dashboard
1. **Quick Actions › New Dashboard** opens the builder: components on the left, the canvas on the right.
2. **Data Sources › 3D Model**: select the model. **Schema**: untick properties you do not need and set types (Text, Number, Date) so dropdowns stay short and sums work.
3. Drag components onto the canvas. For each widget choose a **Data Attribute**, an **Aggregation** (Count or Sum) and optional **Filters**.
4. **Preview**, then **Save** and **Publish**.

![Dashboard builder](media/screenshots/01-dashboard-builder.jpg)

## 3. Check the model
1. **Data Sources › Model Checker › Create Rule Set**. Give it a name and a filter (for example Category = Structural Foundations).
2. **Add rule**: pick a property and a condition (**Exists**, or a **Pattern** with a regex such as `^ATR`). Repeat, then **Sync & Save Changes**.
3. Add a **Model Health** component to see scores. Open a rule set, click a rule, and failing elements turn red.
4. Use **Import / Export** to reuse rule sets as JSON.

![Model health](media/screenshots/06-model-health.jpg)

## 4. Fix issues in Revit
1. Install the Revit Bridge plugin ([guide](guides/revit-bridge-install.md)) and open the model in Revit.
2. In the hub, under the viewer, choose **Connect**.
3. Use **Colors** to push pass and fail colours, **Highlight** or **Isolate** for selected elements, and **Clear Colors** / **Reset View** when done.

![Revit Bridge](media/screenshots/08-revit-bridge-colours.jpg)

## 5. Add programme, cost and carbon
1. **Data Sources › Metrics › Schedule / Cost / Carbon**: upload a spreadsheet (one tab, headers in row 1).
2. Map a model property to the matching column (for example ActivityID ↔ Activity ID). Matching is exact, including case.
3. **Calculations › Add New Calculation** for derived values such as `[Volume] * [Unit Cost]`.
4. Add a **Schedule Visual** and press play to run the 4D timeline.

![4D timeline](media/screenshots/11-4d-timeline.jpg)

## 6. Ask the AI
Type a question about the model in plain language, or ask the AI assistant to build a dashboard. Review what
it creates before publishing.

## Tips
- **Refresh** picks up the latest model after a Revit publish to Forma.
- **Sync** toggles cross-filtering between widgets.
- **Sync to Cloud** saves dashboards to the project so they can be loaded elsewhere with **Load from Cloud**.
