using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace designinsightshub.Data.Entities;

/// <summary>
/// Represents a named set of validation rules configured under governance,
/// optionally linked to a specific stage, disciplines, or model scopes.
/// </summary>
[Table("RuleSets")]
public class RuleSet
{
    /// <summary>
    /// Gets or sets the unique primary key identifier for the rule set.
    /// </summary>
    [Key]
    public Guid Id { get; set; }

    /// <summary>
    /// Gets or sets the foreign key referencing the parent governance configuration.
    /// </summary>
    [Required]
    public Guid GovernanceConfigId { get; set; }

    /// <summary>
    /// Gets or sets the optional foreign key referencing the stage this rule set is scoped to.
    /// </summary>
    public Guid? StageId { get; set; }

    /// <summary>
    /// Gets or sets the display name of the rule set.
    /// </summary>
    [Required]
    [MaxLength(256)]
    public string Name { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the optional detailed description of the rule set.
    /// </summary>
    public string? Description { get; set; }

    /// <summary>
    /// Gets or sets the JSONB array of discipline codes or names associated with this rule set.
    /// </summary>
    public string? Disciplines { get; set; }

    /// <summary>
    /// Gets or sets the JSONB array of model scope identifiers this rule set applies to.
    /// </summary>
    public string? ScopeModelIds { get; set; }

    /// <summary>
    /// Gets or sets the JSONB filter group conditions applied at the rule set level.
    /// </summary>
    public string? Filters { get; set; }

    /// <summary>
    /// Gets or sets the UTC timestamp when the rule set was created.
    /// </summary>
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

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
    /// Gets or sets the collection of individual rules belonging to this rule set.
    /// </summary>
    public virtual ICollection<Rule> Rules { get; set; } = new List<Rule>();
}
