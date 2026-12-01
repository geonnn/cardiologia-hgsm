using CardiologiaHGSM.Domain.Enums;

namespace CardiologiaHGSM.Application.Internaciones.Queries.ListarPendientesActivos;

public sealed record ListarPendientesActivosQuery(
    int Page = 1,
    int PageSize = 20,
    Manejo? Sector = null,
    bool? Realizado = null,
    DateOnly? FechaDesde = null,
    DateOnly? FechaHasta = null,
    bool Ascendente = false);
