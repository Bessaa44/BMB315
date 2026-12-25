using KonferansApi.Data;
using KonferansApi.Dtos;
using KonferansApi.Models;
using KonferansApi.Security;
using KonferansApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KonferansApi.Controllers;

[ApiController]
[Route("api/papers")]
[Authorize]
public class PapersController(AppDbContext db, Notifier notifier) : ApiControllerBase
{
    // ---------------------------------------------------------------- Liste

    /// <summary>Bildirileri listeler: arama, durum/konu filtresi ve sayfalama. Her rol yalnızca görmeye yetkili olduğu bildirileri görür.</summary>
    [HttpGet]
    public async Task<ActionResult<PagedResultDto>> List(
        [FromQuery] string? arama, [FromQuery] string? durum, [FromQuery] string? konu,
        [FromQuery] int sayfa = 1, [FromQuery] int boyut = 5)
    {
        var errors = new Dictionary<string, string>();
        if (!string.IsNullOrWhiteSpace(durum) && !Statuses.All.Contains(durum)) errors["durum"] = "Geçersiz durum.";
        if (!string.IsNullOrWhiteSpace(konu) && !Tracks.All.Contains(konu)) errors["konu"] = "Geçersiz konu alanı.";
        if (errors.Count > 0) return Invalid(errors);

        sayfa = Math.Max(sayfa, 1);
        boyut = Math.Clamp(boyut, 1, 50);

        var visible = VisiblePapers();
        var q = visible;

        if (!string.IsNullOrWhiteSpace(durum)) q = q.Where(p => p.Status == durum);
        if (!string.IsNullOrWhiteSpace(konu)) q = q.Where(p => p.Track == konu);
        if (!string.IsNullOrWhiteSpace(arama))
        {
            var pattern = "%" + arama.Trim().Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_") + "%";
            q = q.Where(p =>
                EF.Functions.ILike(p.Title, pattern) ||
                EF.Functions.ILike(p.Keywords, pattern) ||
                EF.Functions.ILike(p.Track, pattern) ||
                p.Authors.Any(a => EF.Functions.ILike(a.FullName, pattern)));
        }

        var toplam = await q.CountAsync();

        var rows = await q
            .OrderByDescending(p => p.SubmittedAt).ThenByDescending(p => p.Id)
            .Skip((sayfa - 1) * boyut).Take(boyut)
            .Select(p => new
            {
                p.Id, p.Title, p.Keywords, p.Track, p.Status, p.SubmittedAt,
                Authors = p.Authors.OrderBy(a => a.SortOrder).Select(a => a.FullName).ToList(),
            })
            .ToListAsync();

        var items = rows.Select(r => new PaperListItemDto(
            r.Id, r.Title, SplitKeywords(r.Keywords), r.Track, r.Status, r.SubmittedAt, r.Authors)).ToList();

        // Özet kartları filtrelerden bağımsız, kullanıcının görebildiği tüm bildirileri sayar
        var counts = await visible.GroupBy(p => p.Status)
            .Select(g => new { Durum = g.Key, Adet = g.Count() }).ToListAsync();
        var durumSayilari = Statuses.All.ToDictionary(s => s, s => counts.FirstOrDefault(c => c.Durum == s)?.Adet ?? 0);

        var toplamSayfa = Math.Max(1, (int)Math.Ceiling(toplam / (double)boyut));
        return Ok(new PagedResultDto(items, toplam, sayfa, boyut, toplamSayfa, durumSayilari));
    }

    // ---------------------------------------------------------------- Detay

    [HttpGet("{id:int}")]
    public async Task<ActionResult<PaperDto>> Get(int id)
    {
        var paper = await LoadFull(id, track: false);
        if (paper is null) return Error(StatusCodes.Status404NotFound, "Bildiri bulunamadı.");
        if (!CanView(paper)) return Error(StatusCodes.Status403Forbidden, "Bu bildiriyi görüntüleme yetkiniz yok.");
        return Ok(ToDto(paper));
    }

    // ---------------------------------------------------------------- Ekleme

    [HttpPost]
    [Authorize(Roles = Roles.Author)]
    public async Task<ActionResult<PaperDto>> Create(PaperInputDto input)
    {
        var errors = Validate(input);
        if (errors.Count > 0) return Invalid(errors);

        var paper = new Paper
        {
            Title = input.Baslik!.Trim(),
            Abstract = input.Ozet!.Trim(),
            Keywords = string.Join(",", CleanKeywords(input.AnahtarKelimeler)),
            Track = input.Konu!,
            FileName = input.DosyaAdi!.Trim(),
            Status = Statuses.Submitted,
            SubmittedById = CurrentUserId,
            SubmittedAt = DateTime.UtcNow,
            Authors = ToAuthors(input.Yazarlar!),
        };
        db.Papers.Add(paper);
        await db.SaveChangesAsync();

        var created = await LoadFull(paper.Id, track: false);
        await notifier.SendAsync("paper:submitted", created!, Recipients(created!));
        return CreatedAtAction(nameof(Get), new { id = paper.Id }, ToDto(created!));
    }

    // ---------------------------------------------------------------- Güncelleme

    [HttpPut("{id:int}")]
    [Authorize(Roles = $"{Roles.Author},{Roles.Admin}")]
    public async Task<ActionResult<PaperDto>> Update(int id, PaperInputDto input)
    {
        var paper = await LoadFull(id, track: true);
        if (paper is null) return Error(StatusCodes.Status404NotFound, "Bildiri bulunamadı.");

        var isAdmin = CurrentRole == Roles.Admin;
        if (!isAdmin && paper.SubmittedById != CurrentUserId)
            return Error(StatusCodes.Status403Forbidden, "Yalnızca kendi bildirinizi düzenleyebilirsiniz.");
        if (!isAdmin && paper.Status != Statuses.Submitted && paper.Status != Statuses.RevisionRequested)
            return Error(StatusCodes.Status409Conflict, "Bildiri bu aşamada düzenlenemez.");

        var errors = Validate(input);
        if (errors.Count > 0) return Invalid(errors);

        paper.Title = input.Baslik!.Trim();
        paper.Abstract = input.Ozet!.Trim();
        paper.Keywords = string.Join(",", CleanKeywords(input.AnahtarKelimeler));
        paper.Track = input.Konu!;
        paper.FileName = input.DosyaAdi!.Trim();

        var oldStatus = paper.Status;

        // Revizyon istenen bildiri düzeltilip kaydedilince yeniden incelemeye alınır
        if (paper.Status == Statuses.RevisionRequested) paper.Status = Statuses.UnderReview;

        db.PaperAuthors.RemoveRange(paper.Authors.ToList());
        foreach (var author in ToAuthors(input.Yazarlar!))
        {
            author.PaperId = paper.Id;
            db.PaperAuthors.Add(author);
        }
        await db.SaveChangesAsync();

        var updated = await LoadFull(id, track: false);
        await NotifyIfStatusChanged(oldStatus, updated!);
        return Ok(ToDto(updated!));
    }

    // ---------------------------------------------------------------- Silme

    [HttpDelete("{id:int}")]
    [Authorize(Roles = $"{Roles.Author},{Roles.Admin}")]
    public async Task<IActionResult> Delete(int id)
    {
        var paper = await db.Papers.FirstOrDefaultAsync(p => p.Id == id);
        if (paper is null) return Error(StatusCodes.Status404NotFound, "Bildiri bulunamadı.");

        var isAdmin = CurrentRole == Roles.Admin;
        if (!isAdmin && paper.SubmittedById != CurrentUserId)
            return Error(StatusCodes.Status403Forbidden, "Yalnızca kendi bildirinizi silebilirsiniz.");
        if (!isAdmin && paper.Status != Statuses.Submitted)
            return Error(StatusCodes.Status409Conflict, "İncelemeye alınmış bildiri silinemez.");

        db.Papers.Remove(paper); // yazarlar, hakem atamaları ve değerlendirmeler FK ile (CASCADE) silinir
        await db.SaveChangesAsync();
        return NoContent();
    }

    // ---------------------------------------------------------------- Durum

