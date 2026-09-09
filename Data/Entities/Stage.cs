using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace designinsightshub.Data.Entities;

/// <summary>
/// Represents a project delivery stage or milestone (e.g., Concept, Schematic Design, Detailed Design)
/// configured under governance settings.
/// </summary>
[Table("Stages")]
public class Stage
{
    /// <summary>
    /// Gets or sets the unique primary key identifier for the stage.
    /// </summary>
    [Key]
    public Guid Id { get; set; }

    /// <summary>
    /// Gets or sets the foreign key referencing the parent governance configuration.
    /// </summary>
    [Required]
    public Guid GovernanceConfigId { get; set; }

    /// <summary>
    /// Gets or sets the full display name of the stage (e.g., "Detailed Design").
    /// </summary>
    [Required]
    [MaxLength(256)]
    public string Name { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the code identifying the stage (e.g., "STAGE_3", "DD").
    /// </summary>
    [Required]
    [MaxLength(64)]
    public string Code { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the target completion deadline date/time for the stage, if set.
    /// </summary>
    public DateTime? Deadline { get; set; }

    /// <summary>
    /// Gets or sets the target compliance score percentage required for this stage.
    /// Defaults to 90.
    /// </summary>
    public int TargetCompliance { get; set; } = 90;

    /// <summary>
    /// Gets or sets the optional detailed description of the stage requirements.
    /// </summary>
    public string? Description { get; set; }

    /// <summary>
    /// Gets or sets the hex color string representing the stage.
    /// Defaults to "#3b82f6".
    /// </summary>
    [Required]
    [MaxLength(9)]
    public string Color { get; set; } = "#3b82f6";

    /// <summary>
    /// Gets or sets a value indicating whether this stage has been marked as completed.
    /// Defaults to false.
    /// </summary>
    public bool IsCompleted { get; set; } = false;

    /// <summary>
    /// Gets or sets the sort order index for stage progression.
    /// Defaults to 0.
    /// </summary>
    public int SortOrder { get; set; } = 0;

    /// <summary>
    /// Gets or sets the navigation property to the parent governance configuration.
    /// </summary>
    [ForeignKey(nameof(GovernanceConfigId))]
    public virtual GovernanceConfig GovernanceConfig { get; set; } = null!;

    /// <summary>
    /// Gets or sets the collection of rule sets associated with this stage.
    /// </summary>
    public virtual ICollection<RuleSet> RuleSets { get; set; } = new List<RuleSet>();

    /// <summary>
    /// Gets or sets the collection of guardrails associated with this stage.
    /// </summary>
    public virtual ICollection<Guardrail> Guardrails { get; set; } = new List<Guardrail>();
}
