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
public class AuditController : ControllerBase
{
    private readonly AppDbContext _db;
    private const int RETENTION_WEEKS = 52;

    public AuditController(AppDbContext db)
    {
        _db = db;
    }

    /// <summary>
    /// Gets the latest audit scorecard for a project.
    /// </summary>
    [HttpGet("{projectId}/latest")]
    public async Task<IActionResult> GetLatestReport(Guid projectId)
    {
        var latestSnapshot = await _db.AuditSnapshots
            .Where(s => s.ProjectId == projectId)
            .OrderByDescending(s => s.SnapshotAt)
            .Include(s => s.GuardrailResults)
                .ThenInclude(gr => gr.Guardrail)
            .Include(s => s.ModelResults)
                .ThenInclude(mr => mr.Defects)
            .FirstOrDefaultAsync();

        if (latestSnapshot == null)
        {
            return Ok(new
            {
                projectId,
                timestamp = DateTime.UtcNow,
                overallScore = 100,
                totalElements = 0,
                totalChecks = 0,
                totalIssues = 0,
                disciplineScores = new Dictionary<string, int>(),
                disciplineStats = new Dictionary<string, object>(),
                issues = new object[] { },
                guardrailStatuses = new object[] { },
                diffSummary = new { resolved = 0, regressions = 0, persistent = 0, netScoreGain = 0 }
            });
        }

        var allDefects = latestSnapshot.ModelResults
            .SelectMany(mr => mr.Defects)
            .Select(d => new
            {
                id = d.Id.ToString(),
                dbId = d.ElementDbId,
                elementName = d.ElementName,
                discipline = d.Discipline,
                category = d.Category,
                level = d.Level,
                ruleId = d.RuleId,
                ruleName = d.RuleName,
                severity = d.Severity,
                status = d.Status,
                property = d.Property,
                currentValue = d.FoundValue,
                expectedValue = d.ExpectedValue,
                assignee = d.AssigneeName,
                notes = d.Notes
            });

        return Ok(new
        {
            id = latestSnapshot.Id.ToString(),
            projectId = latestSnapshot.ProjectId.ToString(),
            timestamp = latestSnapshot.SnapshotAt,
            overallScore = latestSnapshot.OverallScore,
            totalElements = latestSnapshot.TotalElements,
            totalChecks = latestSnapshot.TotalChecks,
            totalIssues = latestSnapshot.TotalIssues,
            disciplineScores = ParseJson<Dictionary<string, int>>(latestSnapshot.DisciplineScores) ?? new Dictionary<string, int>(),
            disciplineStats = ParseJson<Dictionary<string, object>>(latestSnapshot.DisciplineStats) ?? new Dictionary<string, object>(),
            issues = allDefects,
            guardrailStatuses = latestSnapshot.GuardrailResults.Select(gr => new
            {
                id = gr.GuardrailId.ToString(),
                name = gr.Guardrail?.Name ?? "Guardrail",
                category = gr.Guardrail?.Category ?? "Budget",
                discipline = gr.Guardrail?.Discipline,
                currentValue = gr.CurrentValue,
                targetValue = gr.TargetValue,
                percentage = gr.Percentage,
                status = gr.Status,
                deltaText = gr.DeltaText
            }),
            diffSummary = ParseJson<object>(latestSnapshot.DiffSummary) ?? new { resolved = 0, regressions = 0, persistent = 0, netScoreGain = 0 }
        });
    }

