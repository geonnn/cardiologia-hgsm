using CardiologiaHGSM.Application.Common.Interfaces;
using CardiologiaHGSM.Application.Common.Models;
using CardiologiaHGSM.Application.Usuarios.Dtos;
using CardiologiaHGSM.Domain.Usuarios;
using ErrorOr;

namespace CardiologiaHGSM.Application.Usuarios.Queries.ListarUsuarios;

public class ListarUsuariosHandler(
    IUsuarioRepository usuarioRepository
) : IQueryHandler<ListarUsuariosQuery, PaginatedList<UsuarioDto>>
{
    public async Task<ErrorOr<PaginatedList<UsuarioDto>>> HandleAsync(ListarUsuariosQuery query, CancellationToken ct = default)
    {
        if (query.FechaDesde is { } desde && query.FechaHasta is { } hasta && desde > hasta)
            return UsuarioErrors.RangoFechasInvalido;

        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);

        var usuarios = await usuarioRepository.ListarAsync(
            page,
            pageSize,
            query.Orden,
            query.FechaDesde,
            query.FechaHasta,
            query.Email,
            query.Nombre,
            query.Apellido,
            ct);

        // RF-08: el listado muestra el rol de cada usuario (una sola consulta para toda la página)
        var roles = await usuarioRepository.ObtenerRolesAsync(usuarios.Items.Select(u => u.Id).ToList(), ct);

        return usuarios.Map(u => UsuarioDto.FromEntity(u, roles.GetValueOrDefault(u.Id) ?? []));
    }
}
