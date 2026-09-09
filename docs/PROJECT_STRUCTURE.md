# Project Structure Guide - Design Insights Hub

**Last Updated:** 2026-09-09  
**Version:** 1.0.0

---

## 📋 Directory Overview

```
design-insights-hub/
├── ClientApp/                          # React Frontend Application
│   ├── src/
│   │   ├── components/                 # React Components
│   │   │   ├── charts/                 # Data visualization components
│   │   │   ├── common/                 # Reusable UI components
│   │   │   ├── dashboard/              # Dashboard builder & viewer
│   │   │   ├── governance/             # Governance features
│   │   │   ├── overview/               # Overview page
│   │   │   ├── projects/               # Project management
│   │   │   └── viewer/                 # 3D viewer & model display
│   │   ├── services/                   # Business logic services
│   │   ├── utils/                      # Utility functions
│   │   ├── context/                    # React Context providers
│   │   ├── config/                     # App configuration
│   │   ├── styles/                     # Global styles
│   │   ├── assets/                     # Static assets
│   │   ├── App.jsx                     # Root component
│   │   └── main.jsx                    # App entry point
│   ├── public/                         # Static files & branding
│   ├── package.json                    # npm dependencies
│   ├── vite.config.js                  # Vite build configuration
│   ├── index.html                      # HTML template
│   └── eslint.config.js                # ESLint rules
│
├── Controllers/                        # ASP.NET Core API Controllers
│   ├── AccountController.cs            # User account management
│   ├── AuthController.cs               # Authentication & authorization
│   ├── ProjectsController.cs           # Project CRUD operations
│   ├── DashboardsController.cs         # Dashboard management
│   ├── GovernanceController.cs         # BIM governance features
│   ├── AuditController.cs              # Audit trail API
│   └── UsersController.cs              # User management
│
├── Data/                               # Entity Framework & Database
│   ├── AppDbContext.cs                 # EF Core DbContext
│   └── Entities/                       # Database models
│       ├── User.cs                     # User entity
│       ├── Project.cs                  # Project entity
│       ├── Dashboard.cs                # Dashboard entity
│       ├── AuditDefect.cs              # Audit defect records
│       ├── ClashReport.cs              # Clash detection reports
│       ├── GovernanceConfig.cs         # Governance rules
│       ├── RuleSet.cs & Rule.cs        # BIM rules & rulesets
│       ├── GuardrailResult.cs          # Quality guardrails
│       ├── HealthGoal.cs               # Model health goals
│       └── [Other entities...]         # Additional data models
│
├── Migrations/                         # EF Core Database Migrations
│   ├── 20260909090653_InitialCreate.cs
│   └── AppDbContextModelSnapshot.cs
│
├── Pages/                              # Razor Pages (if applicable)
│   ├── Error.cshtml                    # Error page
│   └── _ViewImports.cshtml             # View configuration
│
├── Properties/                         # Application Properties
│   └── launchSettings.json             # Launch configuration
│
├── archive/                            # Legacy/Archived Materials
│   ├── presentations/                  # Pitch decks, proposals, etc.
│   │   ├── *.pptx                      # PowerPoint presentations
│   │   ├── *.html                      # HTML presentations
│   │   ├── *.md                        # Markdown documents
│   │   └── *.docx                      # Word documents
│   ├── deployments/                    # Legacy deployment packages
│   │   └── deploy-*.zip                # Previous deployment files
│   └── ai-coding/                      # AI tool configurations
│       └── .cursorrules                # Cursor IDE rules
│
├── docs/                               # Project Documentation
│   ├── CHANGELOG_v1.0.0.md             # Release changelog
│   ├── PROJECT_STRUCTURE.md            # This file
│   ├── architecture_*.html             # Architecture documentation
│   └── interactive_*.html              # Interactive demos
│
├── publish/                            # ASP.NET Core Build Output
│   ├── designinsightshub.dll           # Compiled application
│   ├── designinsightshub.exe           # Executable
│   └── [Dependencies & assets]
│
├── Program.cs                          # Application startup configuration
├── designinsightshub.csproj            # C# project file
├── DB_Schema.md                        # Database schema documentation
├── AZURE_HANDOVER_GUIDE.md             # Azure deployment guide
├── azure-pipelines.yml                 # CI/CD pipeline configuration
├── .gitignore                          # Git ignore rules
├── appsettings.json                    # Application settings
├── appsettings.Development.json        # Development settings
└── deploy-azure.ps1                    # Azure deployment script
```

