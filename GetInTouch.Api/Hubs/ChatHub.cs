// ChatHub.cs - MINIMAL VERSION
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using System.Security.Claims;

namespace GetInTouch.Api.Hubs
{
    [Authorize]
    public class ChatHub : Hub
    {
        public override async Task OnConnectedAsync()
        {
            var userId = long.Parse(Context.User!.FindFirst(ClaimTypes.NameIdentifier)!.Value);
            Console.WriteLine($"User {userId} connected");
            await base.OnConnectedAsync();
        }

        public override async Task OnDisconnectedAsync(Exception? exception)
        {
            var userId = long.Parse(Context.User!.FindFirst(ClaimTypes.NameIdentifier)!.Value);
            Console.WriteLine($"User {userId} disconnected");
            await base.OnDisconnectedAsync(exception);
        }

        public async Task JoinConversation(long conversationId)
{
    try
    {
        var userId = long.Parse(Context.User!.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        await Groups.AddToGroupAsync(Context.ConnectionId, conversationId.ToString());
        Console.WriteLine($"User {userId} joined conversation {conversationId}");
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Error joining conversation: {ex.Message}");
        throw new HubException($"Failed to join conversation: {ex.Message}");
    }
}

public async Task LeaveConversation(long conversationId)
{
    try
    {
        var userId = long.Parse(Context.User!.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, conversationId.ToString());
        Console.WriteLine($"User {userId} left conversation {conversationId}");
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Error leaving conversation: {ex.Message}");
        throw new HubException($"Failed to leave conversation: {ex.Message}");
    }
}


        // Minimal SendMessage - just echo back for testing
        public async Task SendMessage(long receiverId, string message)
        {
            try
            {
                var senderId = long.Parse(Context.User!.FindFirst(ClaimTypes.NameIdentifier)!.Value);
                Console.WriteLine($"Message from {senderId} to {receiverId}: {message}");

                // Just echo the message back for testing
                var response = new
                {
                    id = DateTime.Now.Ticks,
                    senderId = senderId,
                    receiverId = receiverId,
                    content = message,
                    timestamp = DateTime.UtcNow
                };

                await Clients.Caller.SendAsync("ReceiveMessage", response);
                Console.WriteLine("Message echoed back successfully");
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error in SendMessage: {ex}");
                throw new HubException($"SendMessage failed: {ex.Message}");
            }
        }
    }
}