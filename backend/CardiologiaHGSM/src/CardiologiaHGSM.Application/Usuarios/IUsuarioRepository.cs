using CardiologiaHGSM.Application.Common.Models;
using CardiologiaHGSM.Domain.Usuarios;

namespace CardiologiaHGSM.Application.Usuarios;

// El alta, baja y modificación de usuarios se hace con UserManager; este repositorio es solo para el listado.
public interface IUsuarioRepository
{
    Task<PaginatedList<Usuario>> ListarAsync(
        int page = 1,
        int pageSize = 10,
        OrdenUsuarios orden = OrdenUsuarios.ApellidoAsc,
        DateOnly? fechaDesde = null,
        DateOnly? fechaHasta = null,
        string? email = null,
        string? nombre = null,
        string? apellido = null,
        CancellationToken ct = default);

    /// <summary>Roles de cada usuario indicado (los que no tienen roles no aparecen en el diccionario).</summary>
    Task<IReadOnlyDictionary<Guid, IReadOnlyList<string>>> ObtenerRolesAsync(
        IReadOnlyCollection<Guid> usuarioIds,
        CancellationToken ct = default);
}
