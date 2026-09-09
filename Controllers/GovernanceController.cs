using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using designinsightshub.Data;
using designinsightshub.Data.Entities;

namespace designinsightshub.Controllers;

[ApiController]
[Route("api/[controller]")]
public class GovernanceController : ControllerBase
{
    private readonly AppDbContext _db;

    public GovernanceController(AppDbContext db)
    {
        _db = db;
    }

    /// <summary>
    /// Gets the full governance configuration for a project, including disciplines, stages, rulesets, guardrails, and permissions.
    /// </summary>
    [HttpGet("{projectId}")]
    public async Task<IActionResult> GetConfig(Guid projectId)
    {
        var config = await _db.GovernanceConfigs
            .Include(g => g.Disciplines)
            .Include(g => g.Stages)
            .Include(g => g.RuleSets)
                .ThenInclude(rs => rs.Rules)
            .Include(g => g.Guardrails)
            .Include(g => g.PermissionConfig)
            .FirstOrDefaultAsync(g => g.ProjectId == projectId);

        var scopes = await _db.ProjectScopes
            .Where(s => s.ProjectId == projectId)
            .ToListAsync();

        if (config == null)
        {
            // Return empty / default response structure if not configured yet
            return Ok(new
            {
                projectId,
                version = "2.0",
                hasConfiguredScopes = scopes.Count > 0,
                scopes = scopes.Select(s => new
                {
                    id = s.Id.ToString(),
                    name = s.Name,
                    urn = s.Urn,
                    versionUrn = s.VersionUrn,
                    size = s.FileSizeBytes,
                    version = s.CurrentVersion
                }),
                disciplines = new object[] { },
                stages = new object[] { },
                ruleSets = new object[] { },
                guardrails = new object[] { },
                permissions = new
                {
                    adminRoles = new[] { "Project Admin", "BIM Manager" },
                    editorRoles = new[] { "Lead Architect", "Structural Lead", "MEP Lead" },
                    viewerRoles = new[] { "Project Manager", "Client" }
                }
            });
        }

        return Ok(new
        {
            projectId = config.ProjectId,
            version = config.Version,
            hasConfiguredScopes = config.HasConfiguredScopes || scopes.Count > 0,
            updatedAt = config.UpdatedAt,
            scopes = scopes.Select(s => new
            {
                id = s.Id.ToString(),
                name = s.Name,
                urn = s.Urn,
                versionUrn = s.VersionUrn,
                size = s.FileSizeBytes,
                version = s.CurrentVersion,
                disciplineId = s.DisciplineId
            }),
            disciplines = config.Disciplines.OrderBy(d => d.SortOrder).Select(d => new
            {
                id = d.Id.ToString(),
                name = d.Name,
                code = d.Code,
                color = d.Color,
                mappedSources = ParseJson<List<string>>(d.MappedSources) ?? new List<string>(),
                mappedFileUrns = ParseJson<List<string>>(d.MappedFileUrns) ?? new List<string>(),
                worksets = ParseJson<List<string>>(d.Worksets) ?? new List<string>(),
                filters = ParseJson<object>(d.Filters)
            }),
            stages = config.Stages.OrderBy(s => s.SortOrder).Select(s => new
            {
                id = s.Id.ToString(),
                name = s.Name,
                code = s.Code,
                deadline = s.Deadline?.ToString("yyyy-MM-dd"),
                targetCompliance = s.TargetCompliance,
                description = s.Description,
                color = s.Color,
                isCompleted = s.IsCompleted
            }),
            ruleSets = config.RuleSets.Select(rs => new
            {
                id = rs.Id.ToString(),
                name = rs.Name,
                description = rs.Description,
                stageId = rs.StageId?.ToString(),
                disciplines = ParseJson<List<string>>(rs.Disciplines) ?? new List<string>(),
                scopeModelIds = ParseJson<List<string>>(rs.ScopeModelIds) ?? new List<string>(),
                filters = ParseJson<object>(rs.Filters),
                rules = rs.Rules.OrderBy(r => r.SortOrder).Select(r => new
                {
                    id = r.Id.ToString(),
                    name = r.Name,
                    property = r.Property,
                    @operator = r.Operator,
                    value = r.Value,
                    severity = r.Severity,
                    discipline = r.Discipline,
                    filters = ParseJson<object>(r.Filters)
                })
            }),
            guardrails = config.Guardrails.Select(g => new
            {
                id = g.Id.ToString(),
                name = g.Name,
                category = g.Category,
                stageId = g.StageId?.ToString(),
                discipline = g.Discipline,
                scopeModelIds = ParseJson<List<string>>(g.ScopeModelIds) ?? new List<string>(),
                elementFilter = ParseJson<object>(g.ElementFilter),
                computation = ParseJson<object>(g.Computation),
                target = new
                {
                    value = g.TargetValue,
                    unit = g.TargetUnit,
                    @operator = g.TargetOperator,
                    tolerancePercent = g.TolerancePercent,
                    warningThresholdPercent = g.WarningThresholdPercent
                }
            }),
            permissions = config.PermissionConfig != null ? new
            {
                adminRoles = ParseJson<List<string>>(config.PermissionConfig.AdminRoles) ?? new List<string>(),
                editorRoles = ParseJson<List<string>>(config.PermissionConfig.EditorRoles) ?? new List<string>(),
                viewerRoles = ParseJson<List<string>>(config.PermissionConfig.ViewerRoles) ?? new List<string>()
            } : new
            {
                adminRoles = new List<string> { "Project Admin", "BIM Manager" },
                editorRoles = new List<string> { "Lead Architect", "Structural Lead", "MEP Lead" },
                viewerRoles = new List<string> { "Project Manager", "Client" }
            }
        });
    }

