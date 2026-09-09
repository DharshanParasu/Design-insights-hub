using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace designinsightshub.Data.Entities;

/// <summary>
/// Represents a specific hygiene or compliance defect detected on a model element during an audit.
/// </summary>
[Table("AuditDefects")]
public class AuditDefect
{
    /// <summary>
    /// Gets or sets the unique primary key identifier for the audit defect.
    /// </summary>
    [Key]
    public Guid Id { get; set; }

    /// <summary>
    /// Gets or sets the foreign key referencing the associated model audit result.
    /// </summary>
    [Required]
    public Guid AuditModelResultId { get; set; }

    /// <summary>
    /// Gets or sets the internal database ID (dbId) of the element within the viewer / APS derivative.
    /// </summary>
    public int ElementDbId { get; set; }

    /// <summary>
    /// Gets or sets the persistent external identifier or GUID of the element from the authoring tool (Revit).
    /// </summary>
    [MaxLength(128)]
    public string? ElementExternalId { get; set; }

    /// <summary>
    /// Gets or sets the name or type description of the defective element.
    /// </summary>
    [Required]
    [MaxLength(512)]
    public string ElementName { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the Revit category of the element (e.g., pane, wall, door).
    /// </summary>
    [MaxLength(128)]
    public string? Category { get; set; }

    /// <summary>
    /// Gets or sets the level or storey where the element is located.
    /// </summary>
    [MaxLength(128)]
    public string? Level { get; set; }

    /// <summary>
    /// Gets or sets the engineering or design discipline (e.g., Architectural, Structural, MEP).
    /// </summary>
    [MaxLength(128)]
    public string? Discipline { get; set; }

    /// <summary>
    /// Gets or sets the identifier of the rule that was violated.
    /// </summary>
    [MaxLength(128)]
    public string? RuleId { get; set; }

    /// <summary>
    /// Gets or sets the descriptive name of the violated audit rule.
    /// </summary>
    [Required]
    [MaxLength(512)]
    public string RuleName { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the severity classification of the defect (e.g., error, warning, info).
    /// </summary>
    [Required]
    [MaxLength(16)]
    public string Severity { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the current resolution status of the defect (e.g., open, waived, resolved).
    /// Defaults to "open".
    /// </summary>
    [Required]
    [MaxLength(16)]
    public string Status { get; set; } = "open";

    /// <summary>
    /// Gets or sets the name of the property or parameter that failed validation, if applicable.
    /// </summary>
    [MaxLength(128)]
    public string? Property { get; set; }

    /// <summary>
    /// Gets or sets the expected parameter value or pattern according to the rule.
    /// </summary>
    [MaxLength(512)]
    public string? ExpectedValue { get; set; }

    /// <summary>
    /// Gets or sets the actual parameter value found on the element.
    /// </summary>
    [MaxLength(512)]
    public string? FoundValue { get; set; }

    /// <summary>
    /// Gets or sets the optional foreign key referencing the assigned user.
    /// </summary>
    public Guid? AssigneeUserId { get; set; }

    /// <summary>
    /// Gets or sets the display name of the assignee, if assigned.
    /// </summary>
    [MaxLength(256)]
    public string? AssigneeName { get; set; }

    /// <summary>
    /// Gets or sets additional comments, notes, or resolution guidance.
    /// </summary>
    public string? Notes { get; set; }

    /// <summary>
    /// Gets or sets the navigation property to the parent model audit result.
    /// </summary>
    [ForeignKey(nameof(AuditModelResultId))]
    public virtual AuditModelResult AuditModelResult { get; set; } = null!;

    /// <summary>
    /// Gets or sets the navigation property to the assigned user, if applicable.
    /// </summary>
    [ForeignKey(nameof(AssigneeUserId))]
    public virtual User? AssigneeUser { get; set; }

    /// <summary>
    /// Gets or sets the collection of waivers granted for this defect.
    /// </summary>
    public virtual ICollection<DefectWaiver> Waivers { get; set; } = new List<DefectWaiver>();
}
