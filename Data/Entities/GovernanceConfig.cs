using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace designinsightshub.Data.Entities;

/// <summary>
/// Represents the governance configuration for a project, defining
/// disciplines, stages, rulesets, guardrails, and permission roles.
/// </summary>
[Table("GovernanceConfigs")]
public class GovernanceConfig
{
    /// <summary>
    /// Gets or sets the unique primary key identifier for the governance configuration.
    /// </summary>
    [Key]
    public Guid Id { get; set; }

    /// <summary>
    /// Gets or sets the foreign key referencing the associated project.
    /// </summary>
    [Required]
    public Guid ProjectId { get; set; }

    /// <summary>
    /// Gets or sets the governance schema version (e.g., "2.0").
    /// Defaults to "2.0".
    /// </summary>
    [Required]
    [MaxLength(16)]
    public string Version { get; set; } = "2.0";

    /// <summary>
    /// Gets or sets a value indicating whether scopes have been configured for the project.
    /// Defaults to false.
    /// </summary>
    public bool HasConfiguredScopes { get; set; } = false;

    /// <summary>
    /// Gets or sets the UTC timestamp when the governance configuration was last updated.
    /// </summary>
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// Gets or sets the foreign key referencing the user who last updated this configuration.
    /// </summary>
    public Guid? UpdatedByUserId { get; set; }

    /// <summary>
    /// Gets or sets the navigation property to the associated project.
    /// </summary>
    [ForeignKey(nameof(ProjectId))]
    public virtual Project Project { get; set; } = null!;

    /// <summary>
    /// Gets or sets the navigation property to the user who last updated this configuration.
    /// </summary>
    [ForeignKey(nameof(UpdatedByUserId))]
    public virtual User? UpdatedByUser { get; set; }

    /// <summary>
    /// Gets or sets the collection of disciplines defined under this governance configuration.
    /// </summary>
    public virtual ICollection<Discipline> Disciplines { get; set; } = new List<Discipline>();

    /// <summary>
    /// Gets or sets the collection of stages defined under this governance configuration.
    /// </summary>
    public virtual ICollection<Stage> Stages { get; set; } = new List<Stage>();

    /// <summary>
    /// Gets or sets the collection of rule sets defined under this governance configuration.
    /// </summary>
    public virtual ICollection<RuleSet> RuleSets { get; set; } = new List<RuleSet>();

    /// <summary>
    /// Gets or sets the collection of guardrails defined under this governance configuration.
    /// </summary>
    public virtual ICollection<Guardrail> Guardrails { get; set; } = new List<Guardrail>();

    /// <summary>
    /// Gets or sets the permission configuration associated with this governance configuration.
    /// </summary>
    public virtual PermissionConfig? PermissionConfig { get; set; }
}
