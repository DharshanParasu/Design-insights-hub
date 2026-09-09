using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace designinsightshub.Data.Entities;

/// <summary>
/// Represents a user's membership and assigned role within a specific project.
/// </summary>
[Table("ProjectMembers")]
public class ProjectMember
{
    /// <summary>
    /// Gets or sets the unique primary key identifier for the project member record.
    /// </summary>
    [Key]
    public Guid Id { get; set; }

    /// <summary>
    /// Gets or sets the foreign key referencing the associated project.
    /// </summary>
    [Required]
    public Guid ProjectId { get; set; }

    /// <summary>
    /// Gets or sets the foreign key referencing the associated user.
    /// </summary>
    [Required]
    public Guid UserId { get; set; }

    /// <summary>
    /// Gets or sets the member's role within the project (e.g., Viewer, Editor, Admin).
    /// Defaults to "Viewer".
    /// </summary>
    [Required]
    [MaxLength(64)]
    public string ProjectRole { get; set; } = "Viewer";

    /// <summary>
    /// Gets or sets the UTC timestamp when the user joined the project.
    /// </summary>
    public DateTime JoinedAt { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// Gets or sets the navigation property to the associated project.
    /// </summary>
    [ForeignKey(nameof(ProjectId))]
    public virtual Project Project { get; set; } = null!;

    /// <summary>
    /// Gets or sets the navigation property to the associated user.
    /// </summary>
    [ForeignKey(nameof(UserId))]
    public virtual User User { get; set; } = null!;
}
