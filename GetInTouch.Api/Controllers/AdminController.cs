using GetInTouch.Api.Models;
using GetInTouch.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GetInTouch.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "Admin")]
    public class AdminController : ControllerBase
    {
        private readonly IUserService _userService;

        public AdminController(IUserService userService)
        {
            _userService = userService;
        }

        // Get all users
        [HttpGet("users")]
        public async Task<IActionResult> GetUsers()
        {
            var users = await _userService.GetAllUsers();
            return Ok(users);
        }

        // Create user
        [HttpPost("users")]
        public async Task<IActionResult> CreateUser([FromBody] AppUser user)
        {
            var created = await _userService.Register(user, user.PasswordHash);
            return Ok(created);
        }

        // Update user
        [HttpPut("users/{id}")]
        public async Task<IActionResult> UpdateUser(long id, [FromBody] AppUser user)
        {
            var updated = await _userService.UpdateUser(id, user);
            return Ok(updated);
        }

        // Delete user
        [HttpDelete("users/{id}")]
        public async Task<IActionResult> DeleteUser(long id)
        {
            await _userService.DeleteUser(id);
            return Ok(new { message = "User deleted" });
        }

        // Get active user statistics
        [HttpGet("stats")]
        public async Task<IActionResult> GetUserStats()
        {
            var stats = await _userService.GetUserStatistics();
            return Ok(stats);
        }
    }
}
