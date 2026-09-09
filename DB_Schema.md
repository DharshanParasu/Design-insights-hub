# Database Schema — Design Insights Hub

## Overview

This document defines the complete relational database schema to replace the current `localStorage`-based persistence with a proper server-side database. The schema is designed to support:

- **Multi-user concurrent access** (multiple team members per project)
- **Temporal trend analysis** (audit snapshots over time)
- **Enterprise/portfolio aggregation** (cross-project KPIs)
- **Full governance configuration** persistence (rule sets, guardrails, disciplines)
- **Dashboard layout & component** storage
- **Clash, defect, and waiver** tracking with audit trails

> [!IMPORTANT]
> **Technology Choice**: Entity Framework Core 8 with **SQLite** for local/dev and **PostgreSQL** for production (Azure). Both are supported by EF Core with zero code changes — only the connection string differs.

---

## Entity Relationship Diagram

```mermaid
erDiagram
    Users ||--o{ ProjectMembers : "has membership"
    Projects ||--o{ ProjectMembers : "has members"
    Projects ||--o{ Dashboards : "contains"
    Projects ||--|| GovernanceConfigs : "has config"
    Projects ||--o{ ProjectScopes : "scoped models"
    Projects ||--o{ AuditSnapshots : "historical audits"
    Projects ||--o{ ClashReports : "clash data"

    GovernanceConfigs ||--o{ Disciplines : "defines"
    GovernanceConfigs ||--o{ Stages : "timeline"
    GovernanceConfigs ||--o{ RuleSets : "compliance"
    GovernanceConfigs ||--o{ Guardrails : "target limits"
    GovernanceConfigs ||--|| PermissionConfig : "role map"

    RuleSets ||--o{ Rules : "contains"
    Dashboards ||--o{ DashboardPages : "multi-page"
    DashboardPages ||--o{ DashboardComponents : "widgets"

    AuditSnapshots ||--o{ AuditModelResults : "per-model"
    AuditModelResults ||--o{ AuditDefects : "issues"
    AuditModelResults ||--o{ GuardrailResults : "target checks"

    AuditDefects ||--o{ DefectWaivers : "exemptions"

    ProjectScopes ||--o{ AuditModelResults : "audited as"
    Disciplines ||--o{ ProjectScopes : "mapped to"
```

---

## Domain 1 — Users & Authentication

### Table: `Users`

Stores Autodesk identity profile. Created on first OAuth login.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `Id` | `GUID` (PK) | NOT NULL, DEFAULT newid() | Internal user ID |
| `AutodeskUserId` | `VARCHAR(128)` | UNIQUE, NOT NULL | Autodesk `sub` from userinfo |
| `Email` | `VARCHAR(256)` | NOT NULL | Autodesk `emailId` |
| `DisplayName` | `VARCHAR(256)` | NOT NULL | Autodesk `userName` |
| `AvatarUrl` | `VARCHAR(512)` | NULL | Profile image URL |
| `Role` | `VARCHAR(32)` | NOT NULL, DEFAULT 'Viewer' | Global platform role: `Admin`, `Editor`, `Viewer` |
| `LastLoginAt` | `TIMESTAMPTZ` | NOT NULL | Last successful login |
| `CreatedAt` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | Account creation |

**Indexes**: `IX_Users_AutodeskUserId` (unique), `IX_Users_Email`

> [!NOTE]
> The user record is upserted on every OAuth callback. Token storage remains client-side (localStorage) — the DB only stores the profile for audit trails and role-based access.

---

## Domain 2 — Projects & ACC Mapping

### Table: `Projects`

