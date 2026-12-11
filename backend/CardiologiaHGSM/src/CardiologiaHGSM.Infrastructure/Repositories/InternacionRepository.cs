using CardiologiaHGSM.Application.Common.Models;
using CardiologiaHGSM.Application.Internaciones;
using CardiologiaHGSM.Domain.Enums;
using CardiologiaHGSM.Domain.Internaciones;
using CardiologiaHGSM.Infrastructure.Extensions;
using CardiologiaHGSM.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace CardiologiaHGSM.Infrastructure.Repositories;

public class InternacionRepository(CardiologiaDbContext context)
    : RepositoryBase<Internacion, Guid>(context), IInternacionRepository
{
    public Task<bool> ExisteAsync(Guid id, CancellationToken ct = default)
        => _dbSet.AnyAsync(i => i.Id == id, ct);

    public Task<bool> ExisteActivaParaPacienteAsync(Guid pacienteId, CancellationToken ct = default)
        => _dbSet.AnyAsync(i => i.PacienteId == pacienteId && i.FechaFin == null, ct);

    public Task<bool> ExisteFechaParaPacienteAsync(
        Guid pacienteId,
        DateTimeOffset fechaInternacion,
        Guid? excluirInternacionId = null,
        CancellationToken ct = default)
        => _dbSet.AnyAsync(
            i => i.PacienteId == pacienteId
                && i.FechaInternacion == fechaInternacion
                && (excluirInternacionId == null || i.Id != excluirInternacionId.Value),
            ct);

    public async Task<IReadOnlyDictionary<Guid, Guid>> ObtenerActivasPorPacientesAsync(
        IReadOnlyCollection<Guid> pacienteIds,
        CancellationToken ct = default)
    {
        if (pacienteIds.Count == 0)
            return new Dictionary<Guid, Guid>();

        // El índice único parcial IX_Internaciones_PacienteId_Activa garantiza a lo sumo una activa por paciente.
        return await _dbSet
            .AsNoTracking()
            .Where(i => i.FechaFin == null && pacienteIds.Contains(i.PacienteId))
            .ToDictionaryAsync(i => i.PacienteId, i => i.Id, ct);
    }

    public override Task<Internacion?> GetByIdAsync(Guid id, CancellationToken ct = default)
        => _dbSet
            .Include(i => i.MotivosInternacion)
            .FirstOrDefaultAsync(i => i.Id == id, ct);

    public Task<Internacion?> ObtenerActivaPorCamaAsync(Guid camaId, CancellationToken ct = default)
        => _dbSet.FirstOrDefaultAsync(i => i.CamaId == camaId && i.FechaFin == null, ct);

    public async Task<IReadOnlyList<Internacion>> ListarActivasPorCamaAislamientoAsync(
        Guid camaAislamientoId,
        CancellationToken ct = default)
        => await _dbSet
            .Where(i => i.CamaAislamientoId == camaAislamientoId && i.FechaFin == null)
            .ToListAsync(ct);

    public Task<Internacion?> ObtenerDetallePorIdAsync(Guid id, CancellationToken ct = default)
        => ConDetalleCompleto().FirstOrDefaultAsync(i => i.Id == id, ct);

    public Task<Internacion?> ObtenerActivaDetallePorPacienteAsync(Guid pacienteId, CancellationToken ct = default)
        => ConDetalleCompleto().FirstOrDefaultAsync(i => i.PacienteId == pacienteId && i.FechaFin == null, ct);

    public async Task<PaginatedList<Internacion>> ListarPorPacienteAsync(
        Guid pacienteId,
        int page = 1,
        int pageSize = 10,
        DateOnly? fechaDesde = null,
        DateOnly? fechaHasta = null,
        bool ascendente = false,
        CancellationToken ct = default)
    {
        var query = _dbSet
            .AsNoTracking()
            .Include(i => i.Cama)
            .Include(i => i.MotivosInternacion)
            .AsSplitQuery()
            .Where(i => i.PacienteId == pacienteId);

        if (fechaDesde is { } desde)
        {
            var desdeUtc = desde.InicioDelDiaUtc();
            query = query.Where(i => i.FechaInternacion >= desdeUtc);
        }

        if (fechaHasta is { } hasta && hasta.FinExclusivoDelDiaUtc() is { } hastaUtcExclusivo)
            query = query.Where(i => i.FechaInternacion < hastaUtcExclusivo);

        query = ascendente
            ? query.OrderBy(i => i.FechaInternacion).ThenBy(i => i.Id)
            : query.OrderByDescending(i => i.FechaInternacion).ThenByDescending(i => i.Id);

        return await query.ToPaginatedListAsync(page, pageSize, ct);
    }

    public async Task<PaginatedList<Internacion>> ListarFinalizadasAsync(
        int page = 1,
        int pageSize = 20,
        Manejo? sector = null,
        CondicionAlta? condicionAlta = null,
        DateOnly? fechaDesde = null,
        DateOnly? fechaHasta = null,
        bool ascendente = false,
        CancellationToken ct = default)
    {
        var query = _dbSet
            .AsNoTracking()
            .Include(i => i.Paciente)
            .Include(i => i.Cama)
            .Include(i => i.MotivosInternacion)
            .AsSplitQuery()
            .Where(i => i.FechaFin != null && i.CondicionAlta != null);

        if (sector is { } s)
            query = query.Where(i => i.Cama.Sector == s);

        if (condicionAlta is { } condicion)
            query = query.Where(i => i.CondicionAlta == condicion);

        if (fechaDesde is { } desde)
        {
            var desdeUtc = desde.InicioDelDiaUtc();
            query = query.Where(i => i.FechaFin >= desdeUtc);
        }

        if (fechaHasta is { } hasta && hasta.FinExclusivoDelDiaUtc() is { } hastaUtcExclusivo)
            query = query.Where(i => i.FechaFin < hastaUtcExclusivo);

        query = ascendente
            ? query.OrderBy(i => i.FechaFin).ThenBy(i => i.Id)
            : query.OrderByDescending(i => i.FechaFin).ThenByDescending(i => i.Id);

        return await query.ToPaginatedListAsync(page, pageSize, ct);
    }

    private IQueryable<Internacion> ConDetalleCompleto()
        => _dbSet
            .AsNoTracking()
            .Include(i => i.Paciente)
            .Include(i => i.Cama)
            .Include(i => i.CamaAislamiento)
            .Include(i => i.ObraSocial)
            .Include(i => i.MotivosInternacion)
            .AsSplitQuery();
}
