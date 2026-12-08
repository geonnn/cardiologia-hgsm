using CardiologiaHGSM.Application.Common.Interfaces;
using CardiologiaHGSM.Application.Common.Models;
using CardiologiaHGSM.Application.Internaciones.Dtos;
using CardiologiaHGSM.Domain.Internaciones;
using ErrorOr;

namespace CardiologiaHGSM.Application.Internaciones.Queries.ListarAltasRecientes;

public class ListarAltasRecientesHandler(
    IInternacionRepository internacionRepository
) : IQueryHandler<ListarAltasRecientesQuery, PaginatedList<InternacionAltaResumenDto>>
{
    public async Task<ErrorOr<PaginatedList<InternacionAltaResumenDto>>> HandleAsync(
        ListarAltasRecientesQuery query,
        CancellationToken ct = default)
    {
        if (query.FechaDesde.HasValue && query.FechaHasta.HasValue && query.FechaDesde > query.FechaHasta)
            return InternacionErrors.RangoFechasInvalido;

        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);

        var internaciones = await internacionRepository.ListarFinalizadasAsync(
            page,
            pageSize,
            query.Sector,
            query.CondicionAlta,
            query.FechaDesde,
            query.FechaHasta,
            query.Ascendente,
            ct);

        return internaciones.Map(InternacionAltaResumenDto.FromEntity);
    }
}
