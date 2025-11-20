namespace GetInTouch.Api.DTOs
{
    public record UserDto(long Id, string Username, string Email, bool IsActive, DateTime? LastActiveAt);
}
