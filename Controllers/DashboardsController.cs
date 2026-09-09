using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using designinsightshub.Data;
using designinsightshub.Data.Entities;

namespace designinsightshub.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DashboardsController : ControllerBase
{
    private readonly AppDbContext _db;

    public DashboardsController(AppDbContext db)
    {
        _db = db;
    }

    /// <summary>
    /// Lists dashboards, optionally filtered by project ID.
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] Guid? projectId = null)
    {
        var query = _db.Dashboards
            .Include(d => d.Pages)
                .ThenInclude(p => p.Components)
            .AsNoTracking();

        if (projectId.HasValue)
        {
            query = query.Where(d => d.ProjectId == projectId.Value);
        }

        var dashboards = await query.OrderByDescending(d => d.UpdatedAt).ToListAsync();

        var result = dashboards.Select(MapToDto);
        return Ok(result);
    }

    /// <summary>
    /// Gets a single dashboard with all pages and components.
    /// </summary>
    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var dashboard = await _db.Dashboards
            .Include(d => d.Pages)
                .ThenInclude(p => p.Components)
            .FirstOrDefaultAsync(d => d.Id == id);

        if (dashboard == null)
        {
            return NotFound(new { error = "Dashboard not found." });
        }

        return Ok(MapToDto(dashboard));
    }

    /// <summary>
    /// Upserts a dashboard (creates or updates) with its full multi-page hierarchy.
    /// </summary>
    [HttpPost]
    [HttpPut("{id?}")]
    public async Task<IActionResult> Save(Guid? id, [FromBody] JsonElement payload)
    {
        Guid dashboardId = Guid.Empty;
        if (id.HasValue && id.Value != Guid.Empty)
        {
            dashboardId = id.Value;
        }
        else if (payload.TryGetProperty("id", out var idProp) && Guid.TryParse(idProp.GetString(), out var parsedId))
        {
            dashboardId = parsedId;
        }
        else
        {
            dashboardId = Guid.NewGuid();
        }

        if (!payload.TryGetProperty("projectId", out var pidProp) || !Guid.TryParse(pidProp.GetString(), out var projectId))
        {
            return BadRequest(new { error = "Valid projectId is required." });
        }

        var project = await _db.Projects.FindAsync(projectId);
        if (project == null)
        {
            return NotFound(new { error = "Project not found." });
        }

        var dashboard = await _db.Dashboards
            .Include(d => d.Pages)
                .ThenInclude(p => p.Components)
            .FirstOrDefaultAsync(d => d.Id == dashboardId);

        string name = payload.TryGetProperty("name", out var np) ? np.GetString() ?? "New Dashboard" : "New Dashboard";
        string? description = payload.TryGetProperty("description", out var dp) ? dp.GetString() : null;
        string? thumbnail = payload.TryGetProperty("thumbnail", out var tp) ? tp.GetString() : "📊";
        string? projectData = payload.TryGetProperty("projectData", out var pd) ? pd.GetRawText() : null;

        Guid? activePageId = null;
        if (payload.TryGetProperty("activePageId", out var apProp) && Guid.TryParse(apProp.GetString(), out var parsedApId))
        {
            activePageId = parsedApId;
        }

        if (dashboard == null)
        {
            dashboard = new Dashboard
            {
                Id = dashboardId,
                ProjectId = projectId,
                Name = name,
                Description = description,
                Thumbnail = thumbnail,
                ProjectData = projectData,
                ActivePageId = activePageId,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            _db.Dashboards.Add(dashboard);
        }
        else
        {
            dashboard.Name = name;
            dashboard.Description = description;
            dashboard.Thumbnail = thumbnail;
            dashboard.ProjectData = projectData;
            dashboard.ActivePageId = activePageId;
            dashboard.UpdatedAt = DateTime.UtcNow;

            // Remove existing pages & components
            _db.DashboardComponents.RemoveRange(dashboard.Pages.SelectMany(p => p.Components));
            _db.DashboardPages.RemoveRange(dashboard.Pages);
        }

        // Add Pages and Components
        if (payload.TryGetProperty("pages", out var pagesArray) && pagesArray.ValueKind == JsonValueKind.Array)
        {
            int pageOrder = 0;
            foreach (var p in pagesArray.EnumerateArray())
            {
                var pageId = p.TryGetProperty("id", out var pid) && Guid.TryParse(pid.GetString(), out var pgId) ? pgId : Guid.NewGuid();
                var pageName = p.TryGetProperty("name", out var pnp) ? pnp.GetString() ?? "Page" : "Page";
                var layoutJson = p.TryGetProperty("layout", out var layProp) ? layProp.GetRawText() : "[]";

                var page = new DashboardPage
                {
                    Id = pageId,
                    DashboardId = dashboard.Id,
                    Name = pageName,
                    SortOrder = pageOrder++,
                    Layout = layoutJson
                };
                _db.DashboardPages.Add(page);

                if (p.TryGetProperty("components", out var compArray) && compArray.ValueKind == JsonValueKind.Array)
                {
                    int compOrder = 0;
                    foreach (var c in compArray.EnumerateArray())
                    {
                        var compId = c.TryGetProperty("id", out var cid) && Guid.TryParse(cid.GetString(), out var cGuid) ? cGuid : Guid.NewGuid();
                        var compType = c.TryGetProperty("type", out var ctp) ? ctp.GetString() ?? "chart" : "chart";
                        var configJson = c.TryGetProperty("config", out var ccfg) ? ccfg.GetRawText() : "{}";

                        var component = new DashboardComponent
                        {
                            Id = compId,
                            PageId = page.Id,
                            Type = compType,
                            Config = configJson,
                            SortOrder = compOrder++
                        };
                        _db.DashboardComponents.Add(component);
                    }
                }
            }
        }

        await _db.SaveChangesAsync();
        return await GetById(dashboard.Id);
    }

    /// <summary>
    /// Deletes a dashboard and all its pages and components.
    /// </summary>
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var dashboard = await _db.Dashboards.FindAsync(id);
        if (dashboard == null)
        {
            return NotFound(new { error = "Dashboard not found." });
        }

        _db.Dashboards.Remove(dashboard);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    private static object MapToDto(Dashboard d)
    {
        return new
        {
            id = d.Id.ToString(),
            projectId = d.ProjectId.ToString(),
            name = d.Name,
            description = d.Description,
            thumbnail = d.Thumbnail,
            activePageId = d.ActivePageId?.ToString(),
            projectData = ParseJson<object>(d.ProjectData),
            createdAt = d.CreatedAt,
            updatedAt = d.UpdatedAt,
            pages = d.Pages.OrderBy(p => p.SortOrder).Select(p => new
            {
                id = p.Id.ToString(),
                name = p.Name,
                layout = ParseJson<object>(p.Layout) ?? new object[] { },
                components = p.Components.OrderBy(c => c.SortOrder).Select(c => new
                {
                    id = c.Id.ToString(),
                    type = c.Type,
                    config = ParseJson<object>(c.Config) ?? new { }
                })
            })
        };
    }

    private static T? ParseJson<T>(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return default;
        try
        {
            return JsonSerializer.Deserialize<T>(json);
        }
        catch
        {
            return default;
        }
    }
}
