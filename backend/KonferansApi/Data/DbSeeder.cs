using System.Text.Json;
using KonferansApi.Models;
using Microsoft.EntityFrameworkCore;

namespace KonferansApi.Data;

/// <summary>Yalnızca geliştirme ortamında, veritabanı boşsa örnek kullanıcı ve bildirileri ekler.</summary>
public static class DbSeeder
{
    private const string AuthorPassword = "Yazar123!";
    private const string ReviewerPassword = "Hakem123!";
    private const string AdminPassword = "Yonetici123!";

    private record SeedAuthor(string Ad, string Eposta, string Kurum);
    private record SeedReview(string Hakem, int Puan, string Oneri, string Yorum, DateTime Tarih);
    private record SeedPaper(
        string Baslik, string Ozet, List<string> AnahtarKelimeler, string Konu, string Durum,
        DateTime GonderimTarihi, string DosyaAdi, List<SeedAuthor> Yazarlar,
        List<string> Hakemler, List<SeedReview> Degerlendirmeler);

    public static async Task SeedAsync(AppDbContext db, string baseDirectory)
    {
        if (await db.Users.AnyAsync()) return;

        var path = Path.Combine(baseDirectory, "Data", "seed-papers.json");
        var seed = JsonSerializer.Deserialize<List<SeedPaper>>(
            await File.ReadAllTextAsync(path), new JsonSerializerOptions { PropertyNameCaseInsensitive = true }) ?? new();

        var users = new Dictionary<string, User>(); // anahtar: e-posta
        User AddUser(string ad, string eposta, string sifre, string rol)
        {
            var u = new User { FullName = ad, Email = eposta, PasswordHash = BCrypt.Net.BCrypt.HashPassword(sifre), Role = rol };
            users[eposta] = u;
            db.Users.Add(u);
            return u;
        }

        AddUser("Ayşe Yılmaz", "yazar@ornek.com", AuthorPassword, Roles.Author);
        AddUser("Prof. Dr. Mehmet Kaya", "hakem@ornek.com", ReviewerPassword, Roles.Reviewer);
        AddUser("Program Komitesi Başkanı", "yonetici@ornek.com", AdminPassword, Roles.Admin);
        AddUser("Doç. Dr. Elif Demir", "elif.demir@ornek.com", ReviewerPassword, Roles.Reviewer);
        AddUser("Dr. Öğr. Üyesi Can Aydın", "can.aydin@ornek.com", ReviewerPassword, Roles.Reviewer);
        AddUser("Prof. Dr. Zeynep Arslan", "zeynep.arslan@ornek.com", ReviewerPassword, Roles.Reviewer);

        // Her bildirinin ilk yazarı, bildiriyi gönderen hesap olarak eklenir
        foreach (var p in seed)
        {
            var first = p.Yazarlar[0];
            if (!users.ContainsKey(first.Eposta)) AddUser(first.Ad, first.Eposta, AuthorPassword, Roles.Author);
        }
        await db.SaveChangesAsync();

        var byName = users.Values.Where(u => u.Role == Roles.Reviewer).ToDictionary(u => u.FullName);

        foreach (var s in seed)
        {
            var paper = new Paper
            {
                Title = s.Baslik,
                Abstract = s.Ozet,
                Keywords = string.Join(",", s.AnahtarKelimeler),
                Track = s.Konu,
                Status = s.Durum,
                FileName = s.DosyaAdi,
                SubmittedAt = DateTime.SpecifyKind(s.GonderimTarihi, DateTimeKind.Utc),
                SubmittedById = users[s.Yazarlar[0].Eposta].Id,
                Authors = s.Yazarlar.Select((a, i) => new PaperAuthor
                {
                    FullName = a.Ad, Email = a.Eposta, Institution = a.Kurum, SortOrder = i,
                }).ToList(),
                Reviewers = s.Hakemler.Select(h => new PaperReviewer { ReviewerId = byName[h].Id }).ToList(),
                Reviews = s.Degerlendirmeler.Select(d => new Review
                {
                    ReviewerId = byName[d.Hakem].Id,
                    Score = d.Puan,
                    Recommendation = d.Oneri,
                    Comment = d.Yorum,
                    CreatedAt = DateTime.SpecifyKind(d.Tarih, DateTimeKind.Utc),
                }).ToList(),
            };
            db.Papers.Add(paper);
        }
        await db.SaveChangesAsync();
    }
}