Each row maps a local project to an Autodesk Construction Cloud (ACC) project.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `Id` | `GUID` (PK) | NOT NULL | Local project ID |
| `Name` | `VARCHAR(256)` | NOT NULL | ACC project display name |
| `HubId` | `VARCHAR(128)` | NOT NULL | Autodesk hub ID (`b.xxxxxxxx`) |
| `HubName` | `VARCHAR(256)` | NULL | Autodesk hub display name |
| `AccProjectId` | `VARCHAR(128)` | NOT NULL | ACC project ID (`b.xxxxxxxx`) |
| `Description` | `TEXT` | NULL | Optional project description |
| `Status` | `VARCHAR(32)` | NOT NULL, DEFAULT 'Active' | `Active`, `Archived`, `Completed` |
| `CreatedByUserId` | `GUID` (FK → Users) | NOT NULL | Who created the project |
| `CreatedAt` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |
| `UpdatedAt` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

**Indexes**: `IX_Projects_AccProjectId` (unique), `IX_Projects_HubId`

---

### Table: `ProjectMembers`

Links users to projects with a role within that project scope.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `Id` | `GUID` (PK) | NOT NULL | |
| `ProjectId` | `GUID` (FK → Projects) | NOT NULL, ON DELETE CASCADE | |
| `UserId` | `GUID` (FK → Users) | NOT NULL, ON DELETE CASCADE | |
| `ProjectRole` | `VARCHAR(64)` | NOT NULL, DEFAULT 'Viewer' | `Admin`, `Editor`, `Viewer` |
| `JoinedAt` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

**Unique constraint**: `UQ_ProjectMembers_ProjectUser` (`ProjectId`, `UserId`)

---

### Table: `ProjectScopes`

Models (Revit files) selected in Project Settings → Scoped for governance auditing.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `Id` | `GUID` (PK) | NOT NULL | Same as `scope.id` in current JS |
| `ProjectId` | `GUID` (FK → Projects) | NOT NULL, ON DELETE CASCADE | |
| `DisciplineId` | `GUID` (FK → Disciplines) | NULL | Mapped discipline |
| `Name` | `VARCHAR(512)` | NOT NULL | File display name (e.g. `Snowdon_Towers_Structure_Tower.rvt`) |
| `Urn` | `VARCHAR(1024)` | NOT NULL | APS object/version URN |
| `VersionUrn` | `VARCHAR(1024)` | NULL | Specific version URN |
| `FileType` | `VARCHAR(16)` | NOT NULL, DEFAULT 'rvt' | `rvt`, `nwd`, `ifc`, `dwg` |
| `FileSizeBytes` | `BIGINT` | NULL | Raw file size in bytes |
| `CurrentVersion` | `VARCHAR(16)` | NULL | e.g. `v5` |
| `AddedAt` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | When added to scope |

**Indexes**: `IX_ProjectScopes_ProjectId`, `IX_ProjectScopes_Urn`

---

## Domain 3 — Governance & Compliance Configuration

### Table: `GovernanceConfigs`

One-to-one with Project. Stores the governance metadata envelope.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `Id` | `GUID` (PK) | NOT NULL | |
| `ProjectId` | `GUID` (FK → Projects) | UNIQUE, NOT NULL, ON DELETE CASCADE | |
| `Version` | `VARCHAR(16)` | NOT NULL, DEFAULT '2.0' | Schema version |
| `HasConfiguredScopes` | `BOOLEAN` | NOT NULL, DEFAULT false | Whether user explicitly configured scopes |
| `UpdatedAt` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |
| `UpdatedByUserId` | `GUID` (FK → Users) | NULL | Last editor |

---

### Table: `Disciplines`

User-defined discipline registry (Architecture, Structure, MEP, etc.)

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `Id` | `GUID` (PK) | NOT NULL | e.g. `disc-arch` |
| `GovernanceConfigId` | `GUID` (FK → GovernanceConfigs) | NOT NULL, ON DELETE CASCADE | |
| `Name` | `VARCHAR(128)` | NOT NULL | e.g. `Architecture` |
| `Code` | `VARCHAR(8)` | NOT NULL | e.g. `ARC` |
| `Color` | `VARCHAR(9)` | NOT NULL | Hex color e.g. `#38bdf8` |
| `MappedSources` | `JSONB` | NULL | Array of model URNs/names |
| `MappedFileUrns` | `JSONB` | NULL | Array of file URNs |
| `Worksets` | `JSONB` | NULL | Array of workset names |
| `Filters` | `JSONB` | NULL | Array of `{property, operator, value}` filter objects |
| `SortOrder` | `INT` | NOT NULL, DEFAULT 0 | Display ordering |

