namespace GetInTouch.Api.DTOs
{
    public record RegisterDto(string Username, string Email, string Password);
    public record LoginDto(string UsernameOrEmail, string Password);
}
