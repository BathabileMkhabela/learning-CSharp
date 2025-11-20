using System.Text.Json.Serialization;

namespace GetInTouch.Api.Models
{
    public class Conversation
    {
        public long Id { get; set; }
        public bool IsGroup { get; set; }
        public string? GroupName { get; set; }
        public string? GroupImage { get; set; }
        public long? CreatedBy { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
        
        public long User1Id { get; set; }
        public long User2Id { get; set; }
        
        [JsonIgnore]
        public AppUser User1 { get; set; } = null!;
        
        [JsonIgnore]
        public AppUser User2 { get; set; } = null!;
        
        [JsonIgnore]
        public ICollection<ConversationMember> Members { get; set; } = new List<ConversationMember>();
        
        [JsonIgnore]
        public ICollection<Message> Messages { get; set; } = new List<Message>();
    }
}