---

### Table: `Stages`

Project milestones / design stages timeline.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `Id` | `GUID` (PK) | NOT NULL | |
| `GovernanceConfigId` | `GUID` (FK → GovernanceConfigs) | NOT NULL, ON DELETE CASCADE | |
| `Name` | `VARCHAR(256)` | NOT NULL | e.g. `Detailed Design (DD) Package` |
| `Code` | `VARCHAR(64)` | NOT NULL | e.g. `DD_SUBMISSION` |
| `Deadline` | `DATE` | NULL | Target deadline |
| `TargetCompliance` | `INT` | NOT NULL, DEFAULT 90 | % target |
| `Description` | `TEXT` | NULL | |
| `Color` | `VARCHAR(9)` | NOT NULL, DEFAULT '#3b82f6' | |
| `IsCompleted` | `BOOLEAN` | NOT NULL, DEFAULT false | |
| `SortOrder` | `INT` | NOT NULL, DEFAULT 0 | |

---

### Table: `RuleSets`

Grouped compliance rule sets (e.g. "BEP LOD 300 Parameter Compliance").

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `Id` | `GUID` (PK) | NOT NULL | |
| `GovernanceConfigId` | `GUID` (FK → GovernanceConfigs) | NOT NULL, ON DELETE CASCADE | |
| `StageId` | `GUID` (FK → Stages) | NULL | Linked milestone |
| `Name` | `VARCHAR(256)` | NOT NULL | |
| `Description` | `TEXT` | NULL | |
| `Disciplines` | `JSONB` | NULL | Array of discipline names this ruleset applies to |
| `ScopeModelIds` | `JSONB` | NULL | Array of ProjectScope IDs (empty = all) |
| `Filters` | `JSONB` | NULL | Top-level filter group `{logic, conditions}` |
| `CreatedAt` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

---

### Table: `Rules`

Individual compliance rules within a rule set.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `Id` | `GUID` (PK) | NOT NULL | e.g. `r-mark-exists` |
| `RuleSetId` | `GUID` (FK → RuleSets) | NOT NULL, ON DELETE CASCADE | |
| `Name` | `VARCHAR(512)` | NOT NULL | e.g. "Asset 'Mark' property must not be empty" |
| `Property` | `VARCHAR(128)` | NOT NULL | Target BIM property name |
| `Operator` | `VARCHAR(32)` | NOT NULL | `exists`, `not_empty`, `equals`, `contains`, `regex`, `range` |
| `Value` | `VARCHAR(512)` | NULL | Expected value (for equals/regex/range) |
| `Severity` | `VARCHAR(16)` | NOT NULL, DEFAULT 'Error' | `Error`, `Warning`, `Info` |
| `Discipline` | `VARCHAR(128)` | NULL | Single discipline filter |
| `Filters` | `JSONB` | NULL | Element-level filter group `{logic, conditions}` |
| `SortOrder` | `INT` | NOT NULL, DEFAULT 0 | |

---

### Table: `Guardrails`

Target quantity limits (e.g. Concrete Volume Cap ≤ 10,500 m³).

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `Id` | `GUID` (PK) | NOT NULL | |
| `GovernanceConfigId` | `GUID` (FK → GovernanceConfigs) | NOT NULL, ON DELETE CASCADE | |
| `StageId` | `GUID` (FK → Stages) | NULL | |
| `Name` | `VARCHAR(256)` | NOT NULL | e.g. `Structural Concrete Volume Cap` |
| `Category` | `VARCHAR(128)` | NOT NULL | e.g. `Material Budget` |
| `Discipline` | `VARCHAR(128)` | NULL | |
| `ScopeModelIds` | `JSONB` | NULL | |
| `ElementFilter` | `JSONB` | NOT NULL | `{logic, conditions}` |
| `Computation` | `JSONB` | NOT NULL | `{type, function, property}` |
| `TargetValue` | `DECIMAL(18,4)` | NOT NULL | e.g. `10500` |
| `TargetUnit` | `VARCHAR(32)` | NOT NULL | e.g. `m³` |
| `TargetOperator` | `VARCHAR(8)` | NOT NULL | `<=`, `>=`, `range` |
| `TolerancePercent` | `DECIMAL(5,2)` | NOT NULL, DEFAULT 0 | |
| `WarningThresholdPercent` | `DECIMAL(5,2)` | NOT NULL, DEFAULT 85 | |

