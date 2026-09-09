using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace designinsightshub.Data.Entities;

/// <summary>
/// Represents a formal waiver or exception granted for an audit defect,
/// documenting the justification, category, and approving user.
/// </summary>
[Table("DefectWaivers")]
public class DefectWaiver
{
    /// <summary>
    /// Gets or sets the unique primary key identifier for the defect waiver.
    /// </summary>
    [Key]
    public Guid Id { get; set; }

    /// <summary>
    /// Gets or sets the foreign key referencing the waived audit defect.
    /// </summary>
    [Required]
    public Guid AuditDefectId { get; set; }

    /// <summary>
    /// Gets or sets the classification category of the waiver (e.g., False Positive, Design Intent, Known Limitation, Temporary Exemption).
    /// </summary>
    [Required]
    [MaxLength(64)]
    public string WaiverCategory { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the detailed justification and reason why this defect was waived.
    /// </summary>
    [Required]
    public string Reason { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the foreign key referencing the user who granted the waiver.
    /// </summary>
    [Required]
    public Guid WaivedByUserId { get; set; }

    /// <summary>
    /// Gets or sets the display name of the user who granted the waiver.
    /// </summary>
    [Required]
    [MaxLength(256)]
    public string WaivedByName { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the UTC timestamp when the waiver was granted.
    /// </summary>
    public DateTime WaivedAt { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// Gets or sets the navigation property to the associated audit defect.
    /// </summary>
    [ForeignKey(nameof(AuditDefectId))]
    public virtual AuditDefect AuditDefect { get; set; } = null!;

    /// <summary>
    /// Gets or sets the navigation property to the user who granted the waiver.
    /// </summary>
    [ForeignKey(nameof(WaivedByUserId))]
    public virtual User WaivedByUser { get; set; } = null!;
}
