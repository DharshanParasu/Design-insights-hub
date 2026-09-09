using System;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using designinsightshub.Data;
using designinsightshub.Data.Entities;

namespace designinsightshub.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UsersController : ControllerBase
{
    private readonly AppDbContext _db;

    public UsersController(AppDbContext db)
    {
        _db = db;
    }

    /// <summary>
    /// Syncs an authenticated Autodesk user profile into the database.
    /// Creates a new user record or updates existing user's LastLoginAt.
    /// </summary>
    [HttpPost("sync")]
    public async Task<IActionResult> SyncUser([FromBody] UserSyncDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.AutodeskUserId) || string.IsNullOrWhiteSpace(dto.Email))
        {
            return BadRequest(new { error = "AutodeskUserId and Email are required." });
        }

        var user = await _db.Users.FirstOrDefaultAsync(u => u.AutodeskUserId == dto.AutodeskUserId);
        if (user == null)
        {
            user = new User
            {
                Id = Guid.NewGuid(),
                AutodeskUserId = dto.AutodeskUserId,
                Email = dto.Email,
                DisplayName = string.IsNullOrWhiteSpace(dto.DisplayName) ? dto.Email : dto.DisplayName,
                AvatarUrl = dto.AvatarUrl,
                Role = string.IsNullOrWhiteSpace(dto.Role) ? "Admin" : dto.Role, // First or default admin
                OrganizationId = dto.OrganizationId,
                LastLoginAt = DateTime.UtcNow,
                CreatedAt = DateTime.UtcNow
            };
            _db.Users.Add(user);
        }
        else
        {
            user.DisplayName = string.IsNullOrWhiteSpace(dto.DisplayName) ? user.DisplayName : dto.DisplayName;
            user.AvatarUrl = dto.AvatarUrl ?? user.AvatarUrl;
            user.LastLoginAt = DateTime.UtcNow;
            if (!string.IsNullOrWhiteSpace(dto.OrganizationId))
            {
                user.OrganizationId = dto.OrganizationId;
            }
        }

        await _db.SaveChangesAsync();
        return Ok(user);
    }

    /// <summary>
    /// Gets a user by their Autodesk user ID or internal GUID.
    /// </summary>
    [HttpGet("{idOrAutodeskId}")]
    public async Task<IActionResult> GetUser(string idOrAutodeskId)
    {
        User? user = null;
        if (Guid.TryParse(idOrAutodeskId, out var guid))
        {
            user = await _db.Users.FindAsync(guid);
        }
        user ??= await _db.Users.FirstOrDefaultAsync(u => u.AutodeskUserId == idOrAutodeskId);

        if (user == null)
        {
            return NotFound(new { error = "User not found." });
        }
        return Ok(user);
    }

    /// <summary>
    /// Lists all registered platform users.
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetAllUsers([FromQuery] string? organizationId = null)
    {
        var query = _db.Users.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(organizationId))
        {
            query = query.Where(u => u.OrganizationId == organizationId);
        }

        var users = await query.OrderByDescending(u => u.LastLoginAt).ToListAsync();
        return Ok(users);
    }
}

public class UserSyncDto
{
    public string AutodeskUserId { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? DisplayName { get; set; }
    public string? AvatarUrl { get; set; }
    public string? Role { get; set; }
    public string? OrganizationId { get; set; }
}
