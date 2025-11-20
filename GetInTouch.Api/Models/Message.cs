using System.Text.Json.Serialization;

namespace GetInTouch.Api.Models
{
    public class Message
    {
        public long Id { get; set; }
        public long? ConversationId { get; set; }
        
        [JsonIgnore]
        public Conversation? Conversation { get; set; }
        
        public long SenderId { get; set; }
        public long ReceiverId { get; set; }
        
        [JsonIgnore]
        public AppUser Sender { get; set; } = null!;
        
        [JsonIgnore]
        public AppUser? Receiver { get; set; }
        
        public string Content { get; set; } = string.Empty;
        public string MessageType { get; set; } = "Text";
        public string? FileUrl { get; set; }
        public string? FileName { get; set; }
        public long? FileSize { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public bool IsDeleted { get; set; }
    }
}
