using KonferansApi.Data;
using KonferansApi.Dtos;
using KonferansApi.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KonferansApi.Controllers;

[ApiController]
[Route("api/users")]
[Authorize(Roles = Roles.Admin)]
public class UsersController(AppDbContext db) : ApiControllerBase
{
    /// <summary>Kullanıcıları listeler (hakem atama ekranı için ?rol=hakem).</summary>
    [HttpGet]
    public async Task<ActionResult<List<UserDto>>> List([FromQuery] string? rol)
    {
        var q = db.Users.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(rol)) q = q.Where(u => u.Role == rol);

        var users = await q.OrderBy(u => u.FullName).ToListAsync();
        return Ok(users.Select(u => new UserDto(u.Id, u.FullName, u.Email, u.Role)).ToList());
    }
}
