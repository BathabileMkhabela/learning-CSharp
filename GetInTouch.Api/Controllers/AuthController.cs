using GetInTouch.Api.DTOs;
using Microsoft.AspNetCore.Mvc;

namespace GetInTouch.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        [HttpPost("register")]
        public IActionResult Register(RegisterDto dto) => Ok();

        [HttpPost("login")]
        public IActionResult Login(LoginDto dto) => Ok();
    }
}
