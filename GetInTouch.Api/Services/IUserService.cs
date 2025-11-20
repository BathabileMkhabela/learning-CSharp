using GetInTouch.Api.Models;


namespace GetInTouch.Api.Services
{
    public interface IUserService
{
    Task<AppUser> Register(AppUser user, string password);
    Task<AppUser?> Login(string email, string password);
    Task<IEnumerable<AppUser>> GetAllUsers();
    Task<IEnumerable<AppUser>> GetActiveUsers();
    Task<AppUser?> UpdateUser(long id, AppUser updated); // Changed to long
    Task<bool> DeleteUser(long id); // Changed to long
    Task<bool> SetActiveStatus(long userId, bool isActive); // Changed to long
    Task<object> GetUserStatistics();
    string GenerateJwtToken(AppUser user);
}
}
