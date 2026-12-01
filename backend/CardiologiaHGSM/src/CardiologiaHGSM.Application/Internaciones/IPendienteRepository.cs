using CardiologiaHGSM.Application.Common.Interfaces;
using CardiologiaHGSM.Application.Common.Models;
using CardiologiaHGSM.Domain.Enums;
using CardiologiaHGSM.Domain.Internaciones;

namespace CardiologiaHGSM.Application.Internaciones;

public interface IPendienteRepository : IRepositoryBase<Pendiente, Guid>
{
    // Tracked: verifica que el pendiente pertenezca a la internación indicada (RF-46).
    Task<Pendiente?> ObtenerPorIdEnInternacionAsync(
        Guid internacionId,
        Guid pendienteId,
        CancellationToken ct = default);

    Task<PaginatedList<Pendiente>> ListarPorInternacionAsync(
        Guid internacionId,
        int page = 1,
        int pageSize = 10,
        bool? realizado = null,
        DateOnly? fechaDesde = null,
        DateOnly? fechaHasta = null,
        bool ascendente = false,
        CancellationToken ct = default);

    // Solo lectura con Internacion, Paciente y Cama cargados (para el tablero de inicio).
    Task<PaginatedList<Pendiente>> ListarDeInternacionesActivasAsync(
        int page = 1,
        int pageSize = 20,
        Manejo? sector = null,
        bool? realizado = null,
        DateOnly? fechaDesde = null,
        DateOnly? fechaHasta = null,
        bool ascendente = false,
        CancellationToken ct = default);
}
