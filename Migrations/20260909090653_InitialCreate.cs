using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace designinsightshub.Migrations
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Users",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    AutodeskUserId = table.Column<string>(type: "TEXT", maxLength: 128, nullable: false),
                    Email = table.Column<string>(type: "TEXT", maxLength: 256, nullable: false),
                    DisplayName = table.Column<string>(type: "TEXT", maxLength: 256, nullable: false),
                    AvatarUrl = table.Column<string>(type: "TEXT", maxLength: 512, nullable: true),
                    Role = table.Column<string>(type: "TEXT", maxLength: 32, nullable: false),
                    OrganizationId = table.Column<string>(type: "TEXT", maxLength: 128, nullable: true),
                    LastLoginAt = table.Column<DateTime>(type: "TEXT", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Users", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Projects",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    Name = table.Column<string>(type: "TEXT", maxLength: 256, nullable: false),
                    HubId = table.Column<string>(type: "TEXT", maxLength: 128, nullable: false),
                    HubName = table.Column<string>(type: "TEXT", maxLength: 256, nullable: true),
                    AccProjectId = table.Column<string>(type: "TEXT", maxLength: 128, nullable: false),
                    Description = table.Column<string>(type: "text", nullable: true),
                    Status = table.Column<string>(type: "TEXT", maxLength: 32, nullable: false),
                    OrganizationId = table.Column<string>(type: "TEXT", maxLength: 128, nullable: true),
                    CreatedByUserId = table.Column<Guid>(type: "TEXT", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "TEXT", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Projects", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Projects_Users_CreatedByUserId",
                        column: x => x.CreatedByUserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "AuditSnapshots",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    ProjectId = table.Column<Guid>(type: "TEXT", nullable: false),
                    TriggeredByUserId = table.Column<Guid>(type: "TEXT", nullable: true),
                    AuditType = table.Column<string>(type: "TEXT", maxLength: 32, nullable: false),
                    OverallScore = table.Column<int>(type: "INTEGER", nullable: false),
                    TotalElements = table.Column<int>(type: "INTEGER", nullable: false),
                    TotalChecks = table.Column<int>(type: "INTEGER", nullable: false),
                    TotalIssues = table.Column<int>(type: "INTEGER", nullable: false),
                    DisciplineScores = table.Column<string>(type: "TEXT", nullable: false),
                    DisciplineStats = table.Column<string>(type: "TEXT", nullable: false),
                    DiffSummary = table.Column<string>(type: "TEXT", nullable: true),
                    SnapshotAt = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AuditSnapshots", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AuditSnapshots_Projects_ProjectId",
                        column: x => x.ProjectId,
                        principalTable: "Projects",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_AuditSnapshots_Users_TriggeredByUserId",
                        column: x => x.TriggeredByUserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "ClashReports",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    ProjectId = table.Column<Guid>(type: "TEXT", nullable: false),
                    TestName = table.Column<string>(type: "TEXT", maxLength: 256, nullable: false),
                    SelectionAName = table.Column<string>(type: "TEXT", maxLength: 256, nullable: true),
                    SelectionBName = table.Column<string>(type: "TEXT", maxLength: 256, nullable: true),
                    Source = table.Column<string>(type: "TEXT", maxLength: 32, nullable: false),
                    TotalClashes = table.Column<int>(type: "INTEGER", nullable: false),
                    NewCount = table.Column<int>(type: "INTEGER", nullable: false),
                    ActiveCount = table.Column<int>(type: "INTEGER", nullable: false),
                    ReviewedCount = table.Column<int>(type: "INTEGER", nullable: false),
                    ApprovedCount = table.Column<int>(type: "INTEGER", nullable: false),
                    ImportedByUserId = table.Column<Guid>(type: "TEXT", nullable: true),
                    ImportedAt = table.Column<DateTime>(type: "TEXT", nullable: false),
                    RawData = table.Column<string>(type: "TEXT", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ClashReports", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ClashReports_Projects_ProjectId",
                        column: x => x.ProjectId,
                        principalTable: "Projects",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_ClashReports_Users_ImportedByUserId",
                        column: x => x.ImportedByUserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "Dashboards",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    ProjectId = table.Column<Guid>(type: "TEXT", nullable: false),
                    Name = table.Column<string>(type: "TEXT", maxLength: 256, nullable: false),
                    Description = table.Column<string>(type: "TEXT", nullable: true),
                    ActivePageId = table.Column<Guid>(type: "TEXT", nullable: true),
                    ProjectData = table.Column<string>(type: "TEXT", nullable: true),
                    Thumbnail = table.Column<string>(type: "TEXT", maxLength: 16, nullable: true),
                    CreatedByUserId = table.Column<Guid>(type: "TEXT", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "TEXT", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Dashboards", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Dashboards_Projects_ProjectId",
                        column: x => x.ProjectId,
                        principalTable: "Projects",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_Dashboards_Users_CreatedByUserId",
                        column: x => x.CreatedByUserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "GovernanceConfigs",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    ProjectId = table.Column<Guid>(type: "TEXT", nullable: false),
                    Version = table.Column<string>(type: "TEXT", maxLength: 16, nullable: false),
                    HasConfiguredScopes = table.Column<bool>(type: "INTEGER", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "TEXT", nullable: false),
                    UpdatedByUserId = table.Column<Guid>(type: "TEXT", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_GovernanceConfigs", x => x.Id);
                    table.ForeignKey(
                        name: "FK_GovernanceConfigs_Projects_ProjectId",
                        column: x => x.ProjectId,
                        principalTable: "Projects",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_GovernanceConfigs_Users_UpdatedByUserId",
                        column: x => x.UpdatedByUserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "HealthGoals",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    ProjectId = table.Column<Guid>(type: "TEXT", nullable: false),
                    MaxWarnings = table.Column<int>(type: "INTEGER", nullable: false),
                    MaxDuplicates = table.Column<int>(type: "INTEGER", nullable: false),
                    MaxInPlaceFamilies = table.Column<int>(type: "INTEGER", nullable: false),
                    MaxPurgeable = table.Column<int>(type: "INTEGER", nullable: false),
                    MaxCadImports = table.Column<int>(type: "INTEGER", nullable: false),
                    MaxUnconnectedMep = table.Column<int>(type: "INTEGER", nullable: false),
                    MaxUnenclosedRooms = table.Column<int>(type: "INTEGER", nullable: false),
                    MaxUnplacedRooms = table.Column<int>(type: "INTEGER", nullable: false),
                    MaxViewsNotOnSheetsPct = table.Column<decimal>(type: "TEXT", nullable: false),
                    MaxFamiliesOver5Mb = table.Column<int>(type: "INTEGER", nullable: false),
                    MaxCustomObjectStyles = table.Column<int>(type: "INTEGER", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_HealthGoals", x => x.Id);
                    table.ForeignKey(
                        name: "FK_HealthGoals_Projects_ProjectId",
                        column: x => x.ProjectId,
                        principalTable: "Projects",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "HygieneRuleConfigs",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    ProjectId = table.Column<Guid>(type: "TEXT", nullable: false),
                    RulesJson = table.Column<string>(type: "TEXT", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_HygieneRuleConfigs", x => x.Id);
                    table.ForeignKey(
                        name: "FK_HygieneRuleConfigs_Projects_ProjectId",
                        column: x => x.ProjectId,
                        principalTable: "Projects",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ProjectMembers",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    ProjectId = table.Column<Guid>(type: "TEXT", nullable: false),
                    UserId = table.Column<Guid>(type: "TEXT", nullable: false),
                    ProjectRole = table.Column<string>(type: "TEXT", maxLength: 64, nullable: false),
                    JoinedAt = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ProjectMembers", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ProjectMembers_Projects_ProjectId",
                        column: x => x.ProjectId,
                        principalTable: "Projects",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_ProjectMembers_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "DashboardPages",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    DashboardId = table.Column<Guid>(type: "TEXT", nullable: false),
                    Name = table.Column<string>(type: "TEXT", maxLength: 128, nullable: false),
                    SortOrder = table.Column<int>(type: "INTEGER", nullable: false),
                    Layout = table.Column<string>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DashboardPages", x => x.Id);
                    table.ForeignKey(
                        name: "FK_DashboardPages_Dashboards_DashboardId",
                        column: x => x.DashboardId,
                        principalTable: "Dashboards",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Disciplines",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    GovernanceConfigId = table.Column<Guid>(type: "TEXT", nullable: false),
                    Name = table.Column<string>(type: "TEXT", maxLength: 128, nullable: false),
                    Code = table.Column<string>(type: "TEXT", maxLength: 8, nullable: false),
                    Color = table.Column<string>(type: "TEXT", maxLength: 9, nullable: false),
                    MappedSources = table.Column<string>(type: "TEXT", nullable: true),
                    MappedFileUrns = table.Column<string>(type: "TEXT", nullable: true),
                    Worksets = table.Column<string>(type: "TEXT", nullable: true),
                    Filters = table.Column<string>(type: "TEXT", nullable: true),
                    SortOrder = table.Column<int>(type: "INTEGER", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Disciplines", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Disciplines_GovernanceConfigs_GovernanceConfigId",
                        column: x => x.GovernanceConfigId,
                        principalTable: "GovernanceConfigs",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "PermissionConfigs",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    GovernanceConfigId = table.Column<Guid>(type: "TEXT", nullable: false),
                    AdminRoles = table.Column<string>(type: "TEXT", nullable: false),
                    EditorRoles = table.Column<string>(type: "TEXT", nullable: false),
                    ViewerRoles = table.Column<string>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PermissionConfigs", x => x.Id);
                    table.ForeignKey(
                        name: "FK_PermissionConfigs_GovernanceConfigs_GovernanceConfigId",
                        column: x => x.GovernanceConfigId,
                        principalTable: "GovernanceConfigs",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Stages",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    GovernanceConfigId = table.Column<Guid>(type: "TEXT", nullable: false),
                    Name = table.Column<string>(type: "TEXT", maxLength: 256, nullable: false),
                    Code = table.Column<string>(type: "TEXT", maxLength: 64, nullable: false),
                    Deadline = table.Column<DateTime>(type: "TEXT", nullable: true),
                    TargetCompliance = table.Column<int>(type: "INTEGER", nullable: false),
                    Description = table.Column<string>(type: "TEXT", nullable: true),
                    Color = table.Column<string>(type: "TEXT", maxLength: 9, nullable: false),
                    IsCompleted = table.Column<bool>(type: "INTEGER", nullable: false),
                    SortOrder = table.Column<int>(type: "INTEGER", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Stages", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Stages_GovernanceConfigs_GovernanceConfigId",
                        column: x => x.GovernanceConfigId,
                        principalTable: "GovernanceConfigs",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "DashboardComponents",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    PageId = table.Column<Guid>(type: "TEXT", nullable: false),
                    Type = table.Column<string>(type: "TEXT", maxLength: 32, nullable: false),
                    Config = table.Column<string>(type: "TEXT", nullable: false),
                    SortOrder = table.Column<int>(type: "INTEGER", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DashboardComponents", x => x.Id);
                    table.ForeignKey(
                        name: "FK_DashboardComponents_DashboardPages_PageId",
                        column: x => x.PageId,
                        principalTable: "DashboardPages",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ProjectScopes",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    ProjectId = table.Column<Guid>(type: "TEXT", nullable: false),
                    DisciplineId = table.Column<Guid>(type: "TEXT", nullable: true),
                    Name = table.Column<string>(type: "TEXT", maxLength: 512, nullable: false),
                    Urn = table.Column<string>(type: "TEXT", maxLength: 1024, nullable: false),
                    VersionUrn = table.Column<string>(type: "TEXT", maxLength: 1024, nullable: true),
                    FileType = table.Column<string>(type: "TEXT", maxLength: 16, nullable: false),
                    FileSizeBytes = table.Column<long>(type: "INTEGER", nullable: true),
                    CurrentVersion = table.Column<string>(type: "TEXT", maxLength: 16, nullable: true),
                    AddedAt = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ProjectScopes", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ProjectScopes_Disciplines_DisciplineId",
                        column: x => x.DisciplineId,
                        principalTable: "Disciplines",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_ProjectScopes_Projects_ProjectId",
                        column: x => x.ProjectId,
                        principalTable: "Projects",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Guardrails",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    GovernanceConfigId = table.Column<Guid>(type: "TEXT", nullable: false),
                    StageId = table.Column<Guid>(type: "TEXT", nullable: true),
                    Name = table.Column<string>(type: "TEXT", maxLength: 256, nullable: false),
                    Category = table.Column<string>(type: "TEXT", maxLength: 128, nullable: false),
                    Discipline = table.Column<string>(type: "TEXT", maxLength: 128, nullable: true),
                    ScopeModelIds = table.Column<string>(type: "TEXT", nullable: true),
                    ElementFilter = table.Column<string>(type: "TEXT", nullable: false),
                    Computation = table.Column<string>(type: "TEXT", nullable: false),
                    TargetValue = table.Column<decimal>(type: "TEXT", nullable: false),
                    TargetUnit = table.Column<string>(type: "TEXT", maxLength: 32, nullable: false),
                    TargetOperator = table.Column<string>(type: "TEXT", maxLength: 8, nullable: false),
                    TolerancePercent = table.Column<decimal>(type: "TEXT", nullable: false),
                    WarningThresholdPercent = table.Column<decimal>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Guardrails", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Guardrails_GovernanceConfigs_GovernanceConfigId",
                        column: x => x.GovernanceConfigId,
                        principalTable: "GovernanceConfigs",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_Guardrails_Stages_StageId",
                        column: x => x.StageId,
                        principalTable: "Stages",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "RuleSets",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    GovernanceConfigId = table.Column<Guid>(type: "TEXT", nullable: false),
                    StageId = table.Column<Guid>(type: "TEXT", nullable: true),
                    Name = table.Column<string>(type: "TEXT", maxLength: 256, nullable: false),
                    Description = table.Column<string>(type: "TEXT", nullable: true),
                    Disciplines = table.Column<string>(type: "TEXT", nullable: true),
                    ScopeModelIds = table.Column<string>(type: "TEXT", nullable: true),
                    Filters = table.Column<string>(type: "TEXT", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RuleSets", x => x.Id);
                    table.ForeignKey(
                        name: "FK_RuleSets_GovernanceConfigs_GovernanceConfigId",
                        column: x => x.GovernanceConfigId,
                        principalTable: "GovernanceConfigs",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_RuleSets_Stages_StageId",
                        column: x => x.StageId,
                        principalTable: "Stages",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "AuditModelResults",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    AuditSnapshotId = table.Column<Guid>(type: "TEXT", nullable: false),
                    ProjectScopeId = table.Column<Guid>(type: "TEXT", nullable: false),
                    HealthScore = table.Column<int>(type: "INTEGER", nullable: false),
                    HealthGrade = table.Column<string>(type: "TEXT", maxLength: 32, nullable: false),
                    AuditedVersion = table.Column<string>(type: "TEXT", maxLength: 16, nullable: true),
                    TotalElements = table.Column<int>(type: "INTEGER", nullable: false),
                    ModelElements = table.Column<int>(type: "INTEGER", nullable: false),
                    AnnotativeElements = table.Column<int>(type: "INTEGER", nullable: false),
                    WarningsCount = table.Column<int>(type: "INTEGER", nullable: false),
                    DuplicateElements = table.Column<int>(type: "INTEGER", nullable: false),
                    InPlaceFamilies = table.Column<int>(type: "INTEGER", nullable: false),
                    PurgeableUnused = table.Column<int>(type: "INTEGER", nullable: false),
                    CadImports = table.Column<int>(type: "INTEGER", nullable: false),
                    UnpinnedLinks = table.Column<int>(type: "INTEGER", nullable: false),
                    GenericModels = table.Column<int>(type: "INTEGER", nullable: false),
                    UnconnectedMep = table.Column<int>(type: "INTEGER", nullable: false),
                    ViewsNotOnSheetsPct = table.Column<decimal>(type: "TEXT", nullable: false),
                    FileSizeMb = table.Column<decimal>(type: "TEXT", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AuditModelResults", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AuditModelResults_AuditSnapshots_AuditSnapshotId",
                        column: x => x.AuditSnapshotId,
                        principalTable: "AuditSnapshots",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_AuditModelResults_ProjectScopes_ProjectScopeId",
                        column: x => x.ProjectScopeId,
                        principalTable: "ProjectScopes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "GuardrailResults",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    AuditSnapshotId = table.Column<Guid>(type: "TEXT", nullable: false),
                    GuardrailId = table.Column<Guid>(type: "TEXT", nullable: false),
                    CurrentValue = table.Column<decimal>(type: "TEXT", nullable: false),
                    TargetValue = table.Column<decimal>(type: "TEXT", nullable: false),
                    Percentage = table.Column<int>(type: "INTEGER", nullable: false),
                    Status = table.Column<string>(type: "TEXT", maxLength: 16, nullable: false),
                    DeltaText = table.Column<string>(type: "TEXT", maxLength: 128, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_GuardrailResults", x => x.Id);
                    table.ForeignKey(
                        name: "FK_GuardrailResults_AuditSnapshots_AuditSnapshotId",
                        column: x => x.AuditSnapshotId,
                        principalTable: "AuditSnapshots",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_GuardrailResults_Guardrails_GuardrailId",
                        column: x => x.GuardrailId,
                        principalTable: "Guardrails",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Rules",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    RuleSetId = table.Column<Guid>(type: "TEXT", nullable: false),
                    Name = table.Column<string>(type: "TEXT", maxLength: 512, nullable: false),
                    Property = table.Column<string>(type: "TEXT", maxLength: 128, nullable: false),
                    Operator = table.Column<string>(type: "TEXT", maxLength: 32, nullable: false),
                    Value = table.Column<string>(type: "TEXT", maxLength: 512, nullable: true),
                    Severity = table.Column<string>(type: "TEXT", maxLength: 16, nullable: false),
                    Discipline = table.Column<string>(type: "TEXT", maxLength: 128, nullable: true),
                    Filters = table.Column<string>(type: "TEXT", nullable: true),
                    SortOrder = table.Column<int>(type: "INTEGER", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Rules", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Rules_RuleSets_RuleSetId",
                        column: x => x.RuleSetId,
                        principalTable: "RuleSets",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "AuditDefects",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    AuditModelResultId = table.Column<Guid>(type: "TEXT", nullable: false),
                    ElementDbId = table.Column<int>(type: "INTEGER", nullable: false),
                    ElementExternalId = table.Column<string>(type: "TEXT", maxLength: 128, nullable: true),
                    ElementName = table.Column<string>(type: "TEXT", maxLength: 512, nullable: false),
                    Category = table.Column<string>(type: "TEXT", maxLength: 128, nullable: true),
                    Level = table.Column<string>(type: "TEXT", maxLength: 128, nullable: true),
                    Discipline = table.Column<string>(type: "TEXT", maxLength: 128, nullable: true),
                    RuleId = table.Column<string>(type: "TEXT", maxLength: 128, nullable: true),
                    RuleName = table.Column<string>(type: "TEXT", maxLength: 512, nullable: false),
                    Severity = table.Column<string>(type: "TEXT", maxLength: 16, nullable: false),
                    Status = table.Column<string>(type: "TEXT", maxLength: 16, nullable: false),
                    Property = table.Column<string>(type: "TEXT", maxLength: 128, nullable: true),
                    ExpectedValue = table.Column<string>(type: "TEXT", maxLength: 512, nullable: true),
                    FoundValue = table.Column<string>(type: "TEXT", maxLength: 512, nullable: true),
                    AssigneeUserId = table.Column<Guid>(type: "TEXT", nullable: true),
                    AssigneeName = table.Column<string>(type: "TEXT", maxLength: 256, nullable: true),
                    Notes = table.Column<string>(type: "TEXT", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AuditDefects", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AuditDefects_AuditModelResults_AuditModelResultId",
                        column: x => x.AuditModelResultId,
                        principalTable: "AuditModelResults",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_AuditDefects_Users_AssigneeUserId",
                        column: x => x.AssigneeUserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "DefectWaivers",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    AuditDefectId = table.Column<Guid>(type: "TEXT", nullable: false),
                    WaiverCategory = table.Column<string>(type: "TEXT", maxLength: 64, nullable: false),
                    Reason = table.Column<string>(type: "TEXT", nullable: false),
                    WaivedByUserId = table.Column<Guid>(type: "TEXT", nullable: false),
                    WaivedByName = table.Column<string>(type: "TEXT", maxLength: 256, nullable: false),
                    WaivedAt = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DefectWaivers", x => x.Id);
                    table.ForeignKey(
                        name: "FK_DefectWaivers_AuditDefects_AuditDefectId",
                        column: x => x.AuditDefectId,
                        principalTable: "AuditDefects",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_DefectWaivers_Users_WaivedByUserId",
                        column: x => x.WaivedByUserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_AuditDefects_AssigneeUserId",
                table: "AuditDefects",
                column: "AssigneeUserId");

            migrationBuilder.CreateIndex(
                name: "IX_AuditDefects_AuditModelResultId",
                table: "AuditDefects",
                column: "AuditModelResultId");

            migrationBuilder.CreateIndex(
                name: "IX_AuditDefects_Status",
                table: "AuditDefects",
                column: "Status");

            migrationBuilder.CreateIndex(
                name: "IX_AuditModelResults_AuditSnapshotId",
                table: "AuditModelResults",
                column: "AuditSnapshotId");

            migrationBuilder.CreateIndex(
                name: "IX_AuditModelResults_ProjectScopeId",
                table: "AuditModelResults",
                column: "ProjectScopeId");

            migrationBuilder.CreateIndex(
                name: "IX_AuditSnapshots_ProjectId_SnapshotAt",
                table: "AuditSnapshots",
                columns: new[] { "ProjectId", "SnapshotAt" });

            migrationBuilder.CreateIndex(
                name: "IX_AuditSnapshots_TriggeredByUserId",
                table: "AuditSnapshots",
                column: "TriggeredByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_ClashReports_ImportedByUserId",
                table: "ClashReports",
                column: "ImportedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_ClashReports_ProjectId",
                table: "ClashReports",
                column: "ProjectId");

            migrationBuilder.CreateIndex(
                name: "IX_DashboardComponents_PageId",
                table: "DashboardComponents",
                column: "PageId");

            migrationBuilder.CreateIndex(
                name: "IX_DashboardPages_DashboardId",
                table: "DashboardPages",
                column: "DashboardId");

            migrationBuilder.CreateIndex(
                name: "IX_Dashboards_CreatedByUserId",
                table: "Dashboards",
                column: "CreatedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_Dashboards_ProjectId_Name",
                table: "Dashboards",
                columns: new[] { "ProjectId", "Name" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_DefectWaivers_AuditDefectId",
                table: "DefectWaivers",
                column: "AuditDefectId");

            migrationBuilder.CreateIndex(
                name: "IX_DefectWaivers_WaivedByUserId",
                table: "DefectWaivers",
                column: "WaivedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_Disciplines_GovernanceConfigId",
                table: "Disciplines",
                column: "GovernanceConfigId");

            migrationBuilder.CreateIndex(
                name: "IX_GovernanceConfigs_ProjectId",
                table: "GovernanceConfigs",
                column: "ProjectId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_GovernanceConfigs_UpdatedByUserId",
                table: "GovernanceConfigs",
                column: "UpdatedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_GuardrailResults_AuditSnapshotId",
                table: "GuardrailResults",
                column: "AuditSnapshotId");

            migrationBuilder.CreateIndex(
                name: "IX_GuardrailResults_GuardrailId",
                table: "GuardrailResults",
                column: "GuardrailId");

            migrationBuilder.CreateIndex(
                name: "IX_Guardrails_GovernanceConfigId",
                table: "Guardrails",
                column: "GovernanceConfigId");

            migrationBuilder.CreateIndex(
                name: "IX_Guardrails_StageId",
                table: "Guardrails",
                column: "StageId");

            migrationBuilder.CreateIndex(
                name: "IX_HealthGoals_ProjectId",
                table: "HealthGoals",
                column: "ProjectId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_HygieneRuleConfigs_ProjectId",
                table: "HygieneRuleConfigs",
                column: "ProjectId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_PermissionConfigs_GovernanceConfigId",
                table: "PermissionConfigs",
                column: "GovernanceConfigId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ProjectMembers_ProjectId_UserId",
                table: "ProjectMembers",
                columns: new[] { "ProjectId", "UserId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ProjectMembers_UserId",
                table: "ProjectMembers",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_Projects_AccProjectId",
                table: "Projects",
                column: "AccProjectId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Projects_CreatedByUserId",
                table: "Projects",
                column: "CreatedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_Projects_HubId",
                table: "Projects",
                column: "HubId");

            migrationBuilder.CreateIndex(
                name: "IX_Projects_OrganizationId",
                table: "Projects",
                column: "OrganizationId");

            migrationBuilder.CreateIndex(
                name: "IX_ProjectScopes_DisciplineId",
                table: "ProjectScopes",
                column: "DisciplineId");

            migrationBuilder.CreateIndex(
                name: "IX_ProjectScopes_ProjectId",
                table: "ProjectScopes",
                column: "ProjectId");

            migrationBuilder.CreateIndex(
                name: "IX_ProjectScopes_Urn",
                table: "ProjectScopes",
                column: "Urn");

            migrationBuilder.CreateIndex(
                name: "IX_Rules_RuleSetId",
                table: "Rules",
                column: "RuleSetId");

            migrationBuilder.CreateIndex(
                name: "IX_RuleSets_GovernanceConfigId",
                table: "RuleSets",
                column: "GovernanceConfigId");

            migrationBuilder.CreateIndex(
                name: "IX_RuleSets_StageId",
                table: "RuleSets",
                column: "StageId");

            migrationBuilder.CreateIndex(
                name: "IX_Stages_GovernanceConfigId",
                table: "Stages",
                column: "GovernanceConfigId");

            migrationBuilder.CreateIndex(
                name: "IX_Users_AutodeskUserId",
                table: "Users",
                column: "AutodeskUserId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Users_Email",
                table: "Users",
                column: "Email");

            migrationBuilder.CreateIndex(
                name: "IX_Users_OrganizationId",
                table: "Users",
                column: "OrganizationId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ClashReports");

            migrationBuilder.DropTable(
                name: "DashboardComponents");

            migrationBuilder.DropTable(
                name: "DefectWaivers");

            migrationBuilder.DropTable(
                name: "GuardrailResults");

            migrationBuilder.DropTable(
                name: "HealthGoals");

            migrationBuilder.DropTable(
                name: "HygieneRuleConfigs");

            migrationBuilder.DropTable(
                name: "PermissionConfigs");

            migrationBuilder.DropTable(
                name: "ProjectMembers");

            migrationBuilder.DropTable(
                name: "Rules");

            migrationBuilder.DropTable(
                name: "DashboardPages");

            migrationBuilder.DropTable(
                name: "AuditDefects");

            migrationBuilder.DropTable(
                name: "Guardrails");

            migrationBuilder.DropTable(
                name: "RuleSets");

            migrationBuilder.DropTable(
                name: "Dashboards");

            migrationBuilder.DropTable(
                name: "AuditModelResults");

            migrationBuilder.DropTable(
                name: "Stages");

            migrationBuilder.DropTable(
                name: "AuditSnapshots");

            migrationBuilder.DropTable(
                name: "ProjectScopes");

            migrationBuilder.DropTable(
                name: "Disciplines");

            migrationBuilder.DropTable(
                name: "GovernanceConfigs");

            migrationBuilder.DropTable(
                name: "Projects");

            migrationBuilder.DropTable(
                name: "Users");
        }
    }
}