---

## 🗂️ Component Directory Details

### ClientApp/src/components/

#### **charts/** - Data Visualization
Reusable chart and data visualization components:
- `BarChart.jsx` - Horizontal/vertical bar charts
- `LineChart.jsx` - Time-series line graphs
- `PieChart.jsx` - Pie and donut charts
- `DonutChart.jsx` - Donut chart variant
- `TreemapChart.jsx` - Hierarchical treemap
- `DataTable.jsx` - Sortable data table
- `IssuesTable.jsx` - Issues/defects table
- `ClashInspector.jsx` - Clash detection viewer
- `ModelChecker.jsx` - Model validation results
- `HealthScorecard.jsx` - KPI health metrics
- `KPICard.jsx` - Key performance indicator card
- `ScheduleVisual.jsx` - Timeline/schedule viewer
- `LevelsGrid.jsx` - BIM levels grid
- `MilestoneTracker.jsx` - Project milestone tracking
- `ModelDiffCard.jsx` - Model version comparison
- `TargetGuardrailCard.jsx` - Guardrail status display

#### **common/** - Shared UI Components
Reusable components used across the app:
- `Header.jsx` - Application header
- `Sidebar.jsx` - Navigation sidebar
- `ThemeToggle.jsx` - Light/dark mode switcher
- `PropertyAutocomplete.jsx` - Property search/selection
- `MultiSelectDropdown.jsx` - Multi-select dropdown
- `ThemedSelect.jsx` - Themed select component
- `ThemedCombobox.jsx` - Themed combobox
- `index.js` - Component exports

#### **dashboard/** - Dashboard Builder
Dashboard creation and viewing:
- `DashboardBuilder.jsx` - Builder interface for creating dashboards
- `DashboardView.jsx` - Display mode for dashboards
- `DataSourcesPanel.jsx` - Configure data sources
- `FormulaBuilder.jsx` - Build custom formulas
- `PropertyFilter.jsx` - Filter by properties
- `SchemaTable.jsx` - Display schema/metadata

#### **governance/** - BIM Governance
Governance and compliance features:
- `ProjectSettingsPage.jsx` - Project governance settings
- `ModelReviewPage.jsx` - Model review & approval
- `FolderWatchFilterModal.jsx` - Folder monitoring setup

#### **overview/** - Dashboard Overview
- `OverviewPage.jsx` - Main dashboard overview
- `DashboardCard.jsx` - Dashboard summary card

#### **projects/** - Project Management
- `ProjectsPage.jsx` - Project list and management

#### **viewer/** - 3D Model Viewer
APS (Autodesk Platform Services) viewer integration:
- `APSViewer.jsx` - Main 3D viewer component
- `APSModelSelector.jsx` - Model selection interface
- `FileExplorer.jsx` - File/model browser
- `RevitSyncPanel.jsx` - Revit synchronization panel

---

## 🔧 Services Directory

Located in `ClientApp/src/services/`, these handle business logic:

- **`apsService.js`** - Autodesk Platform Services API integration
- **`analyticsService.js`** - Analytics and metrics
- **`clashService.js`** - Clash detection operations
- **`governanceService.js`** - Governance rules and enforcement
- **`multiModelService.js`** - Multi-model operations
- **`revitBridgeService.js`** - Revit add-in bridge communication
- **`storageService.js`** - Local/cloud storage operations
- **`headlessAuditService.js`** - Headless audit execution
- **`offlineSyncQueue.js`** - Offline synchronization queue

---

## 🔌 Utilities Directory

Located in `ClientApp/src/utils/`, specialized tools:

- **`exportUtils.js`** - Export data to various formats
- **`formulaCompiler.js`** - Compile custom formulas
- **`formulaFunctions.js`** - Built-in formula functions
- **`formulaValidator.js`** - Validate formula syntax
- **`bimModelProperties.js`** - BIM model property utilities
- **`ruleEvaluator.js`** - Evaluate governance rules

