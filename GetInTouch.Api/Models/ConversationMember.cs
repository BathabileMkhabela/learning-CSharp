// ConversationMember.cs - Fixed
namespace GetInTouch.Api.Models
{
    public class ConversationMember
    {
        public long ConversationId { get; set; }
        public Conversation Conversation { get; set; } = null!;

        public long UserId { get; set; }
        public AppUser User { get; set; } = null!;
    }
}