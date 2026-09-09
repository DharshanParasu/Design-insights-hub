using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace designinsightshub.Data.Entities;

/// <summary>
/// Represents a clash detection test report imported from Navisworks, Model Coordination,
/// or other clash detection engines for a project.
/// </summary>
[Table("ClashReports")]
public class ClashReport
{
    /// <summary>
    /// Gets or sets the unique primary key identifier for the clash report.
    /// </summary>
    [Key]
    public Guid Id { get; set; }

    /// <summary>
    /// Gets or sets the foreign key referencing the associated project.
    /// </summary>
    [Required]
    public Guid ProjectId { get; set; }

    /// <summary>
    /// Gets or sets the name of the clash test (e.g., "MEP vs Structural").
    /// </summary>
    [Required]
    [MaxLength(256)]
    public string TestName { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the name or description of Selection Set A.
    /// </summary>
    [MaxLength(256)]
    public string? SelectionAName { get; set; }

    /// <summary>
    /// Gets or sets the name or description of Selection Set B.
    /// </summary>
    [MaxLength(256)]
    public string? SelectionBName { get; set; }

    /// <summary>
    /// Gets or sets the source format or engine of the report (e.g., navisworks_xml, acc_model_coordination, revit).
    /// Defaults to "navisworks_xml".
    /// </summary>
    [Required]
    [MaxLength(32)]
    public string Source { get; set; } = "navisworks_xml";

    /// <summary>
    /// Gets or sets the total number of clashes found in the test.
    /// Defaults to 0.
    /// </summary>
    public int TotalClashes { get; set; } = 0;

    /// <summary>
    /// Gets or sets the count of newly identified clashes.
    /// Defaults to 0.
    /// </summary>
    public int NewCount { get; set; } = 0;

    /// <summary>
    /// Gets or sets the count of unresolved active clashes.
    /// Defaults to 0.
    /// </summary>
    public int ActiveCount { get; set; } = 0;

    /// <summary>
    /// Gets or sets the count of clashes currently reviewed.
    /// </summary>
    public int ReviewedCount { get; set; } = 0;

    /// <summary>
    /// Gets or sets the count of approved / resolved clashes.
    /// Defaults to 0.
    /// </summary>
    public int ApprovedCount { get; set; } = 0;

    /// <summary>
    /// Gets or sets the optional foreign key referencing the user who imported this report.
    /// </summary>
    public Guid? ImportedByUserId { get; set; }

    /// <summary>
    /// Gets or sets the UTC timestamp when the clash report was imported.
    /// </summary>
    public DateTime ImportedAt { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// Gets or sets the raw clash report payload stored as JSONB.
    /// </summary>
    public string? RawData { get; set; }

    /// <summary>
    /// Gets or sets the navigation property to the associated project.
    /// </summary>
    [ForeignKey(nameof(ProjectId))]
    public virtual Project Project { get; set; } = null!;

    /// <summary>
    /// Gets or sets the navigation property to the user who imported the report, if applicable.
    /// </summary>
    [ForeignKey(nameof(ImportedByUserId))]
    public virtual User? ImportedByUser { get; set; }
}
