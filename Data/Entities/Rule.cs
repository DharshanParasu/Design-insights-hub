using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace designinsightshub.Data.Entities;

/// <summary>
/// Represents an individual validation rule within a rule set, checking element properties
/// against specified operators, values, and severity levels.
/// </summary>
[Table("Rules")]
public class Rule
{
    /// <summary>
    /// Gets or sets the unique primary key identifier for the rule.
    /// </summary>
    [Key]
    public Guid Id { get; set; }

    /// <summary>
    /// Gets or sets the foreign key referencing the parent rule set.
    /// </summary>
    [Required]
    public Guid RuleSetId { get; set; }

    /// <summary>
    /// Gets or sets the display name or statement of the rule.
    /// </summary>
    [Required]
    [MaxLength(512)]
    public string Name { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the model element property path being evaluated (e.g., "Category", "Comments").
    /// </summary>
    [Required]
    [MaxLength(128)]
    public string Property { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the comparison operator (e.g., exists, not_empty, equals, contains, regex, range).
    /// </summary>
    [Required]
    [MaxLength(32)]
    public string Operator { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the expected value or pattern for the operator comparison.
    /// </summary>
    [MaxLength(512)]
    public string? Value { get; set; }

    /// <summary>
    /// Gets or sets the violation severity level (e.g., "Error", "Warning", "Info").
    /// Defaults to "Error".
    /// </summary>
    [Required]
    [MaxLength(16)]
    public string Severity { get; set; } = "Error";

    /// <summary>
    /// Gets or sets the optional discipline restriction for this rule.
    /// </summary>
    [MaxLength(128)]
    public string? Discipline { get; set; }

    /// <summary>
    /// Gets or sets the JSONB filter group conditions applied specifically to this rule.
    /// </summary>
    public string? Filters { get; set; }

    /// <summary>
    /// Gets or sets the sort order index within the rule set.
    /// Defaults to 0.
    /// </summary>
    public int SortOrder { get; set; } = 0;

    /// <summary>
    /// Gets or sets the navigation property to the parent rule set.
    /// </summary>
    [ForeignKey(nameof(RuleSetId))]
    public virtual RuleSet RuleSet { get; set; } = null!;
}