---

### Table: `PermissionConfig`

Role-based access per governance config (stored as structured JSON arrays).

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `Id` | `GUID` (PK) | NOT NULL | |
| `GovernanceConfigId` | `GUID` (FK → GovernanceConfigs) | UNIQUE, NOT NULL, ON DELETE CASCADE | |
| `AdminRoles` | `JSONB` | NOT NULL | `["Project Admin", "BIM Manager", ...]` |
| `EditorRoles` | `JSONB` | NOT NULL | `["Lead Architect", ...]` |
| `ViewerRoles` | `JSONB` | NOT NULL | `["Project Manager", "Client", ...]` |

---

## Domain 4 — Dashboard Builder

### Table: `Dashboards`

Multi-page dashboard layouts.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `Id` | `GUID` (PK) | NOT NULL | |
| `ProjectId` | `GUID` (FK → Projects) | NOT NULL, ON DELETE CASCADE | |
| `Name` | `VARCHAR(256)` | NOT NULL | |
| `Description` | `TEXT` | NULL | |
| `ActivePageId` | `GUID` | NULL | Currently selected page |
| `ProjectData` | `JSONB` | NULL | `{model, sources, calculations, validationRules, schemaConfig}` |
| `Thumbnail` | `VARCHAR(16)` | NULL | Emoji or icon key |
| `CreatedByUserId` | `GUID` (FK → Users) | NULL | |
| `CreatedAt` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |
| `UpdatedAt` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

**Unique constraint**: `UQ_Dashboards_ProjectName` (`ProjectId`, `Name`) — prevent duplicate names per project.

---

### Table: `DashboardPages`

Individual pages within a multi-page dashboard.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `Id` | `GUID` (PK) | NOT NULL | |
| `DashboardId` | `GUID` (FK → Dashboards) | NOT NULL, ON DELETE CASCADE | |
| `Name` | `VARCHAR(128)` | NOT NULL | e.g. `Page 1` |
| `SortOrder` | `INT` | NOT NULL, DEFAULT 0 | |
| `Layout` | `JSONB` | NOT NULL | react-grid-layout array: `[{i, x, y, w, h}]` |

---

### Table: `DashboardComponents`

Individual chart/widget instances on a dashboard page.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `Id` | `GUID` (PK) | NOT NULL | e.g. `viewer-xxxxx` |
| `PageId` | `GUID` (FK → DashboardPages) | NOT NULL, ON DELETE CASCADE | |
| `Type` | `VARCHAR(32)` | NOT NULL | `viewer`, `pie`, `bar`, `line`, `kpi`, `table`, `donut`, `treemap`, `health`, `issues`, `milestone`, `schedule`, `modelchecker`, `targetguardrail`, `modeldiff`, `levels`, `clash` |
| `Config` | `JSONB` | NOT NULL | Component-specific config: `{title, property, groupBy, filter, ...}` |
| `SortOrder` | `INT` | NOT NULL, DEFAULT 0 | |

---

## Domain 5 — Audit Snapshots & Health Trends

> [!TIP]
> This is the **key domain for trend analysis**. Every time an audit runs (headless or viewer-based), a timestamped snapshot is saved. This enables week-over-week trend charts, regression detection, and enterprise-level aggregation.

### Table: `AuditSnapshots`

