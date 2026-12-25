using System.Text;
using System.Threading.RateLimiting;
using KonferansApi.Data;
using KonferansApi.Dtos;
using KonferansApi.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

var builder = WebApplication.CreateBuilder(args);

// Gizli bilgiler koda yazılmaz: appsettings.Development.json (git'e alınmaz) veya ortam değişkenlerinden okunur
var jwtKey = builder.Configuration["Jwt:Key"];
if (string.IsNullOrWhiteSpace(jwtKey) || jwtKey.Length < 32)
    throw new InvalidOperationException(
        "Jwt:Key ayarlanmamış veya 32 karakterden kısa. appsettings.Development.json.example dosyasını " +
        "appsettings.Development.json olarak kopyalayın.");

if (!builder.Environment.IsDevelopment() && jwtKey.Contains("gelistirme", StringComparison.OrdinalIgnoreCase))
    throw new InvalidOperationException("Geliştirme amaçlı JWT anahtarı üretimde kullanılamaz. Jwt__Key ortam değişkenini ayarlayın.");

// İstek gövdesi sınırı: aşırı büyük JSON ile bellek tüketme saldırısını engeller
builder.WebHost.ConfigureKestrel(o => o.Limits.MaxRequestBodySize = 256 * 1024);

var connectionString = builder.Configuration.GetConnectionString("Default");
if (string.IsNullOrWhiteSpace(connectionString))
    throw new InvalidOperationException("ConnectionStrings:Default ayarlanmamış (appsettings.Development.json).");

builder.Services.AddDbContext<AppDbContext>(o => o.UseNpgsql(connectionString).UseSnakeCaseNamingConvention());
builder.Services.AddSingleton<TokenService>();
builder.Services.AddHttpClient<Notifier>(c => c.Timeout = TimeSpan.FromSeconds(2));

builder.Services
    .AddControllers()
    .ConfigureApiBehaviorOptions(o =>
    {
        // Bozuk JSON / tür uyuşmazlığı gibi model bağlama hataları da aynı hata biçiminde 400 döner
        o.InvalidModelStateResponseFactory = ctx => new BadRequestObjectResult(new ErrorDto(
            "Gönderilen veri geçersiz.",
            ctx.ModelState.Where(e => e.Value is { Errors.Count: > 0 })
                .ToDictionary(e => e.Key, _ => "Geçersiz değer.")));
    });

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o =>
    {
        o.MapInboundClaims = false; // "sub", "role" gibi kısa claim adlarını olduğu gibi kullan
        o.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidateAudience = true,
            ValidAudience = builder.Configuration["Jwt:Audience"],
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromMinutes(1),
            NameClaimType = "name",
            RoleClaimType = "role",
        };
    });
builder.Services.AddAuthorization(o =>
{
    // Varsayılan "kapalı": [AllowAnonymous] olmayan her uç oturum ister (yeni eklenen uç yanlışlıkla açık kalmaz)
    o.FallbackPolicy = new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build();
});

// Kaba kuvvet (şifre deneme) saldırılarına karşı: kayıt/giriş uçlarında IP başına dakikada sınırlı istek
var authLimit = builder.Configuration.GetValue("RateLimit:AuthPerMinute", 10);
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.OnRejected = async (ctx, ct) =>
    {
        ctx.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
        if (ctx.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retry))
            ctx.HttpContext.Response.Headers["Retry-After"] = ((int)retry.TotalSeconds).ToString();
        await ctx.HttpContext.Response.WriteAsJsonAsync(
            new ErrorDto("Çok fazla deneme yaptınız. Lütfen biraz bekleyip tekrar deneyin."), ct);
    };
    o.AddPolicy("auth", http => RateLimitPartition.GetFixedWindowLimiter(
        http.Connection.RemoteIpAddress?.ToString() ?? "bilinmiyor",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = authLimit, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
});

var origins = builder.Configuration.GetSection("Cors:Origins").Get<string[]>() ?? Array.Empty<string>();
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod()));

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "Konferans Bildiri Sistemi API", Version = "v1" });
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        Description = "Giriş yanıtındaki token değerini yapıştırın.",
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        [new OpenApiSecurityScheme { Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" } }] =
            Array.Empty<string>(),
    });
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    using var scope = app.Services.CreateScope();
    await DbSeeder.SeedAsync(scope.ServiceProvider.GetRequiredService<AppDbContext>(), AppContext.BaseDirectory);

    app.UseSwagger();
    app.UseSwaggerUI();
}

if (!app.Environment.IsDevelopment())
{
    // Üretimde ayrıntılı hata sayfası yerine genel mesaj döner (yığın izi sızmaz); HTTPS zorunlu kılınır
    app.UseExceptionHandler(errorApp => errorApp.Run(async ctx =>
    {
        ctx.Response.StatusCode = StatusCodes.Status500InternalServerError;
        await ctx.Response.WriteAsJsonAsync(new ErrorDto("Sunucuda beklenmeyen bir hata oluştu."));
    }));
    app.UseHsts();
    app.UseHttpsRedirection();
}

// Güvenlik başlıkları
var isDevelopment = app.Environment.IsDevelopment();
app.Use(async (ctx, next) =>
{
    var h = ctx.Response.Headers;
    h["X-Content-Type-Options"] = "nosniff";
    h["X-Frame-Options"] = "DENY";
    h["Referrer-Policy"] = "no-referrer";
    h["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()";
    if (ctx.Request.Path.StartsWithSegments("/api")) h["Cache-Control"] = "no-store"; // kişisel veri önbelleğe alınmaz
    if (!isDevelopment) h["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"; // Swagger geliştirmede çalışsın
    await next();
});

app.UseCors();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();

public partial class Program { }
