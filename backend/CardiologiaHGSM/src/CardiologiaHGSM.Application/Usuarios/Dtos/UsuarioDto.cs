using CardiologiaHGSM.Domain.Usuarios;

namespace CardiologiaHGSM.Application.Usuarios.Dtos;

public sealed record UsuarioDto(
    Guid Id,
    string Nombre,
    string Apellido,
    string Email,
    DateTimeOffset FechaCarga,
    IReadOnlyList<string> Roles)
{
    public static UsuarioDto FromEntity(Usuario usuario, IReadOnlyList<string> roles) => new(
        usuario.Id,
        usuario.Nombre,
        usuario.Apellido,
        usuario.Email!,
        usuario.FechaCarga,
        roles
    );
}