A point-in-time project-level audit run.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `Id` | `GUID` (PK) | NOT NULL | |
| `ProjectId` | `GUID` (FK → Projects) | NOT NULL, ON DELETE CASCADE | |
| `TriggeredByUserId` | `GUID` (FK → Users) | NULL | |
| `AuditType` | `VARCHAR(32)` | NOT NULL | `headless`, `viewer`, `scheduled`, `ci_cd` |
| `OverallScore` | `INT` | NOT NULL | 0–100 composite compliance score |
| `TotalElements` | `INT` | NOT NULL | Total BIM elements audited |
| `TotalChecks` | `INT` | NOT NULL | Total rule evaluations performed |
| `TotalIssues` | `INT` | NOT NULL | Count of non-compliant findings |
| `DisciplineScores` | `JSONB` | NOT NULL | `{"Architecture": 81, "Structure": 94, ...}` |
| `DisciplineStats` | `JSONB` | NOT NULL | `{"Architecture": {total, passing, failing, issues}}` |
| `DiffSummary` | `JSONB` | NULL | `{resolved, regressions, persistent, netScoreGain}` |
| `SnapshotAt` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | Audit timestamp |

**Indexes**: `IX_AuditSnapshots_ProjectId_SnapshotAt` (composite, for trend queries)

---

### Table: `AuditModelResults`

Per-model results within a snapshot (one row per model per audit).

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `Id` | `GUID` (PK) | NOT NULL | |
| `AuditSnapshotId` | `GUID` (FK → AuditSnapshots) | NOT NULL, ON DELETE CASCADE | |
| `ProjectScopeId` | `GUID` (FK → ProjectScopes) | NOT NULL | Which scoped model |
| `HealthScore` | `INT` | NOT NULL | 0–100 |
| `HealthGrade` | `VARCHAR(32)` | NOT NULL | `Healthy`, `Needs Attention`, `Critical` |
| `AuditedVersion` | `VARCHAR(16)` | NULL | e.g. `v5` |
| `TotalElements` | `INT` | NOT NULL | |
| `ModelElements` | `INT` | NOT NULL | |
| `AnnotativeElements` | `INT` | NOT NULL | |
| `WarningsCount` | `INT` | NOT NULL, DEFAULT 0 | |
| `DuplicateElements` | `INT` | NOT NULL, DEFAULT 0 | |
| `InPlaceFamilies` | `INT` | NOT NULL, DEFAULT 0 | |
| `PurgeableUnused` | `INT` | NOT NULL, DEFAULT 0 | |
| `CadImports` | `INT` | NOT NULL, DEFAULT 0 | |
| `UnpinnedLinks` | `INT` | NOT NULL, DEFAULT 0 | |
| `GenericModels` | `INT` | NOT NULL, DEFAULT 0 | |
| `UnconnectedMep` | `INT` | NOT NULL, DEFAULT 0 | |
| `ViewsNotOnSheetsPct` | `DECIMAL(5,2)` | NOT NULL, DEFAULT 0 | |
| `FileSizeMb` | `DECIMAL(10,2)` | NULL | |

**Indexes**: `IX_AuditModelResults_SnapshotId`, `IX_AuditModelResults_ScopeId`

---

### Table: `AuditDefects`

Individual non-compliance findings (BEP parameter failures, hygiene issues).

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `Id` | `GUID` (PK) | NOT NULL | |
| `AuditModelResultId` | `GUID` (FK → AuditModelResults) | NOT NULL, ON DELETE CASCADE | |
| `ElementDbId` | `INT` | NOT NULL | Viewer element dbId |
| `ElementExternalId` | `VARCHAR(128)` | NULL | Revit UniqueId / GUID |
| `ElementName` | `VARCHAR(512)` | NOT NULL | e.g. `Door D-104 (Level 2 Corridor)` |
| `Category` | `VARCHAR(128)` | NULL | Revit category |
| `Level` | `VARCHAR(128)` | NULL | Level / floor |
| `Discipline` | `VARCHAR(128)` | NULL | |
| `RuleId` | `VARCHAR(128)` | NULL | FK-like reference to the rule |
| `RuleName` | `VARCHAR(512)` | NOT NULL | Human-readable rule description |
| `Severity` | `VARCHAR(16)` | NOT NULL | `error`, `warning`, `info` |
| `Status` | `VARCHAR(16)` | NOT NULL, DEFAULT 'open' | `open`, `resolved`, `regression`, `waived` |
| `Property` | `VARCHAR(128)` | NULL | Property that failed |
| `ExpectedValue` | `VARCHAR(512)` | NULL | What was expected |
| `FoundValue` | `VARCHAR(512)` | NULL | What was actually found |
| `AssigneeUserId` | `GUID` (FK → Users) | NULL | Assigned reviewer |
| `AssigneeName` | `VARCHAR(256)` | NULL | Fallback display name |
| `Notes` | `TEXT` | NULL | Review notes |

