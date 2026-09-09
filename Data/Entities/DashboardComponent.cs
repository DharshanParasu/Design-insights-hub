using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace designinsightshub.Data.Entities;

/// <summary>
/// Represents an individual widget or visual component placed on a dashboard page.
/// </summary>
[Table("DashboardComponents")]
public class DashboardComponent
{
    /// <summary>
    /// Gets or sets the unique primary key identifier for the dashboard component.
    /// </summary>
    [Key]
    public Guid Id { get; set; }

    /// <summary>
    /// Gets or sets the foreign key referencing the parent dashboard page.
    /// </summary>
    [Required]
    public Guid PageId { get; set; }

    /// <summary>
    /// Gets or sets the component visual type (e.g., viewer, pie, bar, line, kpi, table).
    /// </summary>
    [Required]
    [MaxLength(32)]
    public string Type { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the JSONB serialized configuration settings for this component.
    /// </summary>
    [Required]
    public string Config { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the display sort order for ordering components on the page.
    /// Defaults to 0.
    /// </summary>
    public int SortOrder { get; set; } = 0;

    /// <summary>
    /// Gets or sets the navigation property to the parent dashboard page.
    /// </summary>
    [ForeignKey(nameof(PageId))]
    public virtual DashboardPage Page { get; set; } = null!;
}
