using CardiologiaHGSM.Application.Common.Models;
using CardiologiaHGSM.Application.Pacientes;
using CardiologiaHGSM.Domain.Pacientes;
using CardiologiaHGSM.Infrastructure.Extensions;
using CardiologiaHGSM.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace CardiologiaHGSM.Infrastructure.Repositories;

public class PacienteRepository : RepositoryBase<Paciente, Guid>, IPacienteRepository
{
    public PacienteRepository(CardiologiaDbContext context) : base(context)
    { }

    public async Task<bool> ExisteAsync(Guid id, CancellationToken ct = default)
        => await _dbSet.AnyAsync(p => p.Id == id, ct);

    public override async Task<Paciente?> GetByIdAsync(Guid id, CancellationToken ct = default)
        => await ConAgregadoCompleto().FirstOrDefaultAsync(p => p.Id == id, ct);

    public async Task<Paciente?> GetByDniAsync(Dni dni, CancellationToken ct = default)
        => await ConAgregadoCompleto().FirstOrDefaultAsync(p => p.Dni == dni, ct);

    public async Task<bool> ExisteDniAsync(Dni dni, CancellationToken ct = default)
        => await _dbSet.AnyAsync(p => p.Dni == dni, ct);

    public async Task<PaginatedList<Paciente>> ListarAsync(
        PacienteFiltro filtro,
        CancellationToken ct = default)
    {
        var query = _dbSet.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(filtro.Busqueda))
        {
            var terminos = filtro.Busqueda.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
            foreach (var termino in terminos)
            {
                var patron = $"%{termino}%";
                query = query.Where(p =>
                    EF.Functions.ILike(EF.Functions.Unaccent(p.Nombre), EF.Functions.Unaccent(patron)) ||
                    EF.Functions.ILike(EF.Functions.Unaccent(p.Apellido), EF.Functions.Unaccent(patron)) ||
                    EF.Functions.ILike((string)(object)p.Dni, patron));
            }
        }

        if (filtro.Sexo is { } sexo)
            query = query.Where(p => p.Sexo == sexo);

        if (filtro.MedicoDeCabeceraId is { } medicoId)
            query = query.Where(p => p.MedicoDeCabeceraId == medicoId);

        if (filtro.FactorDeRiesgoId is { } factorId)
            query = query.Where(p => p.FactoresDeRiesgo.Any(f => f.Id == factorId));

        if (filtro.MotivoInternacionId is { } motivoId)
            query = query.Where(p => _context.Internaciones.Any(i =>
                i.PacienteId == p.Id &&
                i.MotivosInternacion.Any(m => m.Id == motivoId)));

        if (filtro.ConInternacionActiva is { } conInternacionActiva)
            query = conInternacionActiva
                ? query.Where(p => _context.Internaciones.Any(i => i.PacienteId == p.Id && i.FechaFin == null))
                : query.Where(p => !_context.Internaciones.Any(i => i.PacienteId == p.Id && i.FechaFin == null));

        if (filtro.FechaCargaDesde is { } fechaDesde)
        {
            var desdeUtc = fechaDesde.InicioDelDiaUtc();
            query = query.Where(p => p.FechaCarga >= desdeUtc);
        }

        if (filtro.FechaCargaHasta is { } fechaHasta)
        {
            var hastaUtcExclusivo = fechaHasta.AddDays(1).InicioDelDiaUtc();
            query = query.Where(p => p.FechaCarga < hastaUtcExclusivo);
        }

        query = (filtro.OrdenarPor, filtro.Descendente) switch
        {
            (PacienteOrden.FechaCarga, false) => query.OrderBy(p => p.FechaCarga),
            (PacienteOrden.FechaCarga, true) => query.OrderByDescending(p => p.FechaCarga),
            (PacienteOrden.Edad, false) => query.OrderByDescending(p => p.FechaNacimiento),
            (PacienteOrden.Edad, true) => query.OrderBy(p => p.FechaNacimiento),
            (PacienteOrden.Alfabetico, true) => query
                .OrderByDescending(p => EF.Functions.Collate(p.Apellido, PostgresCollations.Espanol))
                .ThenByDescending(p => EF.Functions.Collate(p.Nombre, PostgresCollations.Espanol)),
            _ => query
                .OrderBy(p => EF.Functions.Collate(p.Apellido, PostgresCollations.Espanol))
                .ThenBy(p => EF.Functions.Collate(p.Nombre, PostgresCollations.Espanol))
        };

        return await query.ToPaginatedListAsync(filtro.Page, filtro.PageSize, ct);
    }

    private IQueryable<Paciente> ConAgregadoCompleto()
        => _dbSet
            .Include(p => p.MedicoDeCabecera)
            .Include(p => p.Contactos)
            .Include(p => p.FactoresDeRiesgo)
            .AsSplitQuery();
}