    /// <summary>
    /// Records a new point-in-time audit snapshot and prunes older records based on 52-week retention.
    /// </summary>
    [HttpPost("{projectId}/snapshot")]
    public async Task<IActionResult> SaveSnapshot(Guid projectId, [FromBody] JsonElement payload)
    {
        var project = await _db.Projects.FindAsync(projectId);
        if (project == null)
        {
            return NotFound(new { error = "Project not found." });
        }

        int overallScore = payload.TryGetProperty("overallScore", out var os) ? os.GetInt32() : 0;
        int totalElements = payload.TryGetProperty("totalElements", out var te) ? te.GetInt32() : 0;
        int totalChecks = payload.TryGetProperty("totalChecks", out var tc) ? tc.GetInt32() : 0;
        int totalIssues = payload.TryGetProperty("totalIssues", out var ti) ? ti.GetInt32() : 0;

        string disciplineScores = payload.TryGetProperty("disciplineScores", out var ds) ? ds.GetRawText() : "{}";
        string disciplineStats = payload.TryGetProperty("disciplineStats", out var dst) ? dst.GetRawText() : "{}";
        string? diffSummary = payload.TryGetProperty("diffSummary", out var df) ? df.GetRawText() : null;

        var snapshot = new AuditSnapshot
        {
            Id = Guid.NewGuid(),
            ProjectId = projectId,
            AuditType = payload.TryGetProperty("auditType", out var at) ? at.GetString() ?? "headless" : "headless",
            OverallScore = overallScore,
            TotalElements = totalElements,
            TotalChecks = totalChecks,
            TotalIssues = totalIssues,
            DisciplineScores = disciplineScores,
            DisciplineStats = disciplineStats,
            DiffSummary = diffSummary,
            SnapshotAt = DateTime.UtcNow
        };
        _db.AuditSnapshots.Add(snapshot);

        // Save Guardrail Results
        if (payload.TryGetProperty("guardrailStatuses", out var grArray) && grArray.ValueKind == JsonValueKind.Array)
        {
            foreach (var gr in grArray.EnumerateArray())
            {
                if (gr.TryGetProperty("id", out var grIdProp) && Guid.TryParse(grIdProp.GetString(), out var grId))
                {
                    var grResult = new GuardrailResult
                    {
                        Id = Guid.NewGuid(),
                        AuditSnapshotId = snapshot.Id,
                        GuardrailId = grId,
                        CurrentValue = gr.TryGetProperty("currentValue", out var cv) ? cv.GetDecimal() : 0,
                        TargetValue = gr.TryGetProperty("targetValue", out var tv) ? tv.GetDecimal() : 0,
                        Percentage = gr.TryGetProperty("percentage", out var pct) ? pct.GetInt32() : 0,
                        Status = gr.TryGetProperty("status", out var st) ? st.GetString() ?? "safe" : "safe",
                        DeltaText = gr.TryGetProperty("deltaText", out var dt) ? dt.GetString() : null
                    };
                    _db.GuardrailResults.Add(grResult);
                }
            }
        }

        // Apply 52-Week Retention Policy (Prune snapshots older than 52 weeks)
        var cutoffDate = DateTime.UtcNow.AddDays(-7 * RETENTION_WEEKS);
        var oldSnapshots = await _db.AuditSnapshots
            .Where(s => s.ProjectId == projectId && s.SnapshotAt < cutoffDate)
            .ToListAsync();

        if (oldSnapshots.Any())
        {
            _db.AuditSnapshots.RemoveRange(oldSnapshots);
        }

        await _db.SaveChangesAsync();
        return Ok(new { snapshotId = snapshot.Id, snapshotAt = snapshot.SnapshotAt });
    }

    /// <summary>
    /// Gets historical trend data for a project over up to 52 weeks.
    /// </summary>
    [HttpGet("{projectId}/trends")]
    public async Task<IActionResult> GetTrends(Guid projectId, [FromQuery] int weeks = 52)
    {
        var cutoff = DateTime.UtcNow.AddDays(-7 * Math.Min(weeks, RETENTION_WEEKS));

        var snapshots = await _db.AuditSnapshots
            .Where(s => s.ProjectId == projectId && s.SnapshotAt >= cutoff)
            .OrderBy(s => s.SnapshotAt)
            .Select(s => new
            {
                s.Id,
                s.SnapshotAt,
                s.OverallScore,
                s.TotalElements,
                s.TotalIssues,
                s.DisciplineScores,
                s.DiffSummary
            })
            .ToListAsync();

        var trends = snapshots.Select(s => new
        {
            id = s.Id,
            date = s.SnapshotAt.ToString("yyyy-MM-dd HH:mm"),
            overallScore = s.OverallScore,
            totalElements = s.TotalElements,
            totalIssues = s.TotalIssues,
            disciplineScores = ParseJson<Dictionary<string, int>>(s.DisciplineScores) ?? new Dictionary<string, int>(),
            diffSummary = ParseJson<object>(s.DiffSummary)
        });

        return Ok(trends);
    }

