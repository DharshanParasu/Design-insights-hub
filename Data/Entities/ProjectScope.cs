using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace designinsightshub.Data.Entities;

/// <summary>
/// Represents a file or model scope tracked within a project for auditing and insights.
/// </summary>
[Table("ProjectScopes")]
public class ProjectScope
{
    /// <summary>
    /// Gets or sets the unique primary key identifier for the project scope.
    /// </summary>
    [Key]
    public Guid Id { get; set; }

    /// <summary>
    /// Gets or sets the foreign key referencing the associated project.
    /// </summary>
    [Required]
    public Guid ProjectId { get; set; }

    /// <summary>
    /// Gets or sets the optional foreign key referencing the associated discipline.
    /// </summary>
    public Guid? DisciplineId { get; set; }

    /// <summary>
    /// Gets or sets the display name of the model or file.
    /// </summary>
    [Required]
    [MaxLength(512)]
    public string Name { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the Autodesk Platform Services (APS) object or line item URN.
    /// </summary>
    [Required]
    [MaxLength(1024)]
    public string Urn { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the specific version URN within APS, if available.
    /// </summary>
    [MaxLength(1024)]
    public string? VersionUrn { get; set; }

    /// <summary>
    /// Gets or sets the file type or extension (e.g., rvt, nwc, ifc).
    /// Defaults to "rvt".
    /// </summary>
    [Required]
    [MaxLength(16)]
    public string FileType { get; set; } = "rvt";

    /// <summary>
    /// Gets or sets the file size in bytes, if known.
    /// </summary>
    public long? FileSizeBytes { get; set; }

    /// <summary>
    /// Gets or sets the current version string or number of the model.
    /// </summary>
    [MaxLength(16)]
    public string? CurrentVersion { get; set; }

    /// <summary>
    /// Gets or sets the UTC timestamp when the scope was added to the project.
    /// </summary>
    public DateTime AddedAt { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// Gets or sets the navigation property to the parent project.
    /// </summary>
    [ForeignKey(nameof(ProjectId))]
    public virtual Project Project { get; set; } = null!;

    /// <summary>
    /// Gets or sets the optional navigation property to the associated discipline.
    /// </summary>
    [ForeignKey(nameof(DisciplineId))]
    public virtual Discipline? Discipline { get; set; }

    /// <summary>
    /// Gets or sets the collection of audit model results executed against this scope.
    /// </summary>
    public virtual ICollection<AuditModelResult> AuditModelResults { get; set; } = new List<AuditModelResult>();
}
