// UsersController.cs - UPDATED with better error handling
using GetInTouch.Api.Models;
using GetInTouch.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using GetInTouch.Api.Hubs; // Add this

namespace GetInTouch.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class UsersController : ControllerBase
    {
        private readonly IUserService _userService;

        public UsersController(IUserService userService)
        {
            _userService = userService;
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterRequest request)
        {
            try
            {
                var user = new AppUser
                {
                    FullName = request.FullName,
                    Email = request.Email,
                    Role = "User"
                };

                var created = await _userService.Register(user, request.Password);
                return Ok(new { message = "User registered successfully", user = created });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest request)
        {
            try
            {
                var user = await _userService.Login(request.Email, request.Password);
                if (user == null)
                    return Unauthorized(new { message = "Invalid email or password" });

                var token = _userService.GenerateJwtToken(user);
                await _userService.SetActiveStatus(user.Id, true);

                return Ok(new
                {
                    token,
                    user = new
                    {
                        id = user.Id,
                        fullName = user.FullName,
                        email = user.Email,
                        role = user.Role, // Ensure role is included
                        isActive = user.IsActive
                    }
                });
            }
            catch (Exception)
            {
                return StatusCode(500, new { message = "An error occurred during login" });
            }
        }


        [HttpPost("logout")]
        [Authorize]
        public async Task<IActionResult> Logout()
        {
            try
            {
                var userId = long.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
                await _userService.SetActiveStatus(userId, false);
                return Ok(new { message = "Logged out successfully" });
            }
            catch (Exception)
            {
                return StatusCode(500, new { message = "An error occurred during logout" });
            }
        }

        [HttpGet("active-users")]
        [Authorize]
        public async Task<IActionResult> ActiveUsers()
        {
            try
            {
                var users = await _userService.GetActiveUsers();
                return Ok(users);
            }
            catch (Exception)
            {
                return StatusCode(500, new { message = "An error occurred while fetching active users" });
            }
        }

        [HttpGet("statistics")]
        [Authorize]
        public async Task<IActionResult> GetUserStatistics()
        {
            try
            {
                var stats = await _userService.GetUserStatistics();
                return Ok(stats);
            }
            catch (Exception)
            {
                return StatusCode(500, new { message = "An error occurred while fetching statistics" });
            }
        }

        [HttpGet("all")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetAllUsers()
        {
            try
            {
                var users = await _userService.GetAllUsers();
                var onlineUserIds = PresenceHub.GetOnlineUserIds();

                // Map users and set real-time active status
                var usersWithStatus = users.Select(u => new
                {
                    u.Id,
                    u.FullName,
                    u.Email,
                    u.Role,
                    IsActive = onlineUserIds.Contains(u.Id), // Real-time status
                    u.ProfileImage,
                    u.LastSeen,
                    u.CreatedAt
                });

                return Ok(usersWithStatus);
            }
            catch (Exception)
            {
                return StatusCode(500, new { message = "An error occurred while fetching users" });
            }
        }

        // ... rest of the methods with similar error handling
    }

    public class RegisterRequest
    {
        public string FullName { get; set; } = "";
        public string Email { get; set; } = "";
        public string Password { get; set; } = "";
    }

    public class LoginRequest
    {
        public string Email { get; set; } = "";
        public string Password { get; set; } = "";
    }
}