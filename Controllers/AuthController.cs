using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace designinsightshub.Controllers;

[ApiController]
[Route("api/[controller]")]
[AllowAnonymous]
public class AuthController : ControllerBase
{
    private readonly IConfiguration _config;
    private readonly IHttpClientFactory _httpClientFactory;

    public AuthController(IConfiguration config, IHttpClientFactory httpClientFactory)
    {
        _config = config;
        _httpClientFactory = httpClientFactory;
    }

    [HttpGet("login")]
    public IActionResult Login([FromQuery] string? returnTo = "/")
    {
        var apsClientId = _config["APS_CLIENT_ID"];
        if (string.IsNullOrWhiteSpace(apsClientId))
        {
            return Problem("APS_CLIENT_ID is missing.");
        }

        var scopes = "data:read viewables:read data:write data:create data:search account:read";
        var state = Convert.ToBase64String(
            Encoding.UTF8.GetBytes(JsonSerializer.Serialize(new { returnTo }))
        );

        var callbackUrl = _config["APS_REDIRECT_URL"] ?? _config["APS_CALLBACK_URL"] ?? "http://localhost:8080/api/auth/callback";

        var authUrl =
            "https://developer.api.autodesk.com/authentication/v2/authorize" +
            $"?response_type=code" +
            $"&client_id={Uri.EscapeDataString(apsClientId)}" +
            $"&redirect_uri={Uri.EscapeDataString(callbackUrl)}" +
            $"&scope={Uri.EscapeDataString(scopes)}" +
            $"&state={Uri.EscapeDataString(state)}";

        return Redirect(authUrl);
    }

    [HttpGet("callback")]
    public async Task<IActionResult> Callback([FromQuery] string? code, [FromQuery] string? state)
    {
        if (string.IsNullOrWhiteSpace(code))
        {
            return BadRequest("Authorization code missing from Autodesk callback.");
        }

        var apsClientId = _config["APS_CLIENT_ID"];
        var apsClientSecret = _config["APS_CLIENT_SECRET"];
        if (string.IsNullOrWhiteSpace(apsClientId) || string.IsNullOrWhiteSpace(apsClientSecret))
        {
            return Problem("APS_CLIENT_ID or APS_CLIENT_SECRET is missing.");
        }

        var callbackUrl = _config["APS_REDIRECT_URL"] ?? _config["APS_CALLBACK_URL"] ?? "http://localhost:8080/api/auth/callback";
        var client = _httpClientFactory.CreateClient();

        var form = new Dictionary<string, string>
        {
            ["grant_type"] = "authorization_code",
            ["code"] = code,
            ["client_id"] = apsClientId,
            ["client_secret"] = apsClientSecret,
            ["redirect_uri"] = callbackUrl
        };

        var response = await client.PostAsync(
            "https://developer.api.autodesk.com/authentication/v2/token",
            new FormUrlEncodedContent(form));

        var responseBody = await response.Content.ReadAsStringAsync();

        if (!response.IsSuccessStatusCode)
        {
            return Problem($"Authentication failed: {responseBody}", statusCode: 500);
        }

        using var json = JsonDocument.Parse(responseBody);
        var accessToken = json.RootElement.GetProperty("access_token").GetString();
        var expiresIn = json.RootElement.GetProperty("expires_in").GetInt32();

        var returnPath = "/";
        if (!string.IsNullOrWhiteSpace(state))
        {
            try
            {
                var decodedState = Encoding.UTF8.GetString(Convert.FromBase64String(state));
                using var stateJson = JsonDocument.Parse(decodedState);

                if (stateJson.RootElement.TryGetProperty("returnTo", out var returnToProp))
                {
                    returnPath = returnToProp.GetString() ?? "/";
                }
            }
            catch
            {
                // Ignore malformed state and fall back to "/"
            }
        }

        var frontendUrl = _config["APS_FRONTEND_URL"] ?? "http://localhost:3000";

        var baseUrl = returnPath.StartsWith("http", StringComparison.OrdinalIgnoreCase)
            ? returnPath.TrimEnd('/')
            : $"{frontendUrl.TrimEnd('/')}{returnPath}";

        var redirectUrl = $"{baseUrl}#access_token={accessToken}&expires_in={expiresIn}";
        return Redirect(redirectUrl);
    }
}
