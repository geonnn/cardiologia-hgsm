using CardiologiaHGSM.Domain.Internaciones;

namespace CardiologiaHGSM.Application.Internaciones.Dtos;

public sealed record EvolucionDto(
    Guid Id,
    Guid InternacionId,
    string Detalle,
    DateTimeOffset Fecha,
    bool EsUltima)
{
    public static EvolucionDto FromEntity(Evolucion evolucion, Guid? ultimaEvolucionId) => new(
        evolucion.Id,
        evolucion.InternacionId,
        evolucion.Detalle,
        evolucion.Fecha,
        ultimaEvolucionId.HasValue && evolucion.Id == ultimaEvolucionId.Value
    );
}
