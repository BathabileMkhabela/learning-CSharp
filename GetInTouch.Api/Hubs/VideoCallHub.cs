using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using System.Collections.Concurrent;
using System.Security.Claims;

namespace GetInTouch.Api.Hubs
{
    [Authorize]
    public class VideoCallHub : Hub
    {
        // Track active calls (callId -> list of participant connection IDs)
        private static readonly ConcurrentDictionary<string, List<string>> _activeCalls = new();
        private static readonly ConcurrentDictionary<string, string> _userConnections = new();

        public override async Task OnConnectedAsync()
        {
            var userId = Context.User!.FindFirst(ClaimTypes.NameIdentifier)!.Value;
            _userConnections[userId] = Context.ConnectionId;
            await base.OnConnectedAsync();
        }

        public override async Task OnDisconnectedAsync(Exception? exception)
        {
            var userId = Context.User!.FindFirst(ClaimTypes.NameIdentifier)!.Value;
            _userConnections.TryRemove(userId, out _);

            // End any active calls this user was in
            var activeCalls = _activeCalls.Where(c => c.Value.Contains(Context.ConnectionId)).ToList();
            foreach (var call in activeCalls)
            {
                await EndCall(call.Key);
            }

            await base.OnDisconnectedAsync(exception);
        }

        // Initiate a call to another user
        public async Task InitiateCall(string targetUserId, string callType)
        {
            var callerId = Context.User!.FindFirst(ClaimTypes.NameIdentifier)!.Value;
            var callerName = Context.User!.FindFirst(ClaimTypes.Name)!.Value;

            if (_userConnections.TryGetValue(targetUserId, out var targetConnectionId))
            {
                var callId = Guid.NewGuid().ToString();
                
                // Store call participants
                _activeCalls[callId] = new List<string> { Context.ConnectionId };

                // Notify the target user of incoming call
                await Clients.Client(targetConnectionId).SendAsync("IncomingCall", new
                {
                    callId,
                    callerId,
                    callerName,
                    callType, // "video" or "audio"
                    timestamp = DateTime.UtcNow
                });

                // Notify caller that call is ringing
                await Clients.Caller.SendAsync("CallRinging", new { callId, targetUserId });
            }
            else
            {
                // User is not online
                await Clients.Caller.SendAsync("CallFailed", new { 
                    reason = "User is not online",
                    targetUserId 
                });
            }
        }

        // Accept an incoming call
        public async Task AcceptCall(string callId, string callerId)
        {
            var userId = Context.User!.FindFirst(ClaimTypes.NameIdentifier)!.Value;
            var userName = Context.User!.FindFirst(ClaimTypes.Name)!.Value;

            if (_activeCalls.TryGetValue(callId, out var participants))
            {
                participants.Add(Context.ConnectionId);

                if (_userConnections.TryGetValue(callerId, out var callerConnectionId))
                {
                    // Notify caller that call was accepted
                    await Clients.Client(callerConnectionId).SendAsync("CallAccepted", new
                    {
                        callId,
                        userId,
                        userName
                    });

                    // Notify accepter to start call
                    await Clients.Caller.SendAsync("StartCall", new { callId });
                }
            }
        }

        // Reject an incoming call
        public async Task RejectCall(string callId, string callerId)
        {
            if (_userConnections.TryGetValue(callerId, out var callerConnectionId))
            {
                await Clients.Client(callerConnectionId).SendAsync("CallRejected", new { callId });
            }

            _activeCalls.TryRemove(callId, out _);
        }

        // Send WebRTC offer
        public async Task SendOffer(string callId, string targetUserId, object offer)
        {
            if (_userConnections.TryGetValue(targetUserId, out var targetConnectionId))
            {
                await Clients.Client(targetConnectionId).SendAsync("ReceiveOffer", new
                {
                    callId,
                    offer
                });
            }
        }

        // Send WebRTC answer
        public async Task SendAnswer(string callId, string targetUserId, object answer)
        {
            if (_userConnections.TryGetValue(targetUserId, out var targetConnectionId))
            {
                await Clients.Client(targetConnectionId).SendAsync("ReceiveAnswer", new
                {
                    callId,
                    answer
                });
            }
        }

        // Send ICE candidate
        public async Task SendIceCandidate(string callId, string targetUserId, object candidate)
        {
            if (_userConnections.TryGetValue(targetUserId, out var targetConnectionId))
            {
                await Clients.Client(targetConnectionId).SendAsync("ReceiveIceCandidate", new
                {
                    callId,
                    candidate
                });
            }
        }

        // End a call
        public async Task EndCall(string callId)
        {
            if (_activeCalls.TryGetValue(callId, out var participants))
            {
                // Notify all participants that call has ended
                foreach (var connectionId in participants)
                {
                    await Clients.Client(connectionId).SendAsync("CallEnded", new { callId });
                }

                _activeCalls.TryRemove(callId, out _);
            }
        }

        // Toggle mute audio
        public async Task ToggleMute(string callId, string targetUserId, bool isMuted)
        {
            if (_userConnections.TryGetValue(targetUserId, out var targetConnectionId))
            {
                await Clients.Client(targetConnectionId).SendAsync("UserMuteToggled", new
                {
                    callId,
                    isMuted
                });
            }
        }

        // Toggle video
        public async Task ToggleVideo(string callId, string targetUserId, bool isVideoOff)
        {
            if (_userConnections.TryGetValue(targetUserId, out var targetConnectionId))
            {
                await Clients.Client(targetConnectionId).SendAsync("UserVideoToggled", new
                {
                    callId,
                    isVideoOff
                });
            }
        }
    }
}