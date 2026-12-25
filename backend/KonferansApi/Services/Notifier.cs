using KonferansApi.Models;

namespace KonferansApi.Services;

/// <summary>
/// Olayları Socket.io bildirim servisine (realtime/) iletir. Servis kapalıysa asıl işlem etkilenmez.
/// </summary>
public class Notifier(HttpClient http, IConfiguration config, ILogger<Notifier> logger)
{
    public async Task SendAsync(string type, Paper paper, IEnumerable<int> userIds)
    {
        var url = config["Realtime:Url"];
        var secret = config["Realtime:Secret"];
        if (string.IsNullOrWhiteSpace(url) || string.IsNullOrWhiteSpace(secret)) return;

        try
        {
            using var request = new HttpRequestMessage(HttpMethod.Post, $"{url.TrimEnd('/')}/events");
            request.Headers.Add("X-Realtime-Secret", secret);
            request.Content = JsonContent.Create(new
            {
                type,
                paperId = paper.Id,
                title = paper.Title,
                status = paper.Status,
                userIds = userIds.Distinct().ToArray(),
            });
            using var response = await http.SendAsync(request);
            response.EnsureSuccessStatusCode();
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Bildirim gönderilemedi: {Type}", type);
        }
    }
}
