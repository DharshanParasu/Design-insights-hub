using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace designinsightshub.Data.Entities;

/// <summary>
/// Represents a distinct page or tab within a dashboard, containing a grid layout of components.
/// </summary>
[Table("DashboardPages")]
public class DashboardPage
{
    /// <summary>
    /// Gets or sets the unique primary key identifier for the dashboard page.
    /// </summary>
    [Key]
    public Guid Id { get; set; }

    /// <summary>
    /// Gets or sets the foreign key referencing the parent dashboard.
    /// </summary>
    [Required]
    public Guid DashboardId { get; set; }

    /// <summary>
    /// Gets or sets the display name of the dashboard page.
    /// </summary>
    [Required]
    [MaxLength(128)]
    public string Name { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the display sort order for ordering pages within the dashboard.
    /// Defaults to 0.
    /// </summary>
    public int SortOrder { get; set; } = 0;

    /// <summary>
    /// Gets or sets the JSONB serialized react-grid-layout configuration array defining component placement.
    /// </summary>
    [Required]
    public string Layout { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the navigation property to the parent dashboard.
    /// </summary>
    [ForeignKey(nameof(DashboardId))]
    public virtual Dashboard Dashboard { get; set; } = null!;

    /// <summary>
    /// Gets or sets the collection of dashboard components placed on this page.
    /// </summary>
    public virtual ICollection<DashboardComponent> Components { get; set; } = new List<DashboardComponent>();
}
