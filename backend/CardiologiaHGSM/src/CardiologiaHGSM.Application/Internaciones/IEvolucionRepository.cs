using CardiologiaHGSM.Application.Common.Interfaces;
using CardiologiaHGSM.Application.Common.Models;
using CardiologiaHGSM.Domain.Internaciones;

namespace CardiologiaHGSM.Application.Internaciones;

public interface IEvolucionRepository : IRepositoryBase<Evolucion, Guid>
{
    // Tracked: verifica que la evolución pertenezca a la internación indicada.
    Task<Evolucion?> ObtenerPorIdEnInternacionAsync(
        Guid internacionId,
        Guid evolucionId,
        CancellationToken ct = default);

    // Devuelve el Id de la evolución más reciente (Fecha DESC, Id DESC).
    Task<Guid?> ObtenerUltimoIdAsync(Guid internacionId, CancellationToken ct = default);

    // Devuelve la fecha más antigua entre las evoluciones registradas para la internación.
    Task<DateTimeOffset?> ObtenerFechaMasAntiguaAsync(Guid internacionId, CancellationToken ct = default);

    Task<PaginatedList<Evolucion>> ListarPorInternacionAsync(
        Guid internacionId,
        int page = 1,
        int pageSize = 10,
        DateOnly? fechaDesde = null,
        DateOnly? fechaHasta = null,
        bool ascendente = false,
        CancellationToken ct = default);
}
