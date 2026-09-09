using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace designinsightshub.Data.Entities;

/// <summary>
/// Represents role-based permission settings for governance management,
/// mapping administrative, editorial, and viewing roles as JSONB arrays.
/// </summary>
[Table("PermissionConfigs")]
public class PermissionConfig
{
    /// <summary>
    /// Gets or sets the unique primary key identifier for the permission configuration.
    /// </summary>
    [Key]
    public Guid Id { get; set; }

    /// <summary>
    /// Gets or sets the foreign key referencing the associated governance configuration.
    /// </summary>
    [Required]
    public Guid GovernanceConfigId { get; set; }

    /// <summary>
    /// Gets or sets the JSONB array of role names granted administrator permissions.
    /// </summary>
    [Required]
    public string AdminRoles { get; set; } = "[]";

    /// <summary>
    /// Gets or sets the JSONB array of role names granted editor permissions.
    /// </summary>
    [Required]
    public string EditorRoles { get; set; } = "[]";

    /// <summary>
    /// Gets or sets the JSONB array of role names granted viewer permissions.
    /// </summary>
    [Required]
    public string ViewerRoles { get; set; } = "[]";

    /// <summary>
    /// Gets or sets the navigation property to the parent governance configuration.
    /// </summary>
    [ForeignKey(nameof(GovernanceConfigId))]
    public virtual GovernanceConfig GovernanceConfig { get; set; } = null!;
}
