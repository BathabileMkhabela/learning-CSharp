// IMessageService.cs - UPDATED
using GetInTouch.Api.Models;

namespace GetInTouch.Api.Services
{
    public interface IMessageService
    {
        Task<Message> SendMessage(Message message);
        Task<IEnumerable<Message>> GetMessages(long userId, long receiverId);
        Task<IEnumerable<Message>> GetConversationMessages(long conversationId);
        Task<bool> DeleteMessage(long messageId);
        Task<bool> SoftDeleteMessage(long messageId);
    }
}