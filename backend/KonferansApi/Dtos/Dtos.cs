namespace KonferansApi.Dtos;

// JSON alan adları ön yüzle uyumlu olması için Türkçedir (camelCase olarak serileşir).

public record ErrorDto(string Mesaj, Dictionary<string, string>? Hatalar = null);

public record RegisterDto(string? Ad, string? Eposta, string? Sifre, string? Rol);
public record LoginDto(string? Eposta, string? Sifre);
public record UserDto(int Id, string Ad, string Eposta, string Rol);
public record AuthResultDto(string Token, UserDto Kullanici);

public record AuthorDto(string? Ad, string? Eposta, string? Kurum);

public record PaperInputDto(
    string? Baslik, string? Ozet, List<string>? AnahtarKelimeler, string? Konu,
    List<AuthorDto>? Yazarlar, string? DosyaAdi);

public record StatusInputDto(string? Durum);
public record AssignReviewerDto(int? HakemId);
public record ReviewInputDto(int? Puan, string? Oneri, string? Yorum);

public record ReviewerDto(int Id, string Ad);
public record ReviewDto(int Id, int HakemId, string Hakem, int Puan, string Oneri, string Yorum, DateTime Tarih);

public record PaperListItemDto(
    int Id, string Baslik, List<string> AnahtarKelimeler, string Konu, string Durum,
    DateTime GonderimTarihi, List<string> YazarAdlari);

public record PagedResultDto(
    List<PaperListItemDto> Items, int Toplam, int Sayfa, int Boyut, int ToplamSayfa,
    Dictionary<string, int> DurumSayilari);

public record PaperDto(
    int Id, string Baslik, string Ozet, List<string> AnahtarKelimeler, string Konu, string Durum,
    DateTime GonderimTarihi, string DosyaAdi, int GonderenId,
    List<AuthorDto> Yazarlar, List<ReviewerDto> Hakemler,
    List<ReviewDto> Degerlendirmeler, bool DegerlendirmelerGizli);