    /// <summary>
    /// Upserts the full governance configuration for a project.
    /// </summary>
    [HttpPost("{projectId}")]
    [HttpPut("{projectId}")]
    public async Task<IActionResult> SaveConfig(Guid projectId, [FromBody] JsonElement payload)
    {
        var project = await _db.Projects.FindAsync(projectId);
        if (project == null)
        {
            return NotFound(new { error = "Project not found." });
        }

        var config = await _db.GovernanceConfigs
            .Include(g => g.Disciplines)
            .Include(g => g.Stages)
            .Include(g => g.RuleSets)
                .ThenInclude(rs => rs.Rules)
            .Include(g => g.Guardrails)
            .Include(g => g.PermissionConfig)
            .FirstOrDefaultAsync(g => g.ProjectId == projectId);

        if (config == null)
        {
            config = new GovernanceConfig
            {
                Id = Guid.NewGuid(),
                ProjectId = projectId,
                Version = payload.TryGetProperty("version", out var v) ? v.GetString() ?? "2.0" : "2.0",
                HasConfiguredScopes = payload.TryGetProperty("hasConfiguredScopes", out var hcs) && hcs.GetBoolean(),
                UpdatedAt = DateTime.UtcNow
            };
            _db.GovernanceConfigs.Add(config);
        }
        else
        {
            config.Version = payload.TryGetProperty("version", out var v) ? v.GetString() ?? "2.0" : config.Version;
            config.HasConfiguredScopes = payload.TryGetProperty("hasConfiguredScopes", out var hcs) && hcs.GetBoolean();
            config.UpdatedAt = DateTime.UtcNow;

            // Clear old children
            _db.Rules.RemoveRange(config.RuleSets.SelectMany(rs => rs.Rules));
            _db.RuleSets.RemoveRange(config.RuleSets);
            _db.Guardrails.RemoveRange(config.Guardrails);
            _db.Stages.RemoveRange(config.Stages);
            _db.Disciplines.RemoveRange(config.Disciplines);
            if (config.PermissionConfig != null)
            {
                _db.PermissionConfigs.Remove(config.PermissionConfig);
            }
        }

        // Save Disciplines
        if (payload.TryGetProperty("disciplines", out var discArray) && discArray.ValueKind == JsonValueKind.Array)
        {
            int order = 0;
            foreach (var d in discArray.EnumerateArray())
            {
                var disc = new Discipline
                {
                    Id = Guid.TryParse(d.GetProperty("id").GetString(), out var dId) ? dId : Guid.NewGuid(),
                    GovernanceConfigId = config.Id,
                    Name = d.GetProperty("name").GetString() ?? "Discipline",
                    Code = d.TryGetProperty("code", out var c) ? c.GetString() ?? "DISC" : "DISC",
                    Color = d.TryGetProperty("color", out var col) ? col.GetString() ?? "#38bdf8" : "#38bdf8",
                    MappedSources = d.TryGetProperty("mappedSources", out var ms) ? ms.GetRawText() : "[]",
                    MappedFileUrns = d.TryGetProperty("mappedFileUrns", out var mfu) ? mfu.GetRawText() : "[]",
                    Worksets = d.TryGetProperty("worksets", out var ws) ? ws.GetRawText() : "[]",
                    Filters = d.TryGetProperty("filters", out var filt) ? filt.GetRawText() : "{}",
                    SortOrder = order++
                };
                _db.Disciplines.Add(disc);
            }
        }

        // Save Stages
        var stageIdMap = new Dictionary<string, Guid>();
        if (payload.TryGetProperty("stages", out var stagesArray) && stagesArray.ValueKind == JsonValueKind.Array)
        {
            int order = 0;
            foreach (var s in stagesArray.EnumerateArray())
            {
                var stageKey = s.GetProperty("id").GetString() ?? Guid.NewGuid().ToString();
                var stageId = Guid.TryParse(stageKey, out var sId) ? sId : Guid.NewGuid();
                stageIdMap[stageKey] = stageId;

                DateTime? deadline = null;
                if (s.TryGetProperty("deadline", out var dl) && DateTime.TryParse(dl.GetString(), out var parsedDl))
                {
                    deadline = parsedDl;
                }

                var stage = new Stage
                {
                    Id = stageId,
                    GovernanceConfigId = config.Id,
                    Name = s.GetProperty("name").GetString() ?? "Stage",
                    Code = s.TryGetProperty("code", out var sc) ? sc.GetString() ?? "STAGE" : "STAGE",
                    Deadline = deadline,
                    TargetCompliance = s.TryGetProperty("targetCompliance", out var tc) ? tc.GetInt32() : 90,
                    Description = s.TryGetProperty("description", out var desc) ? desc.GetString() : null,
                    Color = s.TryGetProperty("color", out var scol) ? scol.GetString() ?? "#3b82f6" : "#3b82f6",
                    IsCompleted = s.TryGetProperty("isCompleted", out var ic) && ic.GetBoolean(),
                    SortOrder = order++
                };
                _db.Stages.Add(stage);
            }
        }

        // Save RuleSets & Rules
        if (payload.TryGetProperty("ruleSets", out var ruleSetsArray) && ruleSetsArray.ValueKind == JsonValueKind.Array)
        {
            foreach (var rs in ruleSetsArray.EnumerateArray())
            {
                Guid? linkedStageId = null;
                if (rs.TryGetProperty("stageId", out var sidProp))
                {
                    var sidStr = sidProp.GetString();
                    if (!string.IsNullOrEmpty(sidStr) && stageIdMap.TryGetValue(sidStr, out var mappedSid))
                    {
                        linkedStageId = mappedSid;
                    }
                }

                var ruleSet = new RuleSet
                {
                    Id = Guid.TryParse(rs.GetProperty("id").GetString(), out var rsId) ? rsId : Guid.NewGuid(),
                    GovernanceConfigId = config.Id,
                    StageId = linkedStageId,
                    Name = rs.GetProperty("name").GetString() ?? "Rule Set",
                    Description = rs.TryGetProperty("description", out var rsd) ? rsd.GetString() : null,
                    Disciplines = rs.TryGetProperty("disciplines", out var rsdics) ? rsdics.GetRawText() : "[]",
                    ScopeModelIds = rs.TryGetProperty("scopeModelIds", out var rssm) ? rssm.GetRawText() : "[]",
                    Filters = rs.TryGetProperty("filters", out var rsf) ? rsf.GetRawText() : "{}",
                    CreatedAt = DateTime.UtcNow
                };
                _db.RuleSets.Add(ruleSet);

                if (rs.TryGetProperty("rules", out var rulesArray) && rulesArray.ValueKind == JsonValueKind.Array)
                {
                    int rOrder = 0;
                    foreach (var r in rulesArray.EnumerateArray())
                    {
                        var rule = new Rule
                        {
                            Id = Guid.TryParse(r.GetProperty("id").GetString(), out var rId) ? rId : Guid.NewGuid(),
                            RuleSetId = ruleSet.Id,
                            Name = r.GetProperty("name").GetString() ?? "Rule",
                            Property = r.GetProperty("property").GetString() ?? "Property",
                            Operator = r.GetProperty("operator").GetString() ?? "exists",
                            Value = r.TryGetProperty("value", out var rv) ? rv.GetString() : null,
                            Severity = r.TryGetProperty("severity", out var rsev) ? rsev.GetString() ?? "Error" : "Error",
                            Discipline = r.TryGetProperty("discipline", out var rdisc) ? rdisc.GetString() : null,
                            Filters = r.TryGetProperty("filters", out var rf) ? rf.GetRawText() : "{}",
                            SortOrder = rOrder++
                        };
                        _db.Rules.Add(rule);
                    }
                }
            }
        }

        // Save Guardrails
        if (payload.TryGetProperty("guardrails", out var grArray) && grArray.ValueKind == JsonValueKind.Array)
        {
            foreach (var g in grArray.EnumerateArray())
            {
                Guid? linkedStageId = null;
                if (g.TryGetProperty("stageId", out var sidProp))
                {
                    var sidStr = sidProp.GetString();
                    if (!string.IsNullOrEmpty(sidStr) && stageIdMap.TryGetValue(sidStr, out var mappedSid))
                    {
                        linkedStageId = mappedSid;
                    }
                }

                decimal targetVal = 0;
                string targetUnit = "units";
                string targetOp = "<=";
                decimal tol = 0;
                decimal warn = 85;

                if (g.TryGetProperty("target", out var targetProp))
                {
                    if (targetProp.TryGetProperty("value", out var tv)) targetVal = tv.GetDecimal();
                    if (targetProp.TryGetProperty("unit", out var tu)) targetUnit = tu.GetString() ?? "units";
                    if (targetProp.TryGetProperty("operator", out var to)) targetOp = to.GetString() ?? "<=";
                    if (targetProp.TryGetProperty("tolerancePercent", out var ttol)) tol = ttol.GetDecimal();
                    if (targetProp.TryGetProperty("warningThresholdPercent", out var twarn)) warn = twarn.GetDecimal();
                }

                var guardrail = new Guardrail
                {
                    Id = Guid.TryParse(g.GetProperty("id").GetString(), out var grId) ? grId : Guid.NewGuid(),
                    GovernanceConfigId = config.Id,
                    StageId = linkedStageId,
                    Name = g.GetProperty("name").GetString() ?? "Guardrail",
                    Category = g.TryGetProperty("category", out var gc) ? gc.GetString() ?? "Budget" : "Budget",
                    Discipline = g.TryGetProperty("discipline", out var gd) ? gd.GetString() : null,
                    ScopeModelIds = g.TryGetProperty("scopeModelIds", out var gsm) ? gsm.GetRawText() : "[]",
                    ElementFilter = g.TryGetProperty("elementFilter", out var gef) ? gef.GetRawText() : "{}",
                    Computation = g.TryGetProperty("computation", out var gcomp) ? gcomp.GetRawText() : "{}",
                    TargetValue = targetVal,
                    TargetUnit = targetUnit,
                    TargetOperator = targetOp,
                    TolerancePercent = tol,
                    WarningThresholdPercent = warn
                };
                _db.Guardrails.Add(guardrail);
            }
        }

        // Save Permissions
        if (payload.TryGetProperty("permissions", out var permProp))
        {
            var perm = new PermissionConfig
            {
                Id = Guid.NewGuid(),
                GovernanceConfigId = config.Id,
                AdminRoles = permProp.TryGetProperty("adminRoles", out var ar) ? ar.GetRawText() : "[\"Project Admin\", \"BIM Manager\"]",
                EditorRoles = permProp.TryGetProperty("editorRoles", out var er) ? er.GetRawText() : "[\"Lead Architect\", \"Structural Lead\", \"MEP Lead\"]",
                ViewerRoles = permProp.TryGetProperty("viewerRoles", out var vr) ? vr.GetRawText() : "[\"Project Manager\", \"Client\"]"
            };
            _db.PermissionConfigs.Add(perm);
        }

        // If scopes are passed in payload, sync them with ProjectScopes table
        if (payload.TryGetProperty("scopes", out var scopesArray) && scopesArray.ValueKind == JsonValueKind.Array)
        {
            var existingScopes = await _db.ProjectScopes.Where(s => s.ProjectId == projectId).ToListAsync();
            _db.ProjectScopes.RemoveRange(existingScopes);

            foreach (var s in scopesArray.EnumerateArray())
            {
                _db.ProjectScopes.Add(new ProjectScope
                {
                    Id = Guid.TryParse(s.GetProperty("id").GetString(), out var scId) ? scId : Guid.NewGuid(),
                    ProjectId = projectId,
                    Name = s.GetProperty("name").GetString() ?? "Model",
                    Urn = s.GetProperty("urn").GetString() ?? string.Empty,
                    VersionUrn = s.TryGetProperty("versionUrn", out var vu) ? vu.GetString() : null,
                    FileType = s.TryGetProperty("type", out var ft) ? ft.GetString() ?? "rvt" : "rvt",
                    FileSizeBytes = s.TryGetProperty("size", out var fsz) ? fsz.GetInt64() : null,
                    CurrentVersion = s.TryGetProperty("version", out var cv) ? cv.GetString() : "v1",
                    AddedAt = DateTime.UtcNow
                });
            }
        }

        await _db.SaveChangesAsync();
        return await GetConfig(projectId);
    }

