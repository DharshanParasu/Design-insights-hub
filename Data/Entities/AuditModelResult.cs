using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace designinsightshub.Data.Entities;

/// <summary>
/// Represents the audit results and hygiene metrics for a specific model scope
/// within an audit snapshot.
/// </summary>
[Table("AuditModelResults")]
public class AuditModelResult
{
    /// <summary>
    /// Gets or sets the unique primary key identifier for the model audit result.
    /// </summary>
    [Key]
    public Guid Id { get; set; }

    /// <summary>
    /// Gets or sets the foreign key referencing the associated audit snapshot.
    /// </summary>
    [Required]
    public Guid AuditSnapshotId { get; set; }

    /// <summary>
    /// Gets or sets the foreign key referencing the audited project scope (model/file).
    /// </summary>
    [Required]
    public Guid ProjectScopeId { get; set; }

    /// <summary>
    /// Gets or sets the computed health score (0-100) for this model.
    /// </summary>
    public int HealthScore { get; set; }

    /// <summary>
    /// Gets or sets the letter or tier grade representing the model health (e.g., A, B, C, Needs Attention).
    /// </summary>
    [Required]
    [MaxLength(32)]
    public string HealthGrade { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the version string of the model when audited.
    /// </summary>
    [MaxLength(16)]
    public string? AuditedVersion { get; set; }

    /// <summary>
    /// Gets or sets the total number of elements present in the model.
    /// </summary>
    public int TotalElements { get; set; }

    /// <summary>
    /// Gets or sets the count of 3D physical model elements.
    /// </summary>
    public int ModelElements { get; set; }

    /// <summary>
    /// Gets or sets the count of 2D annotative elements (dimensions, tags, text, etc.).
    /// </summary>
    public int AnnotativeElements { get; set; }

    /// <summary>
    /// Gets or sets the count of Revit warnings reported for the model.
    /// Defaults to 0.
    /// </summary>
    public int WarningsCount { get; set; } = 0;

    /// <summary>
    /// Gets or sets the count of duplicate element instances detected.
    /// Defaults to 0.
    /// </summary>
    public int DuplicateElements { get; set; } = 0;

    /// <summary>
    /// Gets or sets the count of in-place family instances found in the model.
    /// Defaults to 0.
    /// </summary>
    public int InPlaceFamilies { get; set; } = 0;

    /// <summary>
    /// Gets or sets the count of purgeable unused families, types, or materials.
    /// Defaults to 0.
    /// </summary>
    public int PurgeableUnused { get; set; } = 0;

    /// <summary>
    /// Gets or sets the count of imported CAD drawings (DWG/DXF/DGN) found in the model.
    /// Defaults to 0.
    /// </summary>
    public int CadImports { get; set; } = 0;

    /// <summary>
    /// Gets or sets the count of unpinned Revit links.
    /// Defaults to 0.
    /// </summary>
    public int UnpinnedLinks { get; set; } = 0;

    /// <summary>
    /// Gets or sets the count of elements categorized as generic models.
    /// Defaults to 0.
    /// </summary>
    public int GenericModels { get; set; } = 0;

    /// <summary>
    /// Gets or sets the count of unconnected MEP duct, pipe, or conduit endpoints.
    /// Defaults to 0.
    /// </summary>
    public int UnconnectedMep { get; set; } = 0;

    /// <summary>
    /// Gets or sets the percentage of views not placed on any sheet.
    /// Defaults to 0.
    /// </summary>
    public decimal ViewsNotOnSheetsPct { get; set; } = 0m;

    /// <summary>
    /// Gets or sets the model file size in megabytes (MB), if known.
    /// </summary>
    public decimal? FileSizeMb { get; set; }

    /// <summary>
    /// Gets or sets the navigation property to the parent audit snapshot.
    /// </summary>
    [ForeignKey(nameof(AuditSnapshotId))]
    public virtual AuditSnapshot AuditSnapshot { get; set; } = null!;

    /// <summary>
    /// Gets or sets the navigation property to the associated project scope.
    /// </summary>
    [ForeignKey(nameof(ProjectScopeId))]
    public virtual ProjectScope ProjectScope { get; set; } = null!;

    /// <summary>
    /// Gets or sets the collection of individual defects found in this model during the audit.
    /// </summary>
    public virtual ICollection<AuditDefect> Defects { get; set; } = new List<AuditDefect>();
}
