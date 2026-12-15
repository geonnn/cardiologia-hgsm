using CardiologiaHGSM.Domain.Usuarios;
using Microsoft.AspNetCore.Identity;

namespace CardiologiaHGSM.Infrastructure.Identity;

/// <summary>
/// Reemplaza RequireLowercase de ASP.NET Identity (solo ASCII a-z) por char.IsLower
/// para aceptar letras minúsculas Unicode como ñ y vocales con tilde.
/// </summary>
public class PasswordMinusculaUnicodeValidator : IPasswordValidator<Usuario>
{
    public Task<IdentityResult> ValidateAsync(UserManager<Usuario> manager, Usuario user, string? password)
    {
        if (string.IsNullOrEmpty(password) || !password.Any(char.IsLower))
            return Task.FromResult(IdentityResult.Failed(manager.ErrorDescriber.PasswordRequiresLower()));

        return Task.FromResult(IdentityResult.Success);
    }
}
