using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using designinsightshub.Data;
using designinsightshub.Data.Entities;

namespace designinsightshub.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ProjectsController : ControllerBase
{
    private readonly AppDbContext _db;

    public ProjectsController(AppDbContext db)
    {
        _db = db;
    }

    /// <summary>
    /// Lists all projects with model counts and dashboard counts.
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? organizationId = null)
    {
        var query = _db.Projects.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(organizationId))
        {
            query = query.Where(p => p.OrganizationId == organizationId);
        }

        var list = await query
            .Select(p => new
            {
                p.Id,
                p.Name,
                p.HubId,
                p.HubName,
                p.AccProjectId,
                p.Description,
                p.Status,
                p.OrganizationId,
                p.CreatedAt,
                p.UpdatedAt,
                CreatedBy = p.CreatedByUser != null ? p.CreatedByUser.DisplayName : null,
                ScopesCount = p.Scopes.Count,
                DashboardsCount = p.Dashboards.Count,
                MembersCount = p.Members.Count,
                LatestAuditScore = p.AuditSnapshots
                    .OrderByDescending(s => s.SnapshotAt)
                    .Select(s => (int?)s.OverallScore)
                    .FirstOrDefault()
            })
            .OrderByDescending(p => p.UpdatedAt)
            .ToListAsync();

        return Ok(list);
    }

    /// <summary>
    /// Gets a single project by ID with its scopes, members, and summary.
    /// </summary>
    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var project = await _db.Projects
            .Include(p => p.Scopes)
            .Include(p => p.Members)
                .ThenInclude(m => m.User)
            .Include(p => p.CreatedByUser)
            .FirstOrDefaultAsync(p => p.Id == id);

        if (project == null)
        {
            return NotFound(new { error = "Project not found." });
        }

        return Ok(new
        {
            project.Id,
            project.Name,
            project.HubId,
            project.HubName,
            project.AccProjectId,
            project.Description,
            project.Status,
            project.OrganizationId,
            project.CreatedAt,
            project.UpdatedAt,
            CreatedBy = project.CreatedByUser?.DisplayName,
            Scopes = project.Scopes.Select(s => new
            {
                s.Id,
                s.Name,
                s.Urn,
                s.VersionUrn,
                s.FileType,
                s.FileSizeBytes,
                s.CurrentVersion,
                s.DisciplineId,
                s.AddedAt
            }),
            Members = project.Members.Select(m => new
            {
                m.Id,
                m.UserId,
                m.User.DisplayName,
                m.User.Email,
                m.ProjectRole,
                m.JoinedAt
            })
        });
    }

    /// <summary>
    /// Creates a new project record.
    /// </summary>
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateProjectDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Name) || string.IsNullOrWhiteSpace(dto.AccProjectId))
        {
            return BadRequest(new { error = "Name and AccProjectId are required." });
        }

        // Resolve or create fallback user if createdByUserId not provided
        Guid userId = dto.CreatedByUserId ?? Guid.Empty;
        if (userId == Guid.Empty)
        {
            var firstUser = await _db.Users.FirstOrDefaultAsync();
            if (firstUser == null)
            {
                firstUser = new User
                {
                    Id = Guid.NewGuid(),
                    AutodeskUserId = "sys-default",
                    Email = "admin@designinsightshub.com",
                    DisplayName = "System Administrator",
                    Role = "Admin",
                    LastLoginAt = DateTime.UtcNow,
                    CreatedAt = DateTime.UtcNow
                };
                _db.Users.Add(firstUser);
                await _db.SaveChangesAsync();
            }
            userId = firstUser.Id;
        }

        var project = new Project
        {
            Id = dto.Id.HasValue && dto.Id.Value != Guid.Empty ? dto.Id.Value : Guid.NewGuid(),
            Name = dto.Name,
            HubId = dto.HubId ?? string.Empty,
            HubName = dto.HubName,
            AccProjectId = dto.AccProjectId,
            Description = dto.Description,
            Status = dto.Status ?? "Active",
            OrganizationId = dto.OrganizationId,
            CreatedByUserId = userId,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _db.Projects.Add(project);

        // Add creator as Admin member
        _db.ProjectMembers.Add(new ProjectMember
        {
            Id = Guid.NewGuid(),
            ProjectId = project.Id,
            UserId = userId,
            ProjectRole = "Admin",
            JoinedAt = DateTime.UtcNow
        });

        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = project.Id }, project);
    }

    /// <summary>
    /// Updates an existing project.
    /// </summary>
    [HttpPut("{id}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateProjectDto dto)
    {
        var project = await _db.Projects.FindAsync(id);
        if (project == null)
        {
            return NotFound(new { error = "Project not found." });
        }

        if (!string.IsNullOrWhiteSpace(dto.Name)) project.Name = dto.Name;
        if (!string.IsNullOrWhiteSpace(dto.HubId)) project.HubId = dto.HubId;
        if (dto.HubName != null) project.HubName = dto.HubName;
        if (!string.IsNullOrWhiteSpace(dto.AccProjectId)) project.AccProjectId = dto.AccProjectId;
        if (dto.Description != null) project.Description = dto.Description;
        if (!string.IsNullOrWhiteSpace(dto.Status)) project.Status = dto.Status;
        if (dto.OrganizationId != null) project.OrganizationId = dto.OrganizationId;

        project.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return Ok(project);
    }

    /// <summary>
    /// Deletes a project and all associated configurations, dashboards, and audit snapshots.
    /// </summary>
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var project = await _db.Projects.FindAsync(id);
        if (project == null)
        {
            return NotFound(new { error = "Project not found." });
        }

        _db.Projects.Remove(project);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    /// <summary>
    /// Gets all scoped models configured for a project.
    /// </summary>
    [HttpGet("{id}/scopes")]
    public async Task<IActionResult> GetScopes(Guid id)
    {
        var scopes = await _db.ProjectScopes
            .Where(s => s.ProjectId == id)
            .OrderBy(s => s.Name)
            .ToListAsync();

        return Ok(scopes);
    }

    /// <summary>
    /// Bulk updates/replaces the scoped models for a project.
    /// </summary>
    [HttpPut("{id}/scopes")]
    public async Task<IActionResult> SaveScopes(Guid id, [FromBody] List<ScopeInputDto> scopes)
    {
        var project = await _db.Projects.Include(p => p.Scopes).FirstOrDefaultAsync(p => p.Id == id);
        if (project == null)
        {
            return NotFound(new { error = "Project not found." });
        }

        // Remove existing scopes
        _db.ProjectScopes.RemoveRange(project.Scopes);

        // Add new scopes
        foreach (var s in scopes)
        {
            _db.ProjectScopes.Add(new ProjectScope
            {
                Id = s.Id.HasValue && s.Id.Value != Guid.Empty ? s.Id.Value : Guid.NewGuid(),
                ProjectId = id,
                DisciplineId = s.DisciplineId,
                Name = s.Name,
                Urn = s.Urn,
                VersionUrn = s.VersionUrn,
                FileType = string.IsNullOrWhiteSpace(s.FileType) ? "rvt" : s.FileType,
                FileSizeBytes = s.FileSizeBytes,
                CurrentVersion = s.CurrentVersion,
                AddedAt = DateTime.UtcNow
            });
        }

        project.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        var updated = await _db.ProjectScopes.Where(s => s.ProjectId == id).ToListAsync();
        return Ok(updated);
    }
}

public class CreateProjectDto
{
    public Guid? Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? HubId { get; set; }
    public string? HubName { get; set; }
    public string AccProjectId { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? Status { get; set; }
    public string? OrganizationId { get; set; }
    public Guid? CreatedByUserId { get; set; }
}

public class UpdateProjectDto
{
    public string? Name { get; set; }
    public string? HubId { get; set; }
    public string? HubName { get; set; }
    public string? AccProjectId { get; set; }
    public string? Description { get; set; }
    public string? Status { get; set; }
    public string? OrganizationId { get; set; }
}

public class ScopeInputDto
{
    public Guid? Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Urn { get; set; } = string.Empty;
    public string? VersionUrn { get; set; }
    public string? FileType { get; set; }
    public long? FileSizeBytes { get; set; }
    public string? CurrentVersion { get; set; }
    public Guid? DisciplineId { get; set; }
}
