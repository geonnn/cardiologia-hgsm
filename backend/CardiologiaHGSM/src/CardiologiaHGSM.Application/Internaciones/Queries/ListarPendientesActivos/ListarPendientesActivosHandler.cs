using CardiologiaHGSM.Application.Common.Interfaces;
using CardiologiaHGSM.Application.Common.Models;
using CardiologiaHGSM.Application.Internaciones.Dtos;
using CardiologiaHGSM.Domain.Internaciones;
using ErrorOr;

namespace CardiologiaHGSM.Application.Internaciones.Queries.ListarPendientesActivos;

public class ListarPendientesActivosHandler(
    IPendienteRepository pendienteRepository
) : IQueryHandler<ListarPendientesActivosQuery, PaginatedList<PendienteActivoDto>>
{
    public async Task<ErrorOr<PaginatedList<PendienteActivoDto>>> HandleAsync(
        ListarPendientesActivosQuery query,
        CancellationToken ct = default)
    {
        if (query.FechaDesde.HasValue && query.FechaHasta.HasValue && query.FechaDesde > query.FechaHasta)
            return InternacionErrors.PendienteRangoFechasInvalido;

        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);

        var pendientes = await pendienteRepository.ListarDeInternacionesActivasAsync(
            page,
            pageSize,
            query.Sector,
            query.Realizado,
            query.FechaDesde,
            query.FechaHasta,
            query.Ascendente,
            ct);

        return pendientes.Map(PendienteActivoDto.FromEntity);
    }
}