    /// <summary>
    /// Grants an authorized waiver exemption for a defect.
    /// </summary>
    [HttpPost("defects/{defectId}/waiver")]
    public async Task<IActionResult> WaiveDefect(Guid defectId, [FromBody] WaiverInputDto dto)
    {
        var defect = await _db.AuditDefects.FindAsync(defectId);
        if (defect == null)
        {
            return NotFound(new { error = "Defect not found." });
        }

        defect.Status = "waived";

        // Resolve user
        Guid userId = dto.WaivedByUserId ?? Guid.Empty;
        if (userId == Guid.Empty)
        {
            var user = await _db.Users.FirstOrDefaultAsync();
            userId = user?.Id ?? Guid.NewGuid();
        }

        var waiver = new DefectWaiver
        {
            Id = Guid.NewGuid(),
            AuditDefectId = defect.Id,
            WaiverCategory = dto.WaiverCategory ?? "Approved Exemption",
            Reason = dto.Reason,
            WaivedByUserId = userId,
            WaivedByName = dto.WaivedByName ?? "BIM Manager",
            WaivedAt = DateTime.UtcNow
        };

        _db.DefectWaivers.Add(waiver);
        await _db.SaveChangesAsync();

        return Ok(new { defectId = defect.Id, status = defect.Status, waiver });
    }

    /// <summary>
    /// Updates defect status, assignee, or review notes.
    /// </summary>
    [HttpPut("defects/{defectId}")]
    public async Task<IActionResult> UpdateDefect(Guid defectId, [FromBody] UpdateDefectDto dto)
    {
        var defect = await _db.AuditDefects.FindAsync(defectId);
        if (defect == null)
        {
            return NotFound(new { error = "Defect not found." });
        }

        if (!string.IsNullOrWhiteSpace(dto.Status)) defect.Status = dto.Status;
        if (dto.AssigneeName != null) defect.AssigneeName = dto.AssigneeName;
        if (dto.Notes != null) defect.Notes = dto.Notes;

        await _db.SaveChangesAsync();
        return Ok(defect);
    }

    /// <summary>
    /// Enterprise / Portfolio summary: aggregates metrics across all projects for multi-project views.
    /// </summary>
    [HttpGet("enterprise/summary")]
    public async Task<IActionResult> GetEnterpriseSummary([FromQuery] string? organizationId = null)
    {
        var query = _db.Projects.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(organizationId))
        {
            query = query.Where(p => p.OrganizationId == organizationId);
        }

        var projects = await query.ToListAsync();
        var projectIds = projects.Select(p => p.Id).ToList();

        var latestSnapshots = await _db.AuditSnapshots
            .Where(s => projectIds.Contains(s.ProjectId))
            .GroupBy(s => s.ProjectId)
            .Select(g => g.OrderByDescending(s => s.SnapshotAt).First())
            .ToListAsync();

        var summary = projects.Select(p =>
        {
            var snap = latestSnapshots.FirstOrDefault(s => s.ProjectId == p.Id);
            return new
            {
                projectId = p.Id,
                projectName = p.Name,
                accProjectId = p.AccProjectId,
                hubName = p.HubName,
                status = p.Status,
                healthScore = snap?.OverallScore ?? 100,
                healthGrade = snap == null ? "Healthy" : (snap.OverallScore >= 85 ? "Healthy" : (snap.OverallScore >= 65 ? "Needs Attention" : "Critical")),
                totalElements = snap?.TotalElements ?? 0,
                totalIssues = snap?.TotalIssues ?? 0,
                lastAuditedAt = snap?.SnapshotAt
            };
        });

        return Ok(new
        {
            totalProjects = projects.Count,
            healthyProjects = summary.Count(s => s.healthGrade == "Healthy"),
            needsAttentionProjects = summary.Count(s => s.healthGrade == "Needs Attention"),
            criticalProjects = summary.Count(s => s.healthGrade == "Critical"),
            projects = summary
        });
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

public class WaiverInputDto
{
    public string? WaiverCategory { get; set; }
    public string Reason { get; set; } = string.Empty;
    public Guid? WaivedByUserId { get; set; }
    public string? WaivedByName { get; set; }
}

public class UpdateDefectDto
{
    public string? Status { get; set; }
    public string? AssigneeName { get; set; }
    public string? Notes { get; set; }
}