---

## 🗄️ Backend Models (Data/Entities/)

### Core Entities

| Entity | Purpose |
|--------|---------|
| `User.cs` | User accounts and profiles |
| `Project.cs` | BIM projects |
| `ProjectMember.cs` | Project team members |
| `ProjectScope.cs` | Project scope definitions |
| `Dashboard.cs` | Custom dashboards |
| `DashboardPage.cs` | Dashboard pages |
| `DashboardComponent.cs` | Dashboard widgets |

### Audit & Compliance

| Entity | Purpose |
|--------|---------|
| `AuditSnapshot.cs` | Audit execution snapshots |
| `AuditDefect.cs` | Identified defects |
| `AuditModelResult.cs` | Per-model audit results |
| `DefectWaiver.cs` | Defect approvals/waivers |

### BIM Governance

| Entity | Purpose |
|--------|---------|
| `GovernanceConfig.cs` | Governance settings |
| `RuleSet.cs` | Collections of rules |
| `Rule.cs` | Individual governance rules |
| `HygieneRuleConfig.cs` | Model hygiene rules |
| `GuardrailResult.cs` | Quality guardrail results |
| `HealthGoal.cs` | Model health objectives |

### Reference Data

| Entity | Purpose |
|--------|---------|
| `Discipline.cs` | Building disciplines (Arch, Struct, MEP) |
| `Stage.cs` | Project stages |
| `ClashReport.cs` | Clash detection reports |
| `PermissionConfig.cs` | Role-based permissions |

---

## 🎯 API Controllers

### Structure: `Controllers/[FeatureName]Controller.cs`

#### AccountController
- **GET** `/api/account/profile` - Get user profile
- **PUT** `/api/account/profile` - Update profile
- **POST** `/api/account/change-password` - Change password

#### AuthController
- **POST** `/api/auth/login` - Login
- **POST** `/api/auth/logout` - Logout
- **POST** `/api/auth/refresh` - Refresh token
- **GET** `/api/auth/validate` - Validate token

#### ProjectsController
- **GET** `/api/projects` - List projects
- **GET** `/api/projects/{id}` - Get project details
- **POST** `/api/projects` - Create project
- **PUT** `/api/projects/{id}` - Update project
- **DELETE** `/api/projects/{id}` - Delete project

#### DashboardsController
- **GET** `/api/dashboards` - List dashboards
- **GET** `/api/dashboards/{id}` - Get dashboard
- **POST** `/api/dashboards` - Create dashboard
- **PUT** `/api/dashboards/{id}` - Update dashboard
- **DELETE** `/api/dashboards/{id}` - Delete dashboard

#### GovernanceController
- **GET** `/api/governance/rules` - Get rules
- **POST** `/api/governance/rules` - Create rule
- **POST** `/api/governance/audit` - Run audit
- **GET** `/api/governance/results` - Get audit results

#### AuditController
- **GET** `/api/audit/history` - Audit history
- **GET** `/api/audit/{id}` - Get audit details
- **POST** `/api/audit/defects/{id}/waive` - Waive defect

#### UsersController
- **GET** `/api/users` - List users
- **GET** `/api/users/{id}` - Get user
- **POST** `/api/users` - Create user
- **PUT** `/api/users/{id}` - Update user
- **DELETE** `/api/users/{id}` - Delete user

---

## 📦 Configuration Files

### Frontend (ClientApp/)
- **`package.json`** - React/npm dependencies
- **`vite.config.js`** - Vite build settings, aliases, plugins
- **`eslint.config.js`** - Code quality rules
- **`index.html`** - HTML entry point

### Backend (Root)
- **`Program.cs`** - ASP.NET Core startup configuration
  - Dependency injection setup
  - Middleware configuration
  - API routing
  - Database initialization

- **`designinsightshub.csproj`** - C# project configuration
  - NuGet package dependencies
  - Build targets
  - Framework version

- **`appsettings.json`** - Application settings
  - Database connection
  - Logging configuration
  - Authentication settings
  - Feature flags

- **`appsettings.Development.json`** - Development overrides

