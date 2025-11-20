using GetInTouch.Api.Models;
using GetInTouch.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace GetInTouch.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ChatController : ControllerBase
    {
        private readonly IMessageService _messageService;
        private readonly IConversationService _conversationService;

        public ChatController(IMessageService messageService, IConversationService conversationService)
        {
            _messageService = messageService;
            _conversationService = conversationService;
        }

        // Send message
        [HttpPost("send")]
        public async Task<IActionResult> SendMessage([FromBody] SendMessageRequest request)
        {
            var userId = long.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
            
            var message = new Message
            {
                SenderId = userId,
                ReceiverId = request.ReceiverId,
                Content = request.Content,
                CreatedAt = DateTime.UtcNow
            };

            var sent = await _messageService.SendMessage(message);
            return Ok(sent);
        }

        // Get messages between two users
        [HttpGet("messages/{receiverId}")]
        public async Task<IActionResult> GetMessages(long receiverId)
        {
            var userId = long.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
            var messages = await _messageService.GetMessages(userId, receiverId);
            return Ok(messages);
        }

        // Get or create conversation
        [HttpGet("conversation/{otherUserId}")]
        public async Task<IActionResult> GetOrCreateConversation(long otherUserId)
        {
            var userId = long.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
            var conversation = await _conversationService.GetOrCreateConversation(userId, otherUserId);
            return Ok(conversation);
        }

        // Get user conversations
        [HttpGet("conversations")]
        public async Task<IActionResult> GetConversations()
        {
            var userId = long.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
            var convos = await _conversationService.GetUserConversations(userId);
            return Ok(convos);
        }

        // Delete message
        [HttpDelete("message/{messageId}")]
        public async Task<IActionResult> DeleteMessage(long messageId)
        {
            await _messageService.DeleteMessage(messageId);
            return Ok(new { message = "Message deleted" });
        }
    }

    public class SendMessageRequest
    {
        public long ReceiverId { get; set; }
        public string Content { get; set; } = "";
    }
}