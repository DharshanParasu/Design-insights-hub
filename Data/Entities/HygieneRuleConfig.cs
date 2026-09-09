using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace designinsightshub.Data.Entities;

/// <summary>
/// Represents project-level configuration for BIM hygiene and model audit rules,
/// stored as JSONB.
/// </summary>
[Table("HygieneRuleConfigs")]
public class HygieneRuleConfig
{
    /// <summary>
    /// Gets or sets the unique primary key identifier for the hygiene rule configuration.
    /// </summary>
    [Key]
    public Guid Id { get; set; }

    /// <summary>
    /// Gets or sets the foreign key referencing the associated project.
    /// </summary>
    [Required]
    public Guid ProjectId { get; set; }

    /// <summary>
    /// Gets or sets the complete hygiene rule configuration definition stored as JSONB.
    /// </summary>
    [Required]
    public string RulesJson { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the UTC timestamp when the configuration was last updated.
    /// </summary>
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// Gets or sets the navigation property to the associated project.
    /// </summary>
    [ForeignKey(nameof(ProjectId))]
    public virtual Project Project { get; set; } = null!;
}
