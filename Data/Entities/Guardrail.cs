using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace designinsightshub.Data.Entities;

/// <summary>
/// Represents a quality or design metric guardrail configured under governance,
/// defining target values, units, operators, and tolerance thresholds.
/// </summary>
[Table("Guardrails")]
public class Guardrail
{
    /// <summary>
    /// Gets or sets the unique primary key identifier for the guardrail.
    /// </summary>
    [Key]
    public Guid Id { get; set; }

    /// <summary>
    /// Gets or sets the foreign key referencing the parent governance configuration.
    /// </summary>
    [Required]
    public Guid GovernanceConfigId { get; set; }

    /// <summary>
    /// Gets or sets the optional foreign key referencing the stage this guardrail is scoped to.
    /// </summary>
    public Guid? StageId { get; set; }

    /// <summary>
    /// Gets or sets the display name of the guardrail.
    /// </summary>
    [Required]
    [MaxLength(256)]
    public string Name { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the classification category for the guardrail (e.g., Geometry, Performance, Standards).
    /// </summary>
    [Required]
    [MaxLength(128)]
    public string Category { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the optional discipline restriction for this guardrail.
    /// </summary>
    [MaxLength(128)]
    public string? Discipline { get; set; }

    /// <summary>
    /// Gets or sets the JSONB array of scope model identifiers this guardrail applies to.
    /// </summary>
    public string? ScopeModelIds { get; set; }

    /// <summary>
    /// Gets or sets the JSONB element filter query defining which model elements are evaluated.
    /// </summary>
    [Required]
    public string ElementFilter { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the JSONB computation definition specifying the metric function and property.
    /// </summary>
    [Required]
    public string Computation { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the numeric target value expected for this guardrail metric.
    /// </summary>
    public decimal TargetValue { get; set; }

    /// <summary>
    /// Gets or sets the unit of measurement for the target value (e.g., "count", "m2", "mm", "%").
    /// </summary>
    [Required]
    [MaxLength(32)]
    public string TargetUnit { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the target comparison operator (e.g., "<=", ">=", "range").
    /// </summary>
    [Required]
    [MaxLength(8)]
    public string TargetOperator { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the acceptable tolerance percentage deviation from the target value.
    /// Defaults to 0.
    /// </summary>
    public decimal TolerancePercent { get; set; } = 0m;

    /// <summary>
    /// Gets or sets the threshold percentage at which a warning status is triggered.
    /// Defaults to 85.
    /// </summary>
    public decimal WarningThresholdPercent { get; set; } = 85m;

    /// <summary>
    /// Gets or sets the navigation property to the parent governance configuration.
    /// </summary>
    [ForeignKey(nameof(GovernanceConfigId))]
    public virtual GovernanceConfig GovernanceConfig { get; set; } = null!;

    /// <summary>
    /// Gets or sets the optional navigation property to the associated project stage.
    /// </summary>
    [ForeignKey(nameof(StageId))]
    public virtual Stage? Stage { get; set; }

    /// <summary>
    /// Gets or sets the collection of guardrail execution results recorded across snapshots.
    /// </summary>
    public virtual ICollection<GuardrailResult> GuardrailResults { get; set; } = new List<GuardrailResult>();
}
