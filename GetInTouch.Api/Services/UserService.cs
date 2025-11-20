using GetInTouch.Api.Data;
using GetInTouch.Api.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using System.IdentityModel.Tokens.Jwt;
using Microsoft.IdentityModel.Tokens;
using System.Security.Claims;
using System.Text;

namespace GetInTouch.Api.Services
{
    public class UserService : IUserService
    {
        private readonly AppDbContext _db;
        private readonly IConfiguration _config;

        public UserService(AppDbContext db, IConfiguration config)
        {
            _db = db;
            _config = config;
        }

        public async Task<AppUser> Register(AppUser user, string password)
        {
            if (await _db.Users.AnyAsync(u => u.Email == user.Email))
                throw new Exception("Email already exists");

            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(password);
            _db.Users.Add(user);
            await _db.SaveChangesAsync();
            return user;
        }

        public async Task<AppUser?> Login(string email, string password)
        {
            try
            {
                Console.WriteLine($"Login attempt for email: {email}");

                var user = await _db.Users.FirstOrDefaultAsync(x => x.Email == email);
                if (user == null)
                {
                    Console.WriteLine("User not found");
                    return null;
                }

                Console.WriteLine($"User found: {user.FullName}, PasswordHash: {user.PasswordHash?.Substring(0, Math.Min(10, user.PasswordHash.Length))}...");

                bool isPasswordValid = BCrypt.Net.BCrypt.Verify(password, user.PasswordHash);
                Console.WriteLine($"Password valid: {isPasswordValid}");

                if (!isPasswordValid) return null;

                return user;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Login error: {ex.Message}");
                Console.WriteLine($"Stack trace: {ex.StackTrace}");
                throw;
            }
        }

        public string GenerateJwtToken(AppUser user)
        {
            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_config["Jwt:Key"]!));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new Claim(ClaimTypes.Email, user.Email),
                new Claim(ClaimTypes.Name, user.FullName),
                new Claim(ClaimTypes.Role, user.Role)
            };

            var token = new JwtSecurityToken(
                issuer: _config["Jwt:Issuer"],
                audience: _config["Jwt:Audience"],
                claims: claims,
                expires: DateTime.UtcNow.AddHours(12),
                signingCredentials: creds
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        public async Task<IEnumerable<AppUser>> GetAllUsers()
        {
            return await _db.Users.ToListAsync();
        }

        public async Task<IEnumerable<AppUser>> GetActiveUsers()
        {
            return await _db.Users.Where(x => x.IsActive).ToListAsync();
        }

        public async Task<AppUser?> UpdateUser(long id, AppUser updated)
        {
            var user = await _db.Users.FindAsync(id);
            if (user == null) return null;

            user.FullName = updated.FullName;
            user.Email = updated.Email;
            user.IsActive = updated.IsActive;

            await _db.SaveChangesAsync();
            return user;
        }

        public async Task<bool> DeleteUser(long id)
        {
            var user = await _db.Users.FindAsync(id);
            if (user == null) return false;

            _db.Users.Remove(user);
            await _db.SaveChangesAsync();
            return true;
        }

        public async Task<bool> SetActiveStatus(long userId, bool isActive)
        {
            var user = await _db.Users.FindAsync(userId);
            if (user == null) return false;

            user.IsActive = isActive;
            user.LastSeen = DateTime.UtcNow;
            await _db.SaveChangesAsync();
            return true;
        }

        public async Task<object> GetUserStatistics()
        {
            var total = await _db.Users.CountAsync();
            var active = await _db.Users.CountAsync(x => x.IsActive);
            var offline = total - active;

            return new
            {
                Total = total,
                Active = active,
                Offline = offline
            };
        }
    }
}