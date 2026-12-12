using KonferansApi.Data;
using KonferansApi.Dtos;
using KonferansApi.Models;
using KonferansApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KonferansApi.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(AppDbContext db, TokenService tokens) : ApiControllerBase
{
    /// <summary>Yeni hesap açar (yalnızca yazar veya hakem; yönetici hesabı dışarıdan açılamaz).</summary>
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
        if (sifre.Length < 8 || sifre.Length > 72 || !sifre.Any(char.IsLetter) || !sifre.Any(char.IsDigit))
            errors["sifre"] = "Şifre 8-72 karakter olmalı ve en az bir harf ile bir rakam içermeli.";
        if (rol != Roles.Author && rol != Roles.Reviewer) errors["rol"] = "Rol 'yazar' veya 'hakem' olmalı.";
        if (errors.Count > 0) return Invalid(errors);

        if (await db.Users.AnyAsync(u => u.Email == eposta))
            return Error(StatusCodes.Status409Conflict, "Bu e-posta adresiyle kayıtlı bir hesap var.");

        var user = new User
        {
            FullName = ad,
            Email = eposta,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(sifre),
            Role = rol,
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();

        var result = new AuthResultDto(tokens.Create(user), ToDto(user));
        return Created("/api/auth/me", result);
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResultDto>> Login(LoginDto input)
    {
        var eposta = input.Eposta?.Trim().ToLowerInvariant() ?? "";
        if (eposta.Length == 0 || string.IsNullOrEmpty(input.Sifre))
            return Invalid(new() { ["eposta"] = "E-posta ve şifre zorunludur." });

        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == eposta);
        if (user is null || !BCrypt.Net.BCrypt.Verify(input.Sifre, user.PasswordHash))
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
