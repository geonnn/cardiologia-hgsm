using CardiologiaHGSM.Domain.Enums;

namespace CardiologiaHGSM.Application.Internaciones.Queries.ListarAltasRecientes;

public sealed record ListarAltasRecientesQuery(
    int Page = 1,
    int PageSize = 20,
    Manejo? Sector = null,
    CondicionAlta? CondicionAlta = null,
    DateOnly? FechaDesde = null,
    DateOnly? FechaHasta = null,
    bool Ascendente = false);
