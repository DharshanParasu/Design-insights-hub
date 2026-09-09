using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace designinsightshub.Data.Entities;

/// <summary>
/// Represents a configurable analytics dashboard belonging to a project.
/// </summary>
[Table("Dashboards")]
public class Dashboard
{
    /// <summary>
    /// Gets or sets the unique primary key identifier for the dashboard.
    /// </summary>
    [Key]
    public Guid Id { get; set; }

    /// <summary>
    /// Gets or sets the foreign key referencing the associated project.
    /// </summary>
    [Required]
    public Guid ProjectId { get; set; }

    /// <summary>
    /// Gets or sets the display name of the dashboard.
    /// </summary>
    [Required]
    [MaxLength(256)]
    public string Name { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the optional description of the dashboard.
    /// </summary>
    public string? Description { get; set; }

    /// <summary>
    /// Gets or sets the identifier of the currently active page within the dashboard.
    /// </summary>
    public Guid? ActivePageId { get; set; }

    /// <summary>
    /// Gets or sets the JSONB serialized project data containing model metadata,
    /// data sources, calculations, validation rules, and schema configuration.
    /// </summary>
    public string? ProjectData { get; set; }

    /// <summary>
    /// Gets or sets an optional thumbnail identifier or icon name for the dashboard.
    /// </summary>
    [MaxLength(16)]
    public string? Thumbnail { get; set; }

    /// <summary>
    /// Gets or sets the foreign key referencing the user who created this dashboard.
    /// </summary>
    public Guid? CreatedByUserId { get; set; }

    /// <summary>
    /// Gets or sets the UTC timestamp when the dashboard was created.
    /// </summary>
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// Gets or sets the UTC timestamp when the dashboard was last updated.
    /// </summary>
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// Gets or sets the navigation property to the associated project.
    /// </summary>
    [ForeignKey(nameof(ProjectId))]
    public virtual Project Project { get; set; } = null!;

    /// <summary>
    /// Gets or sets the navigation property to the user who created the dashboard.
    /// </summary>
    [ForeignKey(nameof(CreatedByUserId))]
    public virtual User? CreatedByUser { get; set; }

    /// <summary>
    /// Gets or sets the collection of pages contained within this dashboard.
    /// </summary>
    public virtual ICollection<DashboardPage> Pages { get; set; } = new List<DashboardPage>();
}
