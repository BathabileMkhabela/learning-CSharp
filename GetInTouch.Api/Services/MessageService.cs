// MessageService.cs - UPDATED
using GetInTouch.Api.Data;
using GetInTouch.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace GetInTouch.Api.Services
{
    public class MessageService : IMessageService
    {
        private readonly AppDbContext _db;

        public MessageService(AppDbContext db)
        {
            _db = db;
        }

        public async Task<Message> SendMessage(Message message)
        {
            _db.Messages.Add(message);
            await _db.SaveChangesAsync();
            return message;
        }

        // In MessageService.cs - update GetMessages method
public async Task<IEnumerable<Message>> GetMessages(long userId, long receiverId)
{
    return await _db.Messages
        .Where(m =>
            (m.SenderId == userId && m.ReceiverId == receiverId) ||
            (m.SenderId == receiverId && m.ReceiverId == userId)
        )
        .OrderBy(m => m.CreatedAt)
        .ToListAsync();
}



        public async Task<IEnumerable<Message>> GetConversationMessages(long conversationId)
        {
            return await _db.Messages
                .Where(m => m.ConversationId == conversationId && !m.IsDeleted)
                .Include(m => m.Sender)
                .OrderBy(m => m.CreatedAt)
                .ToListAsync();
        }

        public async Task<bool> DeleteMessage(long messageId)
        {
            var msg = await _db.Messages.FindAsync(messageId);
            if (msg == null) return false;

            _db.Messages.Remove(msg);
            await _db.SaveChangesAsync();
            return true;
        }

        public async Task<bool> SoftDeleteMessage(long messageId)
        {
            var msg = await _db.Messages.FindAsync(messageId);
            if (msg == null) return false;

            msg.IsDeleted = true;
            await _db.SaveChangesAsync();
            return true;
        }
    }
}