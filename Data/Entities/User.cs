using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace designinsightshub.Data.Entities;

/// <summary>
/// Represents an authenticated user within the Design Insights Hub,
/// mapped from Autodesk userinfo (APS).
/// </summary>
[Table("Users")]
public class User
{
    /// <summary>
    /// Gets or sets the unique primary key identifier for the user.
    /// </summary>
    [Key]
    public Guid Id { get; set; }

    /// <summary>
    /// Gets or sets the Autodesk user identifier (APS 'sub' claim from userinfo).
    /// </summary>
    [Required]
    [MaxLength(128)]
    public string AutodeskUserId { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the user's primary email address.
    /// </summary>
    [Required]
    [MaxLength(256)]
    public string Email { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the display name of the user.
    /// </summary>
    [Required]
    [MaxLength(256)]
    public string DisplayName { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the URL to the user's avatar image, if available.
    /// </summary>
    [MaxLength(512)]
    public string? AvatarUrl { get; set; }

    /// <summary>
    /// Gets or sets the system role for the user (e.g., Admin, Editor, Viewer).
    /// Defaults to "Viewer".
    /// </summary>
    [Required]
    [MaxLength(32)]
    public string Role { get; set; } = "Viewer";

    /// <summary>
    /// Gets or sets the optional organization identifier for multi-tenancy.
    /// </summary>
    [MaxLength(128)]
    public string? OrganizationId { get; set; }

    /// <summary>
    /// Gets or sets the UTC timestamp of the user's last login.
    /// </summary>
    public DateTime LastLoginAt { get; set; }

    /// <summary>
    /// Gets or sets the UTC timestamp when the user record was created.
    /// </summary>
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// Gets or sets the collection of project memberships associated with the user.
    /// </summary>
    public virtual ICollection<ProjectMember> ProjectMemberships { get; set; } = new List<ProjectMember>();
}
