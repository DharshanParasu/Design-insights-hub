using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace designinsightshub.Data.Entities;

/// <summary>
/// Represents a point-in-time audit snapshot executed against a project's models,
/// capturing overall scores, metrics, and discipline statistics.
/// </summary>
[Table("AuditSnapshots")]
public class AuditSnapshot
{
    /// <summary>
    /// Gets or sets the unique primary key identifier for the audit snapshot.
    /// </summary>
    [Key]
    public Guid Id { get; set; }

    /// <summary>
    /// Gets or sets the foreign key referencing the associated project.
    /// </summary>
    [Required]
    public Guid ProjectId { get; set; }

    /// <summary>
    /// Gets or sets the optional foreign key referencing the user who triggered this audit snapshot.
    /// </summary>
    public Guid? TriggeredByUserId { get; set; }

    /// <summary>
    /// Gets or sets the audit execution type (e.g., headless, viewer, scheduled, ci_cd).
    /// </summary>
    [Required]
    [MaxLength(32)]
    public string AuditType { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the aggregated overall quality/health score (0-100) for this snapshot.
    /// </summary>
    public int OverallScore { get; set; }

    /// <summary>
    /// Gets or sets the total count of elements evaluated during this audit.
    /// </summary>
    public int TotalElements { get; set; }

    /// <summary>
    /// Gets or sets the total number of validation checks performed.
    /// </summary>
    public int TotalChecks { get; set; }

    /// <summary>
    /// Gets or sets the total number of issues/defects detected.
    /// </summary>
    public int TotalIssues { get; set; }

    /// <summary>
    /// Gets or sets the JSONB payload containing discipline-level health and compliance scores.
    /// </summary>
    [Required]
    public string DisciplineScores { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the JSONB payload containing breakdown statistics per discipline.
    /// </summary>
    [Required]
    public string DisciplineStats { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the optional JSONB payload containing diff summary relative to the prior snapshot.
    /// </summary>
    public string? DiffSummary { get; set; }

    /// <summary>
    /// Gets or sets the UTC timestamp when the snapshot was recorded.
    /// </summary>
    public DateTime SnapshotAt { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// Gets or sets the navigation property to the parent project.
    /// </summary>
    [ForeignKey(nameof(ProjectId))]
    public virtual Project Project { get; set; } = null!;

    /// <summary>
    /// Gets or sets the navigation property to the user who triggered the audit, if applicable.
    /// </summary>
    [ForeignKey(nameof(TriggeredByUserId))]
    public virtual User? TriggeredByUser { get; set; }

    /// <summary>
    /// Gets or sets the collection of per-model audit results included in this snapshot.
    /// </summary>
    public virtual ICollection<AuditModelResult> ModelResults { get; set; } = new List<AuditModelResult>();

    /// <summary>
    /// Gets or sets the collection of guardrail tracking results evaluated in this snapshot.
    /// </summary>
    public virtual ICollection<GuardrailResult> GuardrailResults { get; set; } = new List<GuardrailResult>();
}
