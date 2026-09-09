using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace designinsightshub.Data.Entities;

/// <summary>
/// Represents an Autodesk Construction Cloud (ACC) project tracked within the Design Insights Hub.
/// </summary>
[Table("Projects")]
public class Project
{
    /// <summary>
    /// Gets or sets the unique primary key identifier for the project.
    /// </summary>
    [Key]
    public Guid Id { get; set; }

    /// <summary>
    /// Gets or sets the display name of the project.
    /// </summary>
    [Required]
    [MaxLength(256)]
    public string Name { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the Autodesk hub identifier where this project resides.
    /// </summary>
    [Required]
    [MaxLength(128)]
    public string HubId { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the friendly name of the Autodesk hub.
    /// </summary>
    [MaxLength(256)]
    public string? HubName { get; set; }

    /// <summary>
    /// Gets or sets the Autodesk Construction Cloud (ACC) project identifier.
    /// </summary>
    [Required]
    [MaxLength(128)]
    public string AccProjectId { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the detailed description of the project.
    /// </summary>
    [Column(TypeName = "text")]
    public string? Description { get; set; }

    /// <summary>
    /// Gets or sets the project status (e.g., Active, Archived, Completed).
    /// Defaults to "Active".
    /// </summary>
    [Required]
    [MaxLength(32)]
    public string Status { get; set; } = "Active";

    /// <summary>
    /// Gets or sets the optional organization identifier for multi-tenancy.
    /// </summary>
    [MaxLength(128)]
    public string? OrganizationId { get; set; }

    /// <summary>
    /// Gets or sets the foreign key referencing the user who created this project record.
    /// </summary>
    [Required]
    public Guid CreatedByUserId { get; set; }

    /// <summary>
    /// Gets or sets the UTC timestamp when the project record was created.
    /// </summary>
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// Gets or sets the UTC timestamp when the project record was last updated.
    /// </summary>
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// Gets or sets the navigation property to the user who created this project.
    /// </summary>
    [ForeignKey(nameof(CreatedByUserId))]
    public virtual User CreatedByUser { get; set; } = null!;

    /// <summary>
    /// Gets or sets the collection of project members.
    /// </summary>
    public virtual ICollection<ProjectMember> Members { get; set; } = new List<ProjectMember>();

    /// <summary>
    /// Gets or sets the collection of model/file scopes defined for this project.
    /// </summary>
    public virtual ICollection<ProjectScope> Scopes { get; set; } = new List<ProjectScope>();

    /// <summary>
    /// Gets or sets the governance configuration for this project.
    /// </summary>
    public virtual GovernanceConfig? GovernanceConfig { get; set; }

    /// <summary>
    /// Gets or sets the collection of dashboards associated with this project.
    /// </summary>
    public virtual ICollection<Dashboard> Dashboards { get; set; } = new List<Dashboard>();

    /// <summary>
    /// Gets or sets the collection of audit snapshots recorded for this project.
    /// </summary>
    public virtual ICollection<AuditSnapshot> AuditSnapshots { get; set; } = new List<AuditSnapshot>();

    /// <summary>
    /// Gets or sets the collection of clash detection reports for this project.
    /// </summary>
    public virtual ICollection<ClashReport> ClashReports { get; set; } = new List<ClashReport>();

    /// <summary>
    /// Gets or sets the health goal configuration for this project.
    /// </summary>
    public virtual HealthGoal? HealthGoal { get; set; }

    /// <summary>
    /// Gets or sets the hygiene rule configuration for this project.
    /// </summary>
    public virtual HygieneRuleConfig? HygieneRuleConfig { get; set; }
}