### CI/CD
- **`azure-pipelines.yml`** - Azure DevOps pipeline
  - Build stages
  - Test execution
  - Deployment steps

---

## 🗂️ Archive Directory

### presentations/
Legacy presentation materials (not part of active development):
- Sales pitches and decks
- ROI analysis documents
- Requirement capture presentations
- Business case documentation
- Video walkthroughs and demos
- Theme guides and branding
- Shark tank pitch content
- Speaker notes and scripts

### deployments/
Legacy deployment packages (kept for reference):
- `deploy-full.zip` - Complete deployment package
- `deploy-manual.zip` - Manual deployment guide
- `deploy.zip` - Standard deployment
- `deployment-package.zip` - Legacy package

### ai-coding/
AI tool configurations:
- `.cursorrules` - Cursor IDE rules for this project

---

## 📖 Documentation

All documentation is stored in `docs/`:

- **`CHANGELOG_v1.0.0.md`** - Release notes and changes
- **`PROJECT_STRUCTURE.md`** - This file
- **`architecture_diagram.html`** - Visual architecture
- **`architecture_one_pager.html`** - Quick reference
- **`architecture_summary.html`** - Architecture overview
- **`interactive_multilevel_builder_demo.html`** - Demo of builder
- **`DB_Schema.md`** - Database schema reference
- **`AZURE_HANDOVER_GUIDE.md`** - Azure deployment instructions
- **`../AZURE_DEVOPS-CICD-GUIDE.md`** - CI/CD setup guide
- **`.agent/rules/ui-ux-guidelines.md`** - UI/UX standards

---

## 🚀 Quick Start

### Development Setup
```bash
# Frontend
cd ClientApp
npm install
npm run dev

# Backend (requires .NET 8+)
dotnet restore
dotnet build
dotnet run

# Database
dotnet ef database update
```

### Build for Production
```bash
# Frontend
cd ClientApp
npm run build

# Backend
dotnet publish -c Release
```

### Database Migrations
```bash
# Create new migration
dotnet ef migrations add [MigrationName]

# Apply migrations
dotnet ef database update

# Roll back
dotnet ef database update [PreviousMigration]
```

---

## 🔐 Configuration & Secrets

Store sensitive data in:
- `appsettings.Development.json` (local, not in git)
- Azure Key Vault (production)
- Environment variables

Never commit:
- API keys
- Database credentials
- Authentication tokens
- Personal settings

---

## 📊 Development Workflow

### Making Changes
1. Create feature branch: `git checkout -b feature/your-feature`
2. Update relevant components/services
3. Test changes locally
4. Commit changes: `git commit -am "feat: your feature"`
5. Push branch: `git push origin feature/your-feature`
6. Create pull request

### Release Process
1. Create release branch: `git checkout -b release/v1.x.x`
2. Update version numbers
3. Update CHANGELOG
4. Create pull request to `main`
5. After approval, merge and tag: `git tag v1.x.x`

---

## 🔍 Finding Things

| Looking for... | Location |
|---|---|
| A specific React component | `ClientApp/src/components/[category]/` |
| Business logic | `ClientApp/src/services/` |
| Database model | `Data/Entities/[EntityName].cs` |
| API endpoint | `Controllers/[FeatureName]Controller.cs` |
| Configuration | `appsettings.json` or `vite.config.js` |
| Documentation | `docs/` |
| Archive materials | `archive/` |

---

## 📝 File Naming Conventions

### React Components
- **File:** `PascalCase.jsx` (e.g., `DashboardBuilder.jsx`)
- **Folder:** `lowercase-with-dashes` (e.g., `common/`, `charts/`)

### C# Files
- **File:** `PascalCase.cs` (e.g., `ProjectsController.cs`)
- **Namespace:** PascalCase (e.g., `DesignInsightsHub.Controllers`)

### Services/Utils
- **File:** `camelCase.js` (e.g., `apsService.js`, `exportUtils.js`)

### Configuration
- **File:** `lowercase.json` (e.g., `appsettings.json`, `vite.config.js`)

---

**Last Updated:** 2026-09-09  
**Version:** 1.0.0  
**Maintainer:** Design Insights Hub Team
