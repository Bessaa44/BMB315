using KonferansApi.Models;
using Microsoft.EntityFrameworkCore;

namespace KonferansApi.Data;

// Sütun adları snake_case'e çevrilir (UseSnakeCaseNamingConvention) ve database/schema.sql ile birebir eşleşir.
public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Paper> Papers => Set<Paper>();
    public DbSet<PaperAuthor> PaperAuthors => Set<PaperAuthor>();
    public DbSet<PaperReviewer> PaperReviewers => Set<PaperReviewer>();
    public DbSet<Review> Reviews => Set<Review>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<User>(e =>
        {
            e.ToTable("users");
            e.HasIndex(u => u.Email).IsUnique();
        });

        b.Entity<Paper>(e =>
        {
            e.ToTable("papers");
            e.HasOne(p => p.SubmittedBy).WithMany(u => u.SubmittedPapers)
                .HasForeignKey(p => p.SubmittedById).OnDelete(DeleteBehavior.Restrict);
        });

        b.Entity<PaperAuthor>(e =>
        {
            e.ToTable("paper_authors");
            e.HasOne(a => a.Paper).WithMany(p => p.Authors)
                .HasForeignKey(a => a.PaperId).OnDelete(DeleteBehavior.Cascade);
        });

        b.Entity<PaperReviewer>(e =>
        {
            e.ToTable("paper_reviewers");
            e.HasKey(r => new { r.PaperId, r.ReviewerId });
            e.HasOne(r => r.Paper).WithMany(p => p.Reviewers)
                .HasForeignKey(r => r.PaperId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(r => r.Reviewer).WithMany()
                .HasForeignKey(r => r.ReviewerId).OnDelete(DeleteBehavior.Cascade);
        });

        b.Entity<Review>(e =>
        {
            e.ToTable("reviews");
            e.HasIndex(r => new { r.PaperId, r.ReviewerId }).IsUnique();
            e.HasOne(r => r.Paper).WithMany(p => p.Reviews)
                .HasForeignKey(r => r.PaperId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(r => r.Reviewer).WithMany()
                .HasForeignKey(r => r.ReviewerId).OnDelete(DeleteBehavior.Cascade);
        });
    }
}
