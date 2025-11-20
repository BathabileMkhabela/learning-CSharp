// DbSeeder.cs - Fixed
using GetInTouch.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace GetInTouch.Api.Data
{
    public static class DbSeeder
    {
        public static void SeedAdmin(AppDbContext context)
        {
            if (!context.Users.Any(u => u.Email == "admin@getintouch.com"))
            {
                var admin = new AppUser
                {
                    FullName = "System Administrator",
                    Email = "admin@getintouch.com",
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin@123"),
                    Role = "Admin",
                    CreatedAt = DateTime.UtcNow
                };

                context.Users.Add(admin);
                context.SaveChanges();
            }
        }
    }
}