// IConversationService.cs - Updated
using GetInTouch.Api.Models;

namespace GetInTouch.Api.Services
{
    public interface IConversationService
    {
      Task<List<Conversation>> GetUserConversations(long userId); // Changed to long
    Task<Conversation> GetOrCreateConversation(long user1Id, long user2Id); // Changed to long
    }
}