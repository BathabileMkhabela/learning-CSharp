using GetInTouch.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace GetInTouch.Api.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class MessagesController : ControllerBase
    {
        private readonly IMessageService _messageService;

        public MessagesController(IMessageService messageService)
        {
            _messageService = messageService;
        }

        [HttpGet("{conversationId}")]
        public async Task<IActionResult> GetMessages(long conversationId)
        {
            var messages = await _messageService.GetConversationMessages(conversationId);
            return Ok(messages);
        }

        // Get messages between two users
        [HttpGet]
        public async Task<IActionResult> GetMessagesBetweenUsers([FromQuery] long senderId, [FromQuery] long receiverId)
        {
            var messages = await _messageService.GetMessages(senderId, receiverId);
            return Ok(messages);
        }

        // Send message
        [HttpPost]
        public async Task<IActionResult> SendMessage([FromBody] SendMessageRequest request)
        {
            var userId = long.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

            var message = new GetInTouch.Api.Models.Message
            {
                SenderId = userId,
                ReceiverId = request.ReceiverId,
                Content = request.Content,
                CreatedAt = DateTime.UtcNow
            };

            var sent = await _messageService.SendMessage(message);
            return Ok(sent);
        }

        // Delete message
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteMessage(long id)
        {
            try
            {
                var result = await _messageService.DeleteMessage(id);
                if (!result) return NotFound();
                return Ok(new { message = "Message deleted successfully" });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error deleting message: {ex.Message}");
                return StatusCode(500, new { message = "An error occurred while deleting the message" });
            }
        }

    }
}