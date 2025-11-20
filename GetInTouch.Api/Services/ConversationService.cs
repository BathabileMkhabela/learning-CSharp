// ConversationService.cs - Fixed
using GetInTouch.Api.Data;
using GetInTouch.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace GetInTouch.Api.Services
{
    public class ConversationService : IConversationService
    {
        private readonly AppDbContext _context;
        public ConversationService(AppDbContext context) => _context = context;

        public async Task<List<Conversation>> GetUserConversations(long userId)
        {
            return await _context.Conversations
                .Where(c => c.User1Id == userId || c.User2Id == userId)
                .Include(c => c.User1)
                .Include(c => c.User2)
                .Include(c => c.Messages.OrderByDescending(m => m.CreatedAt).Take(1))
                .OrderByDescending(c => c.UpdatedAt)
                .ToListAsync();
        }

        public async Task<Conversation> GetOrCreateConversation(long user1Id, long user2Id) 
        {
            var conversation = await _context.Conversations
                .FirstOrDefaultAsync(c => 
                    (c.User1Id == user1Id && c.User2Id == user2Id) ||
                    (c.User1Id == user2Id && c.User2Id == user1Id));

            if (conversation == null)
            {
                conversation = new Conversation
                {
                    User1Id = user1Id,
                    User2Id = user2Id,
                    IsGroup = false,
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                };
                
                _context.Conversations.Add(conversation);
                await _context.SaveChangesAsync();
            }

            return conversation;
        }
    }
}