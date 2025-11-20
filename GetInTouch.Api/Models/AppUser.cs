using System.Text.Json.Serialization;

namespace GetInTouch.Api.Models
{
    public class AppUser
    {
        public long Id { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string PasswordHash { get; set; } = string.Empty;
        public string Role { get; set; } = "User";
        public bool IsActive { get; set; } = false;
        public string? ProfileImage { get; set; }
        public DateTime LastSeen { get; set; } = DateTime.UtcNow;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        
        [JsonIgnore]
        public ICollection<ConversationMember> ConversationMembers { get; set; } = new List<ConversationMember>();
        
        [JsonIgnore]
        public ICollection<Message> SentMessages { get; set; } = new List<Message>();
    }
}
