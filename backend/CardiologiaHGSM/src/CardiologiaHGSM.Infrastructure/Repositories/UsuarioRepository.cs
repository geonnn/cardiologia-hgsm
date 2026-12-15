using CardiologiaHGSM.Application.Common.Models;
using CardiologiaHGSM.Application.Usuarios;
using CardiologiaHGSM.Domain.Usuarios;
using CardiologiaHGSM.Infrastructure.Extensions;
using CardiologiaHGSM.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace CardiologiaHGSM.Infrastructure.Repositories;

public class UsuarioRepository(CardiologiaDbContext context) : IUsuarioRepository
{
    public async Task<PaginatedList<Usuario>> ListarAsync(
        int page = 1,
        int pageSize = 10,
        OrdenUsuarios orden = OrdenUsuarios.ApellidoAsc,
        DateOnly? fechaDesde = null,
        DateOnly? fechaHasta = null,
        string? email = null,
        string? nombre = null,
        string? apellido = null,
        CancellationToken ct = default)
    {
        var query = context.Users.AsNoTracking();

        // RF-08.3: cada criterio es opcional y se combinan con AND
        if (!string.IsNullOrWhiteSpace(email))
            query = query.Where(u => EF.Functions.ILike(u.Email!, $"%{email.Trim()}%"));

        if (!string.IsNullOrWhiteSpace(nombre))
        {
            var patronNombre = $"%{nombre.Trim()}%";
            query = query.Where(u => EF.Functions.ILike(EF.Functions.Unaccent(u.Nombre), EF.Functions.Unaccent(patronNombre)));
        }

        if (!string.IsNullOrWhiteSpace(apellido))
        {
            var patronApellido = $"%{apellido.Trim()}%";
            query = query.Where(u => EF.Functions.ILike(EF.Functions.Unaccent(u.Apellido), EF.Functions.Unaccent(patronApellido)));
        }

        // RF-08.2: las fechas se interpretan en la zona horaria del servidor (TZ=America/Argentina/Buenos_Aires)
        // y FechaCarga se guarda en UTC. FechaHasta es inclusiva (todo ese día).
        if (fechaDesde is { } desde)
        {
            var desdeUtc = InicioDelDiaUtc(desde);
            query = query.Where(u => u.FechaCarga >= desdeUtc);
        }

        if (fechaHasta is { } hasta && hasta < DateOnly.MaxValue)
        {
            var hastaUtc = InicioDelDiaUtc(hasta.AddDays(1));
            query = query.Where(u => u.FechaCarga < hastaUtc);
        }

        // RF-08.1
        query = orden switch
        {
            OrdenUsuarios.ApellidoDesc => query
                .OrderByDescending(u => EF.Functions.Collate(u.Apellido, PostgresCollations.Espanol))
                .ThenByDescending(u => EF.Functions.Collate(u.Nombre, PostgresCollations.Espanol))
                .ThenByDescending(u => u.Id),
            OrdenUsuarios.FechaCargaDesc => query.OrderByDescending(u => u.FechaCarga).ThenByDescending(u => u.Id),
            OrdenUsuarios.FechaCargaAsc => query.OrderBy(u => u.FechaCarga).ThenBy(u => u.Id),
            _ => query
                .OrderBy(u => EF.Functions.Collate(u.Apellido, PostgresCollations.Espanol))
                .ThenBy(u => EF.Functions.Collate(u.Nombre, PostgresCollations.Espanol))
                .ThenBy(u => u.Id)
        };

        return await query.ToPaginatedListAsync(page, pageSize, ct);
    }

    public async Task<IReadOnlyDictionary<Guid, IReadOnlyList<string>>> ObtenerRolesAsync(
        IReadOnlyCollection<Guid> usuarioIds,
        CancellationToken ct = default)
    {
        var filas = await context.UserRoles
            .AsNoTracking()
            .Where(ur => usuarioIds.Contains(ur.UserId))
            .Join(context.Roles, ur => ur.RoleId, r => r.Id, (ur, r) => new { ur.UserId, Rol = r.Name! })
            .ToListAsync(ct);

        return filas
            .GroupBy(f => f.UserId)
            .ToDictionary(g => g.Key, g => (IReadOnlyList<string>)g.Select(f => f.Rol).Order().ToList());
    }

    private static DateTime InicioDelDiaUtc(DateOnly fecha) =>
        fecha.ToDateTime(TimeOnly.MinValue, DateTimeKind.Local).ToUniversalTime();
}
