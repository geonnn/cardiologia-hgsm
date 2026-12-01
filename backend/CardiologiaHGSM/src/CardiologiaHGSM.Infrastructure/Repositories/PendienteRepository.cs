using CardiologiaHGSM.Application.Common.Models;
using CardiologiaHGSM.Application.Internaciones;
using CardiologiaHGSM.Domain.Enums;
using CardiologiaHGSM.Domain.Internaciones;
using CardiologiaHGSM.Infrastructure.Extensions;
using CardiologiaHGSM.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace CardiologiaHGSM.Infrastructure.Repositories;

public class PendienteRepository(CardiologiaDbContext context)
    : RepositoryBase<Pendiente, Guid>(context), IPendienteRepository
{
    public Task<Pendiente?> ObtenerPorIdEnInternacionAsync(
        Guid internacionId,
        Guid pendienteId,
        CancellationToken ct = default)
        => _dbSet.FirstOrDefaultAsync(
            p => p.Id == pendienteId && p.InternacionId == internacionId,
            ct);

    public async Task<PaginatedList<Pendiente>> ListarPorInternacionAsync(
        Guid internacionId,
        int page = 1,
        int pageSize = 10,
        bool? realizado = null,
        DateOnly? fechaDesde = null,
        DateOnly? fechaHasta = null,
        bool ascendente = false,
        CancellationToken ct = default)
    {
        var query = _dbSet
            .AsNoTracking()
            .Where(p => p.InternacionId == internacionId);

        query = AplicarFiltrosYOrden(query, realizado, fechaDesde, fechaHasta, ascendente);
        return await query.ToPaginatedListAsync(page, pageSize, ct);
    }

    public async Task<PaginatedList<Pendiente>> ListarDeInternacionesActivasAsync(
        int page = 1,
        int pageSize = 20,
        Manejo? sector = null,
        bool? realizado = null,
        DateOnly? fechaDesde = null,
        DateOnly? fechaHasta = null,
        bool ascendente = false,
        CancellationToken ct = default)
    {
        var query = _dbSet
            .AsNoTracking()
            .Include(p => p.Internacion)
                .ThenInclude(i => i.Paciente)
            .Include(p => p.Internacion)
                .ThenInclude(i => i.Cama)
            .Where(p => p.Internacion.FechaFin == null);

        if (sector is { } s)
            query = query.Where(p => p.Internacion.Cama.Sector == s);

        query = AplicarFiltrosYOrden(query, realizado, fechaDesde, fechaHasta, ascendente);
        return await query.ToPaginatedListAsync(page, pageSize, ct);
    }

    private static IQueryable<Pendiente> AplicarFiltrosYOrden(
        IQueryable<Pendiente> query,
        bool? realizado,
        DateOnly? fechaDesde,
        DateOnly? fechaHasta,
        bool ascendente)
    {
        if (realizado is true)
            query = query.Where(p => p.FechaResolucion != null);
        else if (realizado is false)
            query = query.Where(p => p.FechaResolucion == null);

        if (fechaDesde is { } desde)
        {
            var desdeUtc = desde.InicioDelDiaUtc();
            query = query.Where(p => p.FechaCarga >= desdeUtc);
        }

        if (fechaHasta is { } hasta)
        {
            var hastaUtcExclusivo = hasta.AddDays(1).InicioDelDiaUtc();
            query = query.Where(p => p.FechaCarga < hastaUtcExclusivo);
        }

        return ascendente
            ? query.OrderBy(p => p.FechaCarga).ThenBy(p => p.Id)
            : query.OrderByDescending(p => p.FechaCarga).ThenByDescending(p => p.Id);
    }
}
