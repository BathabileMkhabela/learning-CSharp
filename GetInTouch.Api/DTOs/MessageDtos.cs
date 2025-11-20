namespace GetInTouch.Api.DTOs
{
    public record SendMessageDto(long ConversationId, string? Text);
}
