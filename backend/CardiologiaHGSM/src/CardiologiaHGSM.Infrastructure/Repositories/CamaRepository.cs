using CardiologiaHGSM.Application.Camas;
using CardiologiaHGSM.Domain.Camas;
using CardiologiaHGSM.Domain.Camas.EstadoCama;
using CardiologiaHGSM.Domain.Enums;
using CardiologiaHGSM.Domain.Internaciones;
using CardiologiaHGSM.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace CardiologiaHGSM.Infrastructure.Repositories;

public class CamaRepository : RepositoryBase<Cama, Guid>, ICamaRepository
{
    public CamaRepository(CardiologiaDbContext context) : base(context)
    { }

    private IQueryable<Cama> Activas => _dbSet.Where(c => c.FechaEliminacion == null);

    public override Task<Cama?> GetByIdAsync(Guid id, CancellationToken ct = default)
        => Activas.FirstOrDefaultAsync(c => c.Id == id, ct);

    public async Task<bool> ExisteNumeroEnSectorAsync(int numeroCama, Manejo sector, CancellationToken ct = default)
        => await Activas.AnyAsync(c => c.NumeroCama == numeroCama && c.Sector == sector, ct);

    public async Task<IReadOnlyList<CamaConInternacion>> ListarConInternacionActivaAsync(
        Manejo? sector = null,
        EstadoCamaTipo? estado = null,
        CancellationToken ct = default)
    {
        var query = Activas.AsNoTracking();

        if (sector is { } s)
            query = query.Where(c => c.Sector == s);

        if (estado is { } e)
        {
            var estadoCama = EstadoCamaFactory.Crear(e);
            query = query.Where(c => c.EstadoCama == estadoCama);
        }

        var camas = await query.ToListAsync(ct);
        var camaIds = camas.Select(c => c.Id).ToList();
        var camaIdsEnAislamiento = camas
            .Where(c => c.EstadoCama.Tipo == EstadoCamaTipo.EnAislamiento)
            .Select(c => c.Id)
            .ToList();

        var internaciones = await GetInternacionesActivasAsync(camaIds, ct);
        var bloqueantes = await GetInternacionesBloqueantesAsync(camaIdsEnAislamiento, ct);

        return camas
            .OrderBy(c => c.Sector)
            .ThenBy(c => c.NumeroCama)
            .Select(c => new CamaConInternacion(
                c,
                internaciones.GetValueOrDefault(c.Id),
                bloqueantes.GetValueOrDefault(c.Id)))
            .ToList();
    }

    public async Task<CamaConInternacion?> GetConInternacionActivaAsync(Guid id, CancellationToken ct = default)
    {
        var cama = await Activas.AsNoTracking().FirstOrDefaultAsync(c => c.Id == id, ct);
        if (cama is null)
            return null;

        var internaciones = await GetInternacionesActivasAsync([id], ct);
        var bloqueantes = cama.EstadoCama.Tipo == EstadoCamaTipo.EnAislamiento
            ? await GetInternacionesBloqueantesAsync([id], ct)
            : [];

        return new CamaConInternacion(
            cama,
            internaciones.GetValueOrDefault(id),
            bloqueantes.GetValueOrDefault(id));
    }

    private async Task<Dictionary<Guid, Internacion>> GetInternacionesActivasAsync(
        List<Guid> camaIds,
        CancellationToken ct)
    {
        if (camaIds.Count == 0)
            return [];

        // Las reglas de aplicación y la concurrencia optimista (xmin) sobre Cama garantizan a lo sumo una activa por cama.
        return await _context.Internaciones
            .AsNoTracking()
            .Include(i => i.Paciente)
            .Include(i => i.MotivosInternacion)
            .Where(i => i.FechaFin == null && camaIds.Contains(i.CamaId))
            .ToDictionaryAsync(i => i.CamaId, ct);
    }

    private async Task<Dictionary<Guid, Internacion>> GetInternacionesBloqueantesAsync(
        List<Guid> camaIdsEnAislamiento,
        CancellationToken ct)
    {
        if (camaIdsEnAislamiento.Count == 0)
            return [];

        var internaciones = await _context.Internaciones
            .AsNoTracking()
            .Include(i => i.Paciente)
            .Include(i => i.Cama)
            .Where(i => i.FechaFin == null
                && i.CamaAislamientoId != null
                && camaIdsEnAislamiento.Contains(i.CamaAislamientoId.Value))
            .OrderByDescending(i => i.FechaInternacion)
            .ToListAsync(ct);

        var resultado = new Dictionary<Guid, Internacion>();
        foreach (var internacion in internaciones)
            resultado.TryAdd(internacion.CamaAislamientoId!.Value, internacion);

        return resultado;
    }
}