    /// <summary>
    /// Gets health goals for a project.
    /// </summary>
    [HttpGet("{projectId}/health-goals")]
    public async Task<IActionResult> GetHealthGoals(Guid projectId)
    {
        var goals = await _db.HealthGoals.FirstOrDefaultAsync(h => h.ProjectId == projectId);
        if (goals == null)
        {
            return Ok(new
            {
                maxWarnings = 100,
                maxDuplicates = 0,
                maxInPlaceFamilies = 0,
                maxPurgeable = 100,
                maxCadImports = 0,
                maxUnconnectedMep = 0,
                maxUnenclosedRooms = 0,
                maxUnplacedRooms = 0,
                maxViewsNotOnSheetsPct = 20,
                maxFamiliesOver5Mb = 0,
                maxCustomObjectStyles = 50
            });
        }

        return Ok(new
        {
            goals.MaxWarnings,
            goals.MaxDuplicates,
            goals.MaxInPlaceFamilies,
            goals.MaxPurgeable,
            goals.MaxCadImports,
            goals.MaxUnconnectedMep,
            goals.MaxUnenclosedRooms,
            goals.MaxUnplacedRooms,
            goals.MaxViewsNotOnSheetsPct,
            goals.MaxFamiliesOver5Mb,
            goals.MaxCustomObjectStyles,
            goals.UpdatedAt
        });
    }