**Indexes**: `IX_AuditDefects_ModelResultId`, `IX_AuditDefects_Status`

---

### Table: `DefectWaivers`

Authorized exemptions for specific defects.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `Id` | `GUID` (PK) | NOT NULL | |
| `AuditDefectId` | `GUID` (FK → AuditDefects) | NOT NULL, ON DELETE CASCADE | |
| `WaiverCategory` | `VARCHAR(64)` | NOT NULL | e.g. `Client Approved`, `Design Intent` |
| `Reason` | `TEXT` | NOT NULL | Justification |
| `WaivedByUserId` | `GUID` (FK → Users) | NOT NULL | |
| `WaivedByName` | `VARCHAR(256)` | NOT NULL | Display name snapshot |
| `WaivedAt` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

---

### Table: `GuardrailResults`

Target guardrail evaluation results per audit snapshot.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `Id` | `GUID` (PK) | NOT NULL | |
| `AuditSnapshotId` | `GUID` (FK → AuditSnapshots) | NOT NULL, ON DELETE CASCADE | |
| `GuardrailId` | `GUID` (FK → Guardrails) | NOT NULL | Which guardrail was checked |
| `CurrentValue` | `DECIMAL(18,4)` | NOT NULL | Computed aggregation result |
| `TargetValue` | `DECIMAL(18,4)` | NOT NULL | Snapshot of the target at audit time |
| `Percentage` | `INT` | NOT NULL | Current / Target × 100 |
| `Status` | `VARCHAR(16)` | NOT NULL | `safe`, `warning`, `breach` |
| `DeltaText` | `VARCHAR(128)` | NULL | e.g. `🟢 SAFE (-19%)` |

---

## Domain 6 — Clash Coordination

### Table: `ClashReports`

Imported clash test data (from Navisworks XML or ACC Model Coordination API).

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `Id` | `GUID` (PK) | NOT NULL | |
| `ProjectId` | `GUID` (FK → Projects) | NOT NULL, ON DELETE CASCADE | |
| `TestName` | `VARCHAR(256)` | NOT NULL | |
| `SelectionAName` | `VARCHAR(256)` | NULL | |
| `SelectionBName` | `VARCHAR(256)` | NULL | |
| `Source` | `VARCHAR(32)` | NOT NULL, DEFAULT 'navisworks_xml' | `navisworks_xml`, `acc_api`, `bcf` |
| `TotalClashes` | `INT` | NOT NULL, DEFAULT 0 | |
| `NewCount` | `INT` | NOT NULL, DEFAULT 0 | |
| `ActiveCount` | `INT` | NOT NULL, DEFAULT 0 | |
| `ReviewedCount` | `INT` | NOT NULL, DEFAULT 0 | |
| `ApprovedCount` | `INT` | NOT NULL, DEFAULT 0 | |
| `ImportedByUserId` | `GUID` (FK → Users) | NULL | |
| `ImportedAt` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |
| `RawData` | `JSONB` | NULL | Full parsed clash array for detail drill-down |

---

## Domain 7 — Health Goals & Hygiene Rules

### Table: `HealthGoals`