    [HttpPatch("{id:int}/status")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<ActionResult<PaperDto>> ChangeStatus(int id, StatusInputDto input)
    {
        if (string.IsNullOrWhiteSpace(input.Durum) || !Statuses.All.Contains(input.Durum))
            return Invalid(new() { ["durum"] = $"Durum şunlardan biri olmalı: {string.Join(", ", Statuses.All)}." });

        var paper = await db.Papers.FirstOrDefaultAsync(p => p.Id == id);
        if (paper is null) return Error(StatusCodes.Status404NotFound, "Bildiri bulunamadı.");

        var oldStatus = paper.Status;
        paper.Status = input.Durum;
        await db.SaveChangesAsync();

        var updated = await LoadFull(id, track: false);
        await NotifyIfStatusChanged(oldStatus, updated!);
        return Ok(ToDto(updated!));
    }

    // ---------------------------------------------------------------- Hakem atama

    [HttpPost("{id:int}/reviewers")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<ActionResult<PaperDto>> AssignReviewer(int id, AssignReviewerDto input)
    {
        if (input.HakemId is null) return Invalid(new() { ["hakemId"] = "Hakem seçin." });

        var paper = await db.Papers.Include(p => p.Reviewers).FirstOrDefaultAsync(p => p.Id == id);
        if (paper is null) return Error(StatusCodes.Status404NotFound, "Bildiri bulunamadı.");

        var reviewer = await db.Users.FirstOrDefaultAsync(u => u.Id == input.HakemId && u.Role == Roles.Reviewer);
        if (reviewer is null) return Invalid(new() { ["hakemId"] = "Seçilen kullanıcı bir hakem değil." });

        if (paper.Reviewers.Any(r => r.ReviewerId == reviewer.Id))
            return Error(StatusCodes.Status409Conflict, "Bu hakem zaten atanmış.");
        if (paper.SubmittedById == reviewer.Id)
            return Invalid(new() { ["hakemId"] = "Hakem kendi bildirisine atanamaz." });

        var oldStatus = paper.Status;
        db.PaperReviewers.Add(new PaperReviewer { PaperId = paper.Id, ReviewerId = reviewer.Id });
        if (paper.Status == Statuses.Submitted) paper.Status = Statuses.UnderReview;
        await db.SaveChangesAsync();

        var updated = await LoadFull(id, track: false);
        await NotifyIfStatusChanged(oldStatus, updated!);
        return CreatedAtAction(nameof(Get), new { id }, ToDto(updated!));
    }

    [HttpDelete("{id:int}/reviewers/{reviewerId:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> UnassignReviewer(int id, int reviewerId)
    {
        var assignment = await db.PaperReviewers.FirstOrDefaultAsync(r => r.PaperId == id && r.ReviewerId == reviewerId);
        if (assignment is null) return Error(StatusCodes.Status404NotFound, "Hakem ataması bulunamadı.");

        if (await db.Reviews.AnyAsync(r => r.PaperId == id && r.ReviewerId == reviewerId))
            return Error(StatusCodes.Status409Conflict, "Değerlendirmesini göndermiş hakemin ataması kaldırılamaz.");

        db.PaperReviewers.Remove(assignment);
        await db.SaveChangesAsync();
        return NoContent();
    }

    // ---------------------------------------------------------------- Değerlendirme

    [HttpPost("{id:int}/reviews")]
    [Authorize(Roles = Roles.Reviewer)]
    public async Task<ActionResult<ReviewDto>> AddReview(int id, ReviewInputDto input)
    {
        var paper = await db.Papers.AsNoTracking().FirstOrDefaultAsync(p => p.Id == id);
        if (paper is null) return Error(StatusCodes.Status404NotFound, "Bildiri bulunamadı.");

        var uid = CurrentUserId;
        if (!await db.PaperReviewers.AnyAsync(r => r.PaperId == id && r.ReviewerId == uid))
            return Error(StatusCodes.Status403Forbidden, "Bu bildiriye hakem olarak atanmadınız.");

        var errors = new Dictionary<string, string>();
        var yorum = input.Yorum?.Trim() ?? "";
        if (input.Puan is null || input.Puan < 1 || input.Puan > 10) errors["puan"] = "Puan 1 ile 10 arasında olmalı.";
        if (string.IsNullOrWhiteSpace(input.Oneri) || !Recommendations.All.Contains(input.Oneri))
            errors["oneri"] = "Öneri Kabul, Revizyon veya Red olmalı.";
        if (yorum.Length < 10 || yorum.Length > 2000) errors["yorum"] = "Yorum 10-2000 karakter olmalı.";
        else if (!InputRules.IsSafeText(yorum)) errors["yorum"] = InputRules.UnsafeTextMessage;
        if (errors.Count > 0) return Invalid(errors);

        if (await db.Reviews.AnyAsync(r => r.PaperId == id && r.ReviewerId == uid))
            return Error(StatusCodes.Status409Conflict, "Bu bildiriyi zaten değerlendirdiniz.");

        var review = new Review
        {
            PaperId = id,
            ReviewerId = uid,
            Score = input.Puan!.Value,
            Recommendation = input.Oneri!,
            Comment = yorum,
            CreatedAt = DateTime.UtcNow,
        };
        db.Reviews.Add(review);
        await db.SaveChangesAsync();

        // Yalnızca yöneticiye: yazar karar öncesi değerlendirmeden haberdar edilmez
        await notifier.SendAsync("paper:reviewed", paper, Array.Empty<int>());

        var name = User.FindFirst("name")!.Value;
        var dto = new ReviewDto(review.Id, uid, name, review.Score, review.Recommendation, review.Comment, review.CreatedAt);
        return CreatedAtAction(nameof(Get), new { id }, dto);
    }

    // ---------------------------------------------------------------- Yardımcılar

    /// <summary>Rolüne göre kullanıcının görebileceği bildiriler: yönetici hepsini, hakem atandıklarını, yazar kendi gönderdiklerini.</summary>
    private IQueryable<Paper> VisiblePapers()
    {
        var uid = CurrentUserId;
        var q = db.Papers.AsNoTracking().AsQueryable();
        return CurrentRole switch
        {
            Roles.Admin => q,
            Roles.Reviewer => q.Where(p => p.Reviewers.Any(r => r.ReviewerId == uid)),
            _ => q.Where(p => p.SubmittedById == uid),
        };
    }

    /// <summary>Bildirimi alacak kullanıcılar: gönderen yazar ve atanmış hakemler (yöneticileri servis ekler).</summary>
    private static IEnumerable<int> Recipients(Paper p) =>
        p.Reviewers.Select(r => r.ReviewerId).Append(p.SubmittedById);

    private Task NotifyIfStatusChanged(string oldStatus, Paper paper) =>
        paper.Status == oldStatus
            ? Task.CompletedTask
            : notifier.SendAsync("paper:status_changed", paper, Recipients(paper));

    private bool CanView(Paper paper) => CurrentRole switch
    {
        Roles.Admin => true,
        Roles.Reviewer => paper.Reviewers.Any(r => r.ReviewerId == CurrentUserId),
        _ => paper.SubmittedById == CurrentUserId,
    };

    private Task<Paper?> LoadFull(int id, bool track)
    {
        IQueryable<Paper> q = db.Papers
            .Include(p => p.Authors)
            .Include(p => p.Reviewers).ThenInclude(r => r.Reviewer)
            .Include(p => p.Reviews).ThenInclude(r => r.Reviewer)
            .AsSplitQuery();
        if (!track) q = q.AsNoTracking();
        return q.FirstOrDefaultAsync(p => p.Id == id);
    }

    private PaperDto ToDto(Paper p)
    {
        // Yazar, karar verilene kadar hakem değerlendirmelerini göremez
        var gizli = CurrentRole == Roles.Author &&
                    (p.Status == Statuses.Submitted || p.Status == Statuses.UnderReview);

        // Hakem yalnızca kendi değerlendirmesini görür; yönetici ve (karar sonrası) yazar hepsini görür
        var reviews = gizli
            ? new List<ReviewDto>()
            : p.Reviews
                .Where(r => CurrentRole != Roles.Reviewer || r.ReviewerId == CurrentUserId)
                .OrderBy(r => r.CreatedAt)
                .Select(r => new ReviewDto(r.Id, r.ReviewerId, r.Reviewer?.FullName ?? "", r.Score,
                    r.Recommendation, r.Comment, r.CreatedAt))
                .ToList();

        return new PaperDto(
            p.Id, p.Title, p.Abstract, SplitKeywords(p.Keywords), p.Track, p.Status, p.SubmittedAt, p.FileName,
            p.SubmittedById,
            p.Authors.OrderBy(a => a.SortOrder).Select(a => new AuthorDto(a.FullName, a.Email, a.Institution)).ToList(),
            p.Reviewers.OrderBy(r => r.AssignedAt).Select(r => new ReviewerDto(r.ReviewerId, r.Reviewer?.FullName ?? "")).ToList(),
            reviews, gizli);
    }

    private static List<string> SplitKeywords(string raw) =>
        raw.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries).ToList();

    private static List<string> CleanKeywords(List<string>? keywords) =>
        (keywords ?? new()).Select(k => k.Trim().Replace(",", " ")).Where(k => k.Length > 0).ToList();

    private static List<PaperAuthor> ToAuthors(List<AuthorDto> authors) =>
        authors.Select((a, i) => new PaperAuthor
        {
            FullName = a.Ad!.Trim(),
            Email = a.Eposta!.Trim(),
            Institution = a.Kurum!.Trim(),
            SortOrder = i,
        }).ToList();

    /// <summary>Sunucu tarafı girdi doğrulaması (ön yüzdeki kurallarla aynı, ama ona güvenilmez).</summary>
    private static Dictionary<string, string> Validate(PaperInputDto input)
    {
        var errors = new Dictionary<string, string>();

        var baslik = input.Baslik?.Trim() ?? "";
        if (baslik.Length < 10 || baslik.Length > 200) errors["baslik"] = "Başlık 10-200 karakter olmalı.";
        else if (!InputRules.IsSafeText(baslik)) errors["baslik"] = InputRules.UnsafeTextMessage;

        var ozet = input.Ozet?.Trim() ?? "";
        if (ozet.Length < 100 || ozet.Length > 1500) errors["ozet"] = "Özet 100-1500 karakter olmalı.";
        else if (!InputRules.IsSafeText(ozet)) errors["ozet"] = InputRules.UnsafeTextMessage;

        var kelimeler = CleanKeywords(input.AnahtarKelimeler);
        if (kelimeler.Count < 3 || kelimeler.Count > 6 || kelimeler.Any(k => k.Length > 50))
            errors["anahtarKelimeler"] = "3-6 arasında anahtar kelime girin (her biri en fazla 50 karakter).";
        else if (kelimeler.Any(k => !InputRules.IsSafeText(k))) errors["anahtarKelimeler"] = InputRules.UnsafeTextMessage;

        if (string.IsNullOrWhiteSpace(input.Konu) || !Tracks.All.Contains(input.Konu))
            errors["konu"] = "Geçerli bir konu alanı seçin.";

        var yazarlar = input.Yazarlar ?? new();
        if (yazarlar.Count < 1 || yazarlar.Count > 5)
        {
            errors["yazarlar"] = "1-5 arasında yazar girin.";
        }
        else
        {
            for (var i = 0; i < yazarlar.Count; i++)
            {
                var y = yazarlar[i];
                var ad = y.Ad?.Trim() ?? "";
                var eposta = y.Eposta?.Trim() ?? "";
                var kurum = y.Kurum?.Trim() ?? "";
                if (ad.Length < 2 || ad.Length > 100) errors[$"yazarlar[{i}].ad"] = "Ad soyad 2-100 karakter olmalı.";
                else if (!InputRules.IsSafeText(ad)) errors[$"yazarlar[{i}].ad"] = InputRules.UnsafeTextMessage;
                if (eposta.Length > 200 || !EmailRegex.IsMatch(eposta)) errors[$"yazarlar[{i}].eposta"] = "Geçerli e-posta girin.";
                if (kurum.Length < 2 || kurum.Length > 150) errors[$"yazarlar[{i}].kurum"] = "Kurum 2-150 karakter olmalı.";
                else if (!InputRules.IsSafeText(kurum)) errors[$"yazarlar[{i}].kurum"] = InputRules.UnsafeTextMessage;
            }
        }

        var dosya = input.DosyaAdi?.Trim() ?? "";
        if (dosya.Length == 0 || dosya.Length > 255 || !dosya.EndsWith(".pdf", StringComparison.OrdinalIgnoreCase))
            errors["dosyaAdi"] = "Dosya adı .pdf ile bitmeli.";
        else if (!InputRules.IsPlainFileName(dosya) || !InputRules.IsSafeText(dosya))
            errors["dosyaAdi"] = "Dosya adı yol ayırıcı (/ \\ ..), HTML etiketi veya kontrol karakteri içeremez.";

        return errors;
    }
}
