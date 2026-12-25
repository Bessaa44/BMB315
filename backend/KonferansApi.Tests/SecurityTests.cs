using System.IdentityModel.Tokens.Jwt;
using KonferansApi.Models;
using KonferansApi.Security;
using KonferansApi.Services;
using Microsoft.Extensions.Configuration;
using Xunit;

namespace KonferansApi.Tests;

public class SecurityTests
{
    [Theory]
    [InlineData("<script>alert(1)</script>")]
    [InlineData("javascript:alert(1)")]
    public void Zararli_metin_reddedilir(string value) => Assert.False(InputRules.IsSafeText(value));

    [Fact]
    public void Matematiksel_ifade_kabul_edilir() => Assert.True(InputRules.IsSafeText("a < 5 olduğunda"));

    [Fact]
    public void Bcrypt_siniri_bayt_olarak_olculur()
    {
        Assert.True(InputRules.FitsBcrypt(new string('a', 72)));
        Assert.False(InputRules.FitsBcrypt(new string('ş', 37)));
    }

    [Fact]
    public void Dosya_adinda_ust_dizin_kabul_edilmez() => Assert.False(InputRules.IsPlainFileName("../gizli.pdf"));

    [Fact]
    public void Token_kullanici_kimligini_ve_rolunu_tasir()
    {
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Jwt:Key"] = "test-icin-en-az-32-karakterlik-anahtar!!",
            ["Jwt:Issuer"] = "konferans-api",
            ["Jwt:Audience"] = "konferans-web",
        }).Build();

        var text = new TokenService(config).Create(new User { Id = 3, Email = "a@ornek.com", Role = Roles.Admin });
        var token = new JwtSecurityTokenHandler().ReadJwtToken(text);

        Assert.Equal("3", token.Subject);
        Assert.Contains(token.Claims, c => c.Type == "role" && c.Value == Roles.Admin);
    }
}
