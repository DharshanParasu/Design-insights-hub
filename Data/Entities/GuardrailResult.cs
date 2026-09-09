using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace designinsightshub.Data.Entities;

/// <summary>
/// Represents the evaluation result of a specific guardrail metric within an audit snapshot.
/// </summary>
[Table("GuardrailResults")]
public class GuardrailResult
{
    /// <summary>
    /// Gets or sets the unique primary key identifier for the guardrail result.
    /// </summary>
    [Key]
    public Guid Id { get; set; }

    /// <summary>
    /// Gets or sets the foreign key referencing the associated audit snapshot.
    /// </summary>
    [Required]
    public Guid AuditSnapshotId { get; set; }

    /// <summary>
    /// Gets or sets the foreign key referencing the evaluated guardrail rule.
    /// </summary>
    [Required]
    public Guid GuardrailId { get; set; }

    /// <summary>
    /// Gets or sets the measured current value computed from the model elements.
    /// </summary>
    public decimal CurrentValue { get; set; }

    /// <summary>
    /// Gets or sets the expected target value defined in the guardrail.
    /// </summary>
    public decimal TargetValue { get; set; }

    /// <summary>
    /// Gets or sets the compliance or completion percentage relative to the target value.
    /// </summary>
    public int Percentage { get; set; }

    /// <summary>
    /// Gets or sets the evaluation status outcome (e.g., safe, warning, breach).
    /// </summary>
    [Required]
    [MaxLength(16)]
    public string Status { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the textual description of the delta or difference from target (e.g., "+120 m² over limit").
    /// </summary>
    [MaxLength(128)]
    public string? DeltaText { get; set; }

    /// <summary>
    /// Gets or sets the navigation property to the parent audit snapshot.
    /// </summary>
    [ForeignKey(nameof(AuditSnapshotId))]
    public virtual AuditSnapshot AuditSnapshot { get; set; } = null!;

    /// <summary>
    /// Gets or sets the navigation property to the associated guardrail definition.
    /// </summary>
    [ForeignKey(nameof(GuardrailId))]
    public virtual Guardrail Guardrail { get; set; } = null!;
}
