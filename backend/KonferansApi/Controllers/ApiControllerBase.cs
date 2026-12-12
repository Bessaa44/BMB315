using System.Text.RegularExpressions;
using KonferansApi.Dtos;
using Microsoft.AspNetCore.Mvc;

namespace KonferansApi.Controllers;

public abstract partial class ApiControllerBase : ControllerBase
{
    protected int CurrentUserId => int.Parse(User.FindFirst("sub")!.Value);
    protected string CurrentRole => User.FindFirst("role")!.Value;

    protected static readonly Regex EmailRegex = EmailPattern();

    [GeneratedRegex(@"^[^\s@]+@[^\s@]+\.[^\s@]+$")]
    private static partial Regex EmailPattern();

    protected BadRequestObjectResult Invalid(Dictionary<string, string> errors) =>
        BadRequest(new ErrorDto("Gönderilen veri geçersiz.", errors));

    protected ObjectResult Error(int status, string message) =>
        StatusCode(status, new ErrorDto(message));
}
