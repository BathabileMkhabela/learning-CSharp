namespace GetInTouch.Api.DTOs
{
    public record CreateConversationDto(bool IsGroup, string? Title, long[] MemberIds);
}