    /// <summary>
    /// Upserts health goals for a project.
    /// </summary>
    [HttpPut("{projectId}/health-goals")]
    public async Task<IActionResult> SaveHealthGoals(Guid projectId, [FromBody] HealthGoalInputDto dto)
    {
        var goals = await _db.HealthGoals.FirstOrDefaultAsync(h => h.ProjectId == projectId);
        if (goals == null)
        {
            goals = new HealthGoal
            {
                Id = Guid.NewGuid(),
                ProjectId = projectId
            };
            _db.HealthGoals.Add(goals);
        }

        goals.MaxWarnings = dto.MaxWarnings;
        goals.MaxDuplicates = dto.MaxDuplicates;
        goals.MaxInPlaceFamilies = dto.MaxInPlaceFamilies;
        goals.MaxPurgeable = dto.MaxPurgeable;
        goals.MaxCadImports = dto.MaxCadImports;
        goals.MaxUnconnectedMep = dto.MaxUnconnectedMep;
        goals.MaxUnenclosedRooms = dto.MaxUnenclosedRooms;
        goals.MaxUnplacedRooms = dto.MaxUnplacedRooms;
        goals.MaxViewsNotOnSheetsPct = dto.MaxViewsNotOnSheetsPct;
        goals.MaxFamiliesOver5Mb = dto.MaxFamiliesOver5Mb;
        goals.MaxCustomObjectStyles = dto.MaxCustomObjectStyles;
        goals.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return Ok(goals);
    }

