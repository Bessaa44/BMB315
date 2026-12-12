using System.ComponentModel.DataAnnotations.Schema;

namespace KonferansApi.Models;

public class User
{
    public int Id { get; set; }
    public string FullName { get; set; } = "";
    public string Email { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string Role { get; set; } = Roles.Author;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<Paper> SubmittedPapers { get; set; } = new();
}

public class Paper
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public string Abstract { get; set; } = "";
    /// <summary>Virgülle ayrılmış anahtar kelimeler (veritabanında tek sütun).</summary>
    public string Keywords { get; set; } = "";
    public string Track { get; set; } = "";
    public string Status { get; set; } = Statuses.Submitted;
    public string FileName { get; set; } = "";
    public int SubmittedById { get; set; }
    public DateTime SubmittedAt { get; set; } = DateTime.UtcNow;

    public User? SubmittedBy { get; set; }
    public List<PaperAuthor> Authors { get; set; } = new();
    public List<PaperReviewer> Reviewers { get; set; } = new();
    public List<Review> Reviews { get; set; } = new();

    [NotMapped]
    public List<string> KeywordList =>
        Keywords.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries).ToList();
}

public class PaperAuthor
{
    public int Id { get; set; }
    public int PaperId { get; set; }
    public string FullName { get; set; } = "";
    public string Email { get; set; } = "";
    public string Institution { get; set; } = "";
    public int SortOrder { get; set; }

    public Paper? Paper { get; set; }
}

public class PaperReviewer
{
    public int PaperId { get; set; }
    public int ReviewerId { get; set; }
    public DateTime AssignedAt { get; set; } = DateTime.UtcNow;

    public Paper? Paper { get; set; }
    public User? Reviewer { get; set; }
}

public class Review
{
    public int Id { get; set; }
    public int PaperId { get; set; }
    public int ReviewerId { get; set; }
    public int Score { get; set; }
    public string Recommendation { get; set; } = "";
    public string Comment { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Paper? Paper { get; set; }
    public User? Reviewer { get; set; }
}
