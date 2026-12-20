using System.Text;
using System.Text.RegularExpressions;

namespace KonferansApi.Security;

/// <summary>
/// Sunucu tarafı girdi kuralları. Asıl XSS koruması çıktı kodlamasıdır (React metni otomatik kodlar);
/// buradaki denetimler ikinci savunma hattıdır: HTML etiketi / kontrol karakteri içeren veri veritabanına girmez.
/// </summary>
public static partial class InputRules
{
    public const string UnsafeTextMessage = "Alan HTML etiketi veya kontrol karakteri içeremez.";

    // "<script", "</b", "<!--", "<?xml" gibi etiket başlangıçlarını yakalar; "a < b" gibi matematiksel ifadelere izin verir
    [GeneratedRegex(@"<\s*/?\s*[a-zA-Z!?]")]
    private static partial Regex HtmlTagPattern();

    [GeneratedRegex(@"(?i)\bjavascript\s*:")]
    private static partial Regex JsUrlPattern();

    /// <summary>Satır sonu ve sekme dışındaki kontrol karakterlerini (NUL, ESC vb.) arar.</summary>
    public static bool HasControlChars(string value) =>
        value.Any(c => char.IsControl(c) && c != '\n' && c != '\r' && c != '\t');

    /// <summary>Metin kontrol karakteri, HTML etiketi veya javascript: bağlantısı içermiyorsa true döner.</summary>
    public static bool IsSafeText(string? value)
    {
        if (string.IsNullOrEmpty(value)) return true;
        return !HasControlChars(value) && !HtmlTagPattern().IsMatch(value) && !JsUrlPattern().IsMatch(value);
    }

    /// <summary>bcrypt en fazla 72 BAYT okur; Türkçe karakterler 2 bayt tuttuğundan uzunluk bayt olarak ölçülür.</summary>
    public static bool FitsBcrypt(string password) => Encoding.UTF8.GetByteCount(password) <= 72;

    /// <summary>Dosya adında yol ayırıcı veya üst dizin ("..") bulunmamalı.</summary>
    public static bool IsPlainFileName(string name) =>
        !name.Contains('/') && !name.Contains('\\') && !name.Contains("..") && !HasControlChars(name);
}
