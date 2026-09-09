using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace designinsightshub.Data.Entities;

/// <summary>
/// Represents an engineering or architectural discipline (e.g., Architecture, Structural, MEP)
/// configured under a project's governance settings.
/// </summary>
[Table("Disciplines")]
public class Discipline
{
    /// <summary>
    /// Gets or sets the unique primary key identifier for the discipline.
    /// </summary>
    [Key]
    public Guid Id { get; set; }

    /// <summary>
    /// Gets or sets the foreign key referencing the parent governance configuration.
    /// </summary>
    [Required]
    public Guid GovernanceConfigId { get; set; }

    /// <summary>
    /// Gets or sets the full display name of the discipline (e.g., "Architecture", "Structural").
    /// </summary>
    [Required]
    [MaxLength(128)]
    public string Name { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the short code representing the discipline (e.g., "ARC", "STR", "MEP").
    /// </summary>
    [Required]
    [MaxLength(8)]
    public string Code { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the hex color string representing the discipline (e.g., "#3b82f6").
    /// </summary>
    [Required]
    [MaxLength(9)]
    public string Color { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the JSONB array of model source names mapped to this discipline.
    /// </summary>
    public string? MappedSources { get; set; }

    /// <summary>
    /// Gets or sets the JSONB array of file URNs mapped to this discipline.
    /// </summary>
    public string? MappedFileUrns { get; set; }

    /// <summary>
    /// Gets or sets the JSONB array of workset names associated with this discipline.
    /// </summary>
    public string? Worksets { get; set; }

    /// <summary>
    /// Gets or sets the JSONB filter conditions used to match model elements to this discipline.
    /// </summary>
    public string? Filters { get; set; }

    /// <summary>
    /// Gets or sets the sort order index for displaying disciplines.
    /// Defaults to 0.
    /// </summary>
    public int SortOrder { get; set; } = 0;

    /// <summary>
    /// Gets or sets the navigation property to the parent governance configuration.
    /// </summary>
    [ForeignKey(nameof(GovernanceConfigId))]
    public virtual GovernanceConfig GovernanceConfig { get; set; } = null!;

    /// <summary>
    /// Gets or sets the collection of project scopes assigned to this discipline.
    /// </summary>
    public virtual ICollection<ProjectScope> ProjectScopes { get; set; } = new List<ProjectScope>();
}
