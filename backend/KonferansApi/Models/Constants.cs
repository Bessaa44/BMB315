namespace KonferansApi.Models;

public static class Roles
{
    public const string Author = "yazar";
    public const string Reviewer = "hakem";
    public const string Admin = "yonetici";
}

public static class Statuses
{
    public const string Submitted = "Gönderildi";
    public const string UnderReview = "İncelemede";
    public const string RevisionRequested = "Revizyon İstendi";
    public const string Accepted = "Kabul Edildi";
    public const string Rejected = "Reddedildi";

    public static readonly string[] All = { Submitted, UnderReview, RevisionRequested, Accepted, Rejected };
}

public static class Tracks
{
    public static readonly string[] All =
    {
        "Yapay Zekâ", "Yazılım Mühendisliği", "Siber Güvenlik",
        "Veri Bilimi", "Ağlar ve Dağıtık Sistemler", "İnsan-Bilgisayar Etkileşimi",
    };
}

public static class Recommendations
{
    public static readonly string[] All = { "Kabul", "Revizyon", "Red" };
}