    /// <summary>
    /// Gets hygiene rules config for a project.
    /// </summary>
    [HttpGet("{projectId}/hygiene-rules")]
    public async Task<IActionResult> GetHygieneRules(Guid projectId)
    {
        var rules = await _db.HygieneRuleConfigs.FirstOrDefaultAsync(r => r.ProjectId == projectId);
        if (rules == null || string.IsNullOrWhiteSpace(rules.RulesJson))
        {
            return Ok(new { });
        }

        return Content(rules.RulesJson, "application/json");
    }

    /// <summary>
    /// Upserts hygiene rules config for a project.
    /// </summary>
    [HttpPut("{projectId}/hygiene-rules")]
    public async Task<IActionResult> SaveHygieneRules(Guid projectId, [FromBody] JsonElement rulesJson)
    {
        var rules = await _db.HygieneRuleConfigs.FirstOrDefaultAsync(r => r.ProjectId == projectId);
        if (rules == null)
        {
            rules = new HygieneRuleConfig
            {
                Id = Guid.NewGuid(),
                ProjectId = projectId
            };
            _db.HygieneRuleConfigs.Add(rules);
        }

        rules.RulesJson = rulesJson.GetRawText();
        rules.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return Content(rules.RulesJson, "application/json");
    }

    private static T? ParseJson<T>(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return default;
        try
        {
            return JsonSerializer.Deserialize<T>(json);
        }
        catch
        {
            return default;
        }
    }
}

public class HealthGoalInputDto
{
    public int MaxWarnings { get; set; } = 100;
    public int MaxDuplicates { get; set; } = 0;
    public int MaxInPlaceFamilies { get; set; } = 0;
    public int MaxPurgeable { get; set; } = 100;
    public int MaxCadImports { get; set; } = 0;
    public int MaxUnconnectedMep { get; set; } = 0;
    public int MaxUnenclosedRooms { get; set; } = 0;
    public int MaxUnplacedRooms { get; set; } = 0;
    public decimal MaxViewsNotOnSheetsPct { get; set; } = 20;
    public int MaxFamiliesOver5Mb { get; set; } = 0;
    public int MaxCustomObjectStyles { get; set; } = 50;
}