Per-project health target thresholds.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `Id` | `GUID` (PK) | NOT NULL | |
| `ProjectId` | `GUID` (FK → Projects) | UNIQUE, NOT NULL, ON DELETE CASCADE | |
| `MaxWarnings` | `INT` | NOT NULL, DEFAULT 100 | |
| `MaxDuplicates` | `INT` | NOT NULL, DEFAULT 0 | |
| `MaxInPlaceFamilies` | `INT` | NOT NULL, DEFAULT 0 | |
| `MaxPurgeable` | `INT` | NOT NULL, DEFAULT 100 | |
| `MaxCadImports` | `INT` | NOT NULL, DEFAULT 0 | |
| `MaxUnconnectedMep` | `INT` | NOT NULL, DEFAULT 0 | |
| `MaxUnenclosedRooms` | `INT` | NOT NULL, DEFAULT 0 | |
| `MaxUnplacedRooms` | `INT` | NOT NULL, DEFAULT 0 | |
| `MaxViewsNotOnSheetsPct` | `DECIMAL(5,2)` | NOT NULL, DEFAULT 20 | |
| `MaxFamiliesOver5Mb` | `INT` | NOT NULL, DEFAULT 0 | |
| `MaxCustomObjectStyles` | `INT` | NOT NULL, DEFAULT 50 | |
| `UpdatedAt` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

---

### Table: `HygieneRuleConfigs`

Per-project hygiene rule configurations (duplicates, in-place families, etc.)

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `Id` | `GUID` (PK) | NOT NULL | |
| `ProjectId` | `GUID` (FK → Projects) | UNIQUE, NOT NULL, ON DELETE CASCADE | |
| `RulesJson` | `JSONB` | NOT NULL | Full hygiene rules config matching `DEFAULT_HYGIENE_RULES` shape |
| `UpdatedAt` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

---

## Key Query Patterns Enabled

### Trend Analysis (Project Level)
```sql
-- Health score trend for a project over the last 12 weeks
SELECT s.SnapshotAt, s.OverallScore, s.TotalIssues
FROM AuditSnapshots s
WHERE s.ProjectId = @projectId
ORDER BY s.SnapshotAt DESC
LIMIT 12;
```

### Per-Model Health Over Time
```sql
-- Track one model's health score across audit runs
SELECT s.SnapshotAt, mr.HealthScore, mr.DuplicateElements, mr.WarningsCount
FROM AuditModelResults mr
JOIN AuditSnapshots s ON mr.AuditSnapshotId = s.Id
WHERE mr.ProjectScopeId = @modelScopeId
ORDER BY s.SnapshotAt;
```

### Enterprise / Portfolio Dashboard
```sql
-- All active projects with latest audit score
SELECT p.Name, p.Status, latest.OverallScore, latest.TotalIssues, latest.SnapshotAt
FROM Projects p
CROSS APPLY (
    SELECT TOP 1 s.OverallScore, s.TotalIssues, s.SnapshotAt
    FROM AuditSnapshots s
    WHERE s.ProjectId = p.Id
    ORDER BY s.SnapshotAt DESC
) latest
WHERE p.Status = 'Active'
ORDER BY latest.OverallScore ASC;
```

### Defect Resolution Rate
```sql
-- Weekly defect resolution velocity
SELECT DATE_TRUNC('week', s.SnapshotAt) AS week,
       SUM((s.DiffSummary->>'resolved')::int) AS resolved,
       SUM((s.DiffSummary->>'regressions')::int) AS regressions
FROM AuditSnapshots s
WHERE s.ProjectId = @projectId
GROUP BY week
ORDER BY week;
```

---

## localStorage → Database Migration Map

| Current localStorage Key | Target Table(s) |
|---|---|
| `analytical_hub_projects` | `Projects` + `ProjectMembers` |
| `analytical_hub_dashboards` | `Dashboards` + `DashboardPages` + `DashboardComponents` |
| `dih_governance_{projectId}` | `GovernanceConfigs` + `Disciplines` + `Stages` + `RuleSets` + `Rules` + `Guardrails` + `PermissionConfig` |
| `dih_audit_report_{projectId}` | `AuditSnapshots` + `AuditModelResults` + `AuditDefects` + `GuardrailResults` |
| `dih_headless_audit_{projectId}_matrix` | `ProjectScopes` + latest `AuditModelResults` |
| `dih_headless_audit_{projectId}_model_{modelId}` | `AuditModelResults` + `AuditDefects` |
| `dih_health_goals_{projectId}` | `HealthGoals` |
| `dih_hygiene_rules_{projectId}` | `HygieneRuleConfigs` |
| `aps_access_token` / `aps_token_expiry` | **Stays in localStorage** (client-side session token) |

