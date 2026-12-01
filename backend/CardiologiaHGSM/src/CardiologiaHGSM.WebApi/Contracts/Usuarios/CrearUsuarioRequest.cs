using System.ComponentModel.DataAnnotations;

namespace CardiologiaHGSM.WebApi.Contracts.Usuarios;

public sealed record CrearUsuarioRequest(
    [Required] string Nombre,
    [Required] string Apellido,
    [Required] string Email,
    [Required] string Password,
    // RF-02: uno de los roles del sistema (GET api/usuarios/roles)
    [Required] string Rol
);
