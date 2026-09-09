using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace designinsightshub.Data.Entities;

/// <summary>
/// Represents project-level BIM health target goals and thresholds used for compliance benchmarking.
/// </summary>
[Table("HealthGoals")]
public class HealthGoal
{
    /// <summary>
    /// Gets or sets the unique primary key identifier for the health goal.
    /// </summary>
    [Key]
    public Guid Id { get; set; }

    /// <summary>
    /// Gets or sets the foreign key referencing the associated project.
    /// </summary>
    [Required]
    public Guid ProjectId { get; set; }

    /// <summary>
    /// Gets or sets the maximum allowable warning count.
    /// Defaults to 100.
    /// </summary>
    public int MaxWarnings { get; set; } = 100;

    /// <summary>
    /// Gets or sets the maximum allowable duplicate element count.
    /// Defaults to 0.
    /// </summary>
    public int MaxDuplicates { get; set; } = 0;

    /// <summary>
    /// Gets or sets the maximum allowable in-place family instance count.
    /// Defaults to 0.
    /// </summary>
    public int MaxInPlaceFamilies { get; set; } = 0;

    /// <summary>
    /// Gets or sets the maximum allowable purgeable unused elements.
    /// Defaults to 100.
    /// </summary>
    public int MaxPurgeable { get; set; } = 100;

    /// <summary>
    /// Gets or sets the maximum allowable imported CAD drawings.
    /// Defaults to 0.
    /// </summary>
    public int MaxCadImports { get; set; } = 0;

    /// <summary>
    /// Gets or sets the maximum allowable unconnected MEP elements.
    /// Defaults to 0.
    /// </summary>
    public int MaxUnconnectedMep { get; set; } = 0;

    /// <summary>
    /// Gets or sets the maximum allowable unenclosed room elements.
    /// Defaults to 0.
    /// </summary>
    public int MaxUnenclosedRooms { get; set; } = 0;

    /// <summary>
    /// Gets or sets the maximum allowable unplaced room elements.
    /// Defaults to 0.
    /// </summary>
    public int MaxUnplacedRooms { get; set; } = 0;

    /// <summary>
    /// Gets or sets the maximum allowable percentage of views not placed on sheets.
    /// Defaults to 20.
    /// </summary>
    public decimal MaxViewsNotOnSheetsPct { get; set; } = 20m;

    /// <summary>
    /// Gets or sets the maximum allowable count of families exceeding 5 MB in size.
    /// Defaults to 0.
    /// </summary>
    public int MaxFamiliesOver5Mb { get; set; } = 0;

    /// <summary>
    /// Gets or sets the maximum allowable count of custom object styles.
    /// Defaults to 50.
    /// </summary>
    public int MaxCustomObjectStyles { get; set; } = 50;

    /// <summary>
    /// Gets or sets the UTC timestamp when the health goals were last updated.
    /// </summary>
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// Gets or sets the navigation property to the associated project.
    /// </summary>
    [ForeignKey(nameof(ProjectId))]
    public virtual Project Project { get; set; } = null!;
}