---

## Open Questions

> [!IMPORTANT]
> **Q1: Database engine for initial development?**
> Recommendation is **SQLite** for local dev (zero-config, file-based) with **PostgreSQL** for Azure deployment. EF Core abstracts both identically. Should we start with SQLite?

> [!IMPORTANT]
> **Q2: Should the frontend continue using localStorage as a cache layer with server sync, or switch to direct API calls?**
> Recommendation: **Hybrid** — keep localStorage as a fast read cache, but all writes go through API → DB. The frontend services (`storageService.js`, `governanceService.js`, `headlessAuditService.js`) would be refactored to call REST endpoints that the C# backend serves.

> [!IMPORTANT]
> **Q3: Audit snapshot retention policy?**
> Should we keep unlimited history, or cap at N snapshots per project (e.g. last 52 weeks)? Enterprise trend queries get heavy with unlimited data.

> [!IMPORTANT]
> **Q4: Multi-tenancy model?**
> Currently single-tenant. Should we add an `OrganizationId` column to `Projects` and `Users` for future multi-org support (e.g. Company vs. client organizations)?

---

## Proposed Implementation Plan

### Phase 1 — EF Core Setup & Data Layer (Backend)

#### [NEW] `Data/AppDbContext.cs`
EF Core DbContext with all 18 DbSet<T> declarations, relationships configured in `OnModelCreating`, and value converters for JSONB columns.

#### [NEW] `Data/Entities/*.cs`
18 C# entity classes matching the tables above (User, Project, ProjectMember, ProjectScope, GovernanceConfig, Discipline, Stage, RuleSet, Rule, Guardrail, PermissionConfig, Dashboard, DashboardPage, DashboardComponent, AuditSnapshot, AuditModelResult, AuditDefect, DefectWaiver, GuardrailResult, ClashReport, HealthGoal, HygieneRuleConfig).

#### [MODIFY] `designinsightshub.csproj`
Add NuGet packages:
- `Microsoft.EntityFrameworkCore.Sqlite` (dev)
- `Microsoft.EntityFrameworkCore.Design` (migrations tooling)
- `Npgsql.EntityFrameworkCore.PostgreSQL` (production)

#### [MODIFY] `Program.cs`
Register `AppDbContext` in DI, configure connection string from `.env` / `appsettings.json`.

#### [NEW] `Migrations/` 
EF Core code-first migrations.

---

### Phase 2 — REST API Controllers

#### [NEW] `Controllers/ProjectsController.cs`
CRUD for Projects + ProjectMembers.

#### [NEW] `Controllers/GovernanceController.cs`
Full governance CRUD: disciplines, stages, rule sets, rules, guardrails.

#### [NEW] `Controllers/DashboardsController.cs`
Dashboard CRUD with pages and components.

#### [NEW] `Controllers/AuditController.cs`
Audit snapshot creation, trend queries, defect management, waivers.

#### [NEW] `Controllers/UsersController.cs`
User profile, role management.

---

### Phase 3 — Frontend Service Refactor

Refactor `storageService.js`, `governanceService.js`, `headlessAuditService.js` to call REST API endpoints instead of localStorage directly. Keep localStorage as read-through cache.

---

## Verification Plan

### Automated Tests
- `dotnet build` — Zero compilation errors
- `dotnet ef migrations add InitialCreate` — Migration generates without errors
- `dotnet ef database update` — Database creates with all tables, FKs, indexes

### Manual Verification
- Swagger UI at `http://localhost:8080/swagger` shows all new API endpoints
- CRUD operations via Swagger return correct HTTP status codes
- Frontend continues to function with the new API-backed services
