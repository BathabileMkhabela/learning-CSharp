using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using System.Collections.Concurrent;
using System.Security.Claims;

namespace GetInTouch.Api.Hubs
{
    [Authorize]
    public class PresenceHub : Hub
    {
        // Track connected users (userId -> list of connectionIds)
        private static readonly ConcurrentDictionary<long, HashSet<string>> _onlineUsers = new();
        private static readonly object _lock = new object();

        public override async Task OnConnectedAsync()
        {
            var userId = long.Parse(Context.User!.FindFirst(ClaimTypes.NameIdentifier)!.Value);
            var userName = Context.User!.FindFirst(ClaimTypes.Name)!.Value;

            lock (_lock)
            {
                if (!_onlineUsers.ContainsKey(userId))
                {
                    _onlineUsers[userId] = new HashSet<string>();
                }
                _onlineUsers[userId].Add(Context.ConnectionId);
            }

            // Notify all clients that this user is online
            await Clients.All.SendAsync("UserOnline", new { 
                userId, 
                userName,
                timestamp = DateTime.UtcNow 
            });

            // Send current online users to the newly connected client
            var onlineUserIds = _onlineUsers.Keys.ToList();
            await Clients.Caller.SendAsync("OnlineUsers", onlineUserIds);

            await base.OnConnectedAsync();
        }

        public override async Task OnDisconnectedAsync(Exception? exception)
        {
            var userId = long.Parse(Context.User!.FindFirst(ClaimTypes.NameIdentifier)!.Value);
            var userName = Context.User!.FindFirst(ClaimTypes.Name)!.Value;

            bool userFullyDisconnected = false;

            lock (_lock)
            {
                if (_onlineUsers.ContainsKey(userId))
                {
                    _onlineUsers[userId].Remove(Context.ConnectionId);

                    // If user has no more connections, remove them completely
                    if (_onlineUsers[userId].Count == 0)
                    {
                        _onlineUsers.TryRemove(userId, out _);
                        userFullyDisconnected = true;
                    }
                }
            }

            // Only notify if user is fully disconnected (no other tabs/devices)
            if (userFullyDisconnected)
            {
                await Clients.All.SendAsync("UserOffline", new { 
                    userId, 
                    userName,
                    timestamp = DateTime.UtcNow 
                });
            }

            await base.OnDisconnectedAsync(exception);
        }

        // Method to get currently online users
        public static List<long> GetOnlineUserIds()
        {
            return _onlineUsers.Keys.ToList();
        }

        // Method to check if a specific user is online
        public static bool IsUserOnline(long userId)
        {
            return _onlineUsers.ContainsKey(userId);
        }
    }
}