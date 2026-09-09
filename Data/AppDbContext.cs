using Microsoft.EntityFrameworkCore;
using designinsightshub.Data.Entities;

namespace designinsightshub.Data;

/// <summary>
/// Application database context for Design Insights Hub.
/// Manages all entity sets and configures relationships, indexes, and constraints.
/// </summary>
public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    // Domain 1-2: Users & Projects
    public DbSet<User> Users => Set<User>();
    public DbSet<Project> Projects => Set<Project>();
    public DbSet<ProjectMember> ProjectMembers => Set<ProjectMember>();
    public DbSet<ProjectScope> ProjectScopes => Set<ProjectScope>();

    // Domain 3: Governance & Compliance
    public DbSet<GovernanceConfig> GovernanceConfigs => Set<GovernanceConfig>();
    public DbSet<Discipline> Disciplines => Set<Discipline>();
    public DbSet<Stage> Stages => Set<Stage>();
    public DbSet<RuleSet> RuleSets => Set<RuleSet>();
    public DbSet<Rule> Rules => Set<Rule>();
    public DbSet<Guardrail> Guardrails => Set<Guardrail>();
    public DbSet<PermissionConfig> PermissionConfigs => Set<PermissionConfig>();

    // Domain 4: Dashboard Builder
    public DbSet<Dashboard> Dashboards => Set<Dashboard>();
    public DbSet<DashboardPage> DashboardPages => Set<DashboardPage>();
    public DbSet<DashboardComponent> DashboardComponents => Set<DashboardComponent>();

    // Domain 5: Audit Snapshots & Health Trends
    public DbSet<AuditSnapshot> AuditSnapshots => Set<AuditSnapshot>();
    public DbSet<AuditModelResult> AuditModelResults => Set<AuditModelResult>();
    public DbSet<AuditDefect> AuditDefects => Set<AuditDefect>();
    public DbSet<DefectWaiver> DefectWaivers => Set<DefectWaiver>();
    public DbSet<GuardrailResult> GuardrailResults => Set<GuardrailResult>();

    // Domain 6: Clash Coordination
    public DbSet<ClashReport> ClashReports => Set<ClashReport>();

    // Domain 7: Health Goals & Hygiene
    public DbSet<HealthGoal> HealthGoals => Set<HealthGoal>();
    public DbSet<HygieneRuleConfig> HygieneRuleConfigs => Set<HygieneRuleConfig>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // ─── Users ───────────────────────────────────────────────
        modelBuilder.Entity<User>(entity =>
        {
            entity.HasIndex(e => e.AutodeskUserId).IsUnique();
            entity.HasIndex(e => e.Email);
            entity.HasIndex(e => e.OrganizationId);
        });

        // ─── Projects ────────────────────────────────────────────
        modelBuilder.Entity<Project>(entity =>
        {
            entity.HasIndex(e => e.AccProjectId).IsUnique();
            entity.HasIndex(e => e.HubId);
            entity.HasIndex(e => e.OrganizationId);

            entity.HasOne(e => e.CreatedByUser)
                  .WithMany()
                  .HasForeignKey(e => e.CreatedByUserId)
                  .OnDelete(DeleteBehavior.Restrict);
        });

        // ─── ProjectMembers ─────────────────────────────────────
        modelBuilder.Entity<ProjectMember>(entity =>
        {
            entity.HasIndex(e => new { e.ProjectId, e.UserId }).IsUnique();

            entity.HasOne(e => e.Project)
                  .WithMany(p => p.Members)
                  .HasForeignKey(e => e.ProjectId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.User)
                  .WithMany(u => u.ProjectMemberships)
                  .HasForeignKey(e => e.UserId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        // ─── ProjectScopes ──────────────────────────────────────
        modelBuilder.Entity<ProjectScope>(entity =>
        {
            entity.HasIndex(e => e.ProjectId);
            entity.HasIndex(e => e.Urn);

            entity.HasOne(e => e.Project)
                  .WithMany(p => p.Scopes)
                  .HasForeignKey(e => e.ProjectId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.Discipline)
                  .WithMany(d => d.ProjectScopes)
                  .HasForeignKey(e => e.DisciplineId)
                  .OnDelete(DeleteBehavior.SetNull);
        });

        // ─── GovernanceConfig ───────────────────────────────────
        modelBuilder.Entity<GovernanceConfig>(entity =>
        {
            entity.HasIndex(e => e.ProjectId).IsUnique();

            entity.HasOne(e => e.Project)
                  .WithOne(p => p.GovernanceConfig)
                  .HasForeignKey<GovernanceConfig>(e => e.ProjectId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.UpdatedByUser)
                  .WithMany()
                  .HasForeignKey(e => e.UpdatedByUserId)
                  .OnDelete(DeleteBehavior.SetNull);
        });

        // ─── Disciplines ────────────────────────────────────────
        modelBuilder.Entity<Discipline>(entity =>
        {
            entity.HasOne(e => e.GovernanceConfig)
                  .WithMany(g => g.Disciplines)
                  .HasForeignKey(e => e.GovernanceConfigId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        // ─── Stages ─────────────────────────────────────────────
        modelBuilder.Entity<Stage>(entity =>
        {
            entity.HasOne(e => e.GovernanceConfig)
                  .WithMany(g => g.Stages)
                  .HasForeignKey(e => e.GovernanceConfigId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        // ─── RuleSets ───────────────────────────────────────────
        modelBuilder.Entity<RuleSet>(entity =>
        {
            entity.HasOne(e => e.GovernanceConfig)
                  .WithMany(g => g.RuleSets)
                  .HasForeignKey(e => e.GovernanceConfigId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.Stage)
                  .WithMany(s => s.RuleSets)
                  .HasForeignKey(e => e.StageId)
                  .OnDelete(DeleteBehavior.SetNull);
        });

        // ─── Rules ──────────────────────────────────────────────
        modelBuilder.Entity<Rule>(entity =>
        {
            entity.HasOne(e => e.RuleSet)
                  .WithMany(rs => rs.Rules)
                  .HasForeignKey(e => e.RuleSetId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        // ─── Guardrails ─────────────────────────────────────────
        modelBuilder.Entity<Guardrail>(entity =>
        {
            entity.HasOne(e => e.GovernanceConfig)
                  .WithMany(g => g.Guardrails)
                  .HasForeignKey(e => e.GovernanceConfigId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.Stage)
                  .WithMany(s => s.Guardrails)
                  .HasForeignKey(e => e.StageId)
                  .OnDelete(DeleteBehavior.SetNull);
        });

        // ─── PermissionConfig ───────────────────────────────────
        modelBuilder.Entity<PermissionConfig>(entity =>
        {
            entity.HasIndex(e => e.GovernanceConfigId).IsUnique();

            entity.HasOne(e => e.GovernanceConfig)
                  .WithOne(g => g.PermissionConfig)
                  .HasForeignKey<PermissionConfig>(e => e.GovernanceConfigId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        // ─── Dashboards ─────────────────────────────────────────
        modelBuilder.Entity<Dashboard>(entity =>
        {
            entity.HasIndex(e => new { e.ProjectId, e.Name }).IsUnique();

            entity.HasOne(e => e.Project)
                  .WithMany(p => p.Dashboards)
                  .HasForeignKey(e => e.ProjectId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.CreatedByUser)
                  .WithMany()
                  .HasForeignKey(e => e.CreatedByUserId)
                  .OnDelete(DeleteBehavior.SetNull);
        });

        // ─── DashboardPages ─────────────────────────────────────
        modelBuilder.Entity<DashboardPage>(entity =>
        {
            entity.HasOne(e => e.Dashboard)
                  .WithMany(d => d.Pages)
                  .HasForeignKey(e => e.DashboardId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        // ─── DashboardComponents ────────────────────────────────
        modelBuilder.Entity<DashboardComponent>(entity =>
        {
            entity.HasOne(e => e.Page)
                  .WithMany(p => p.Components)
                  .HasForeignKey(e => e.PageId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        // ─── AuditSnapshots ─────────────────────────────────────
        modelBuilder.Entity<AuditSnapshot>(entity =>
        {
            entity.HasIndex(e => new { e.ProjectId, e.SnapshotAt });

            entity.HasOne(e => e.Project)
                  .WithMany(p => p.AuditSnapshots)
                  .HasForeignKey(e => e.ProjectId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.TriggeredByUser)
                  .WithMany()
                  .HasForeignKey(e => e.TriggeredByUserId)
                  .OnDelete(DeleteBehavior.SetNull);
        });

        // ─── AuditModelResults ──────────────────────────────────
        modelBuilder.Entity<AuditModelResult>(entity =>
        {
            entity.HasIndex(e => e.AuditSnapshotId);
            entity.HasIndex(e => e.ProjectScopeId);

            entity.HasOne(e => e.AuditSnapshot)
                  .WithMany(s => s.ModelResults)
                  .HasForeignKey(e => e.AuditSnapshotId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.ProjectScope)
                  .WithMany(ps => ps.AuditModelResults)
                  .HasForeignKey(e => e.ProjectScopeId)
                  .OnDelete(DeleteBehavior.Restrict);
        });

        // ─── AuditDefects ───────────────────────────────────────
        modelBuilder.Entity<AuditDefect>(entity =>
        {
            entity.HasIndex(e => e.AuditModelResultId);
            entity.HasIndex(e => e.Status);

            entity.HasOne(e => e.AuditModelResult)
                  .WithMany(mr => mr.Defects)
                  .HasForeignKey(e => e.AuditModelResultId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.AssigneeUser)
                  .WithMany()
                  .HasForeignKey(e => e.AssigneeUserId)
                  .OnDelete(DeleteBehavior.SetNull);
        });

        // ─── DefectWaivers ──────────────────────────────────────
        modelBuilder.Entity<DefectWaiver>(entity =>
        {
            entity.HasOne(e => e.AuditDefect)
                  .WithMany(d => d.Waivers)
                  .HasForeignKey(e => e.AuditDefectId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.WaivedByUser)
                  .WithMany()
                  .HasForeignKey(e => e.WaivedByUserId)
                  .OnDelete(DeleteBehavior.Restrict);
        });

        // ─── GuardrailResults ───────────────────────────────────
        modelBuilder.Entity<GuardrailResult>(entity =>
        {
            entity.HasOne(e => e.AuditSnapshot)
                  .WithMany(s => s.GuardrailResults)
                  .HasForeignKey(e => e.AuditSnapshotId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.Guardrail)
                  .WithMany(g => g.GuardrailResults)
                  .HasForeignKey(e => e.GuardrailId)
                  .OnDelete(DeleteBehavior.Restrict);
        });

        // ─── ClashReports ───────────────────────────────────────
        modelBuilder.Entity<ClashReport>(entity =>
        {
            entity.HasOne(e => e.Project)
                  .WithMany(p => p.ClashReports)
                  .HasForeignKey(e => e.ProjectId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.ImportedByUser)
                  .WithMany()
                  .HasForeignKey(e => e.ImportedByUserId)
                  .OnDelete(DeleteBehavior.SetNull);
        });

        // ─── HealthGoals ────────────────────────────────────────
        modelBuilder.Entity<HealthGoal>(entity =>
        {
            entity.HasIndex(e => e.ProjectId).IsUnique();

            entity.HasOne(e => e.Project)
                  .WithOne(p => p.HealthGoal)
                  .HasForeignKey<HealthGoal>(e => e.ProjectId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        // ─── HygieneRuleConfigs ─────────────────────────────────
        modelBuilder.Entity<HygieneRuleConfig>(entity =>
        {
            entity.HasIndex(e => e.ProjectId).IsUnique();

            entity.HasOne(e => e.Project)
                  .WithOne(p => p.HygieneRuleConfig)
                  .HasForeignKey<HygieneRuleConfig>(e => e.ProjectId)
                  .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
