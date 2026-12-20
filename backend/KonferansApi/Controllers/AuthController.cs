using KonferansApi.Data;
using KonferansApi.Dtos;
using KonferansApi.Models;
using KonferansApi.Security;
using KonferansApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace KonferansApi.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(AppDbContext db, TokenService tokens) : ApiControllerBase
{
    private const int BcryptWorkFactor = 12;

    // Kullanıcı bulunamadığında da bir bcrypt doğrulaması yapılır; böylece yanıt süresinden hesabın
    // var olup olmadığı anlaşılamaz (kullanıcı numaralandırma / zamanlama saldırısı).
    private static readonly string DummyHash = BCrypt.Net.BCrypt.HashPassword("zamanlama-korumasi", BcryptWorkFactor);

    /// <summary>Yeni hesap açar (yalnızca yazar veya hakem; yönetici hesabı dışarıdan açılamaz).</summary>
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    [HttpPost("register")]
    public async Task<ActionResult<AuthResultDto>> Register(RegisterDto input)
    {
        var errors = new Dictionary<string, string>();
        var ad = input.Ad?.Trim() ?? "";
        var eposta = input.Eposta?.Trim().ToLowerInvariant() ?? "";
        var sifre = input.Sifre ?? "";
        var rol = string.IsNullOrWhiteSpace(input.Rol) ? Roles.Author : input.Rol.Trim();

        if (ad.Length < 2 || ad.Length > 100) errors["ad"] = "Ad soyad 2-100 karakter olmalı.";
        if (eposta.Length > 200 || !EmailRegex.IsMatch(eposta)) errors["eposta"] = "Geçerli bir e-posta adresi girin.";
        if (!InputRules.IsSafeText(ad)) errors["ad"] = InputRules.UnsafeTextMessage;
        if (sifre.Length < 8 || !InputRules.FitsBcrypt(sifre) || !sifre.Any(char.IsLetter) || !sifre.Any(char.IsDigit))
            errors["sifre"] = "Şifre en az 8 karakter olmalı, en fazla 72 bayt (yaklaşık 70 karakter) uzunlukta olmalı ve en az bir harf ile bir rakam içermeli.";
        if (rol != Roles.Author && rol != Roles.Reviewer) errors["rol"] = "Rol 'yazar' veya 'hakem' olmalı.";
        if (errors.Count > 0) return Invalid(errors);

        if (await db.Users.AnyAsync(u => u.Email == eposta))
            return Error(StatusCodes.Status409Conflict, "Bu e-posta adresiyle kayıtlı bir hesap var.");

        var user = new User
        {
            FullName = ad,
            Email = eposta,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(sifre, BcryptWorkFactor),
            Role = rol,
        };
        db.Users.Add(user);
        try
        {
            await db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            // Aynı e-posta ile eş zamanlı iki kayıt: veritabanındaki UNIQUE kısıtı ikincisini reddeder
            return Error(StatusCodes.Status409Conflict, "Bu e-posta adresiyle kayıtlı bir hesap var.");
        }

        var result = new AuthResultDto(tokens.Create(user), ToDto(user));
        return Created("/api/auth/me", result);
    }

    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    [HttpPost("login")]
    public async Task<ActionResult<AuthResultDto>> Login(LoginDto input)
    {
        var eposta = input.Eposta?.Trim().ToLowerInvariant() ?? "";
        if (eposta.Length == 0 || string.IsNullOrEmpty(input.Sifre))
            return Invalid(new() { ["eposta"] = "E-posta ve şifre zorunludur." });

        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == eposta);
        var sifreDogru = BCrypt.Net.BCrypt.Verify(
            input.Sifre.Length > 200 ? "" : input.Sifre, user?.PasswordHash ?? DummyHash);
        if (user is null || !sifreDogru || input.Sifre.Length > 200)
            return Error(StatusCodes.Status401Unauthorized, "E-posta veya şifre hatalı.");

        return Ok(new AuthResultDto(tokens.Create(user), ToDto(user)));
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<UserDto>> Me()
    {
        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == CurrentUserId);
        return user is null ? Error(StatusCodes.Status401Unauthorized, "Oturum geçersiz.") : Ok(ToDto(user));
    }

    private static UserDto ToDto(User u) => new(u.Id, u.FullName, u.Email, u.Role);
}
