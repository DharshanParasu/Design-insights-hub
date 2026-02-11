# Design Idea: AEC Model Checker & Multi-Page Dashboards

## 1. Multi-Page Dashboard Architecture
To support multiple "pages" within a single dashboard project, we can shift from a flat component list to a nested structure.

### Option A: Page Collection (Recommended)
Restructure the dashboard state to include an array of `pages`.
```json
{
  "id": "dash-123",
  "name": "Project Health",
  "activePageIndex": 0,
  "pages": [
    { "name": "Overview", "layout": [...], "components": [...] },
    { "name": "Model Health", "layout": [...], "components": [...] }
  ]
}
```
*   **UI:** **Flexible Bottom Tabs** (Excel-style).
    *   **Feature:** Users can click a `+` button to create a new page, rename pages, and delete pages.
    *   **Architecture:** Each page maintains its own `layout` and `components` array.
*   **Pros:** One "Save" action persists the whole project; easy to share a multi-faceted dashboard via one link.
*   **Cons:** Requires updating the rendering loop in `DashboardView` and `DashboardBuilder` to filter by `activePageId`.

### Option B: Route-based Pages
Each "page" is a separate dashboard entry in storage, but they share a `groupId`.
* **Pros:** Simpler code; no data structure changes.
* **Cons:** User has to "Link" them together manually.

---

## 2. Model Checker (Standalone)
Since we want this standalone, we can build a high-performance **"Data Health Grid"**.

### Features:
1. **Property Completeness:** A bar/gauge showing % of elements that have "Material", "Level", or "Mark" filled.
2. **Regex Validation:** Define a rule (e.g. `[A-Z]{3}-\d{4}`) and flag elements that don't match.
3. **Health Pulse:** A score from 0-100 based on data quality.
4. **Export Report:** Generate a "To-Fix" list for BIM managers.

## 4. The "Two-Tab" Workflow

To keep the interface clean, we will use a "Setup vs. Results" approach:

### Tab 1: Configuration (In "Manage Sources")
*   **Location:** `Manage Sources` modal -> `Model Checker` tab.
*   **Role:** This is where the BIM Manager defines the **Standards**.
*   **UI:** 
    *   **Rule Grid:** List of rules with property selection and regex patterns.
    *   **Bulk Import:** A "Import Rules (JSON)" button to load pre-defined standard rule sets.
    *   **Json Schema:** Support for a standard structure: `[{ "property": "Mark", "regex": "SC-\\d{3}", "required": true }]`.

### Tab 2+: Flexible Visualization Pages
*   **Location:** Bottom tabs of the dashboard.
*   **Role:** Users can create standard dashboards *or* Model Health pages.
*   **UI:**
    *   **Canvas:** Drag-and-drop area for charts/KPIs.
    *   **Model Health Components:** Specialized components (Health Gauge, Violation Table) that can be mixed with standard charts.

## 5. Requirements Definition

### A. Model Health Metrics
*   **Overall Score:** `(Passed Elements / Total Elements) * 100`.
*   **Completeness:** Identifies "Black Holes" in data (properties that are present but empty).
*   **Compliance:** Pattern matching for naming conventions.

### B. Standard Regex Library (Built-in)
We will provide some "One-Click" patterns:
| Name | Pattern | Example |
| :--- | :--- | :--- |
| Standard Mark | `^[A-Z]{1,2}-\d{3,4}$` | CH-101, B-2005 |
| Asset ID | `^ASSET-\d{6}$` | ASSET-001234 |
| Room Code | `^\d{1,2}\.\d{2}$` | 01.05 |
| Date (ISO) | `^\d{4}-\d{2}-\d{2}$` | 2024-02-10 |

### C. Data Structure Updates (`storageService`)
The current dashboard object will be migrated:
```typescript
interface Dashboard {
    id: string;
    projectId: string;
    name: string;
    // ... other metadata
    activePageId: string;
    pages: {
        id: string;
        name: string;
        layout: Layout[];
        components: ComponentConfig[];
    }[];
}
```

## 6. Technical Architecture

### Model Audit Engine
A new service method `analyticsService.runModelAudit(rules)`:
1.  Iterates through all leaf nodes in the viewer.
2.  Fetches properties for nodes.
3.  Evaluates rules.
4.  Caches the result to avoid re-scanning the model on every tab switch.

---
Validated by User: ✅ 2026-02-10
