namespace CardiologiaHGSM.Application.Internaciones.Commands.ModificarEvolucion;

public sealed record ModificarEvolucionCommand(
    Guid InternacionId,
    Guid EvolucionId,
    string Detalle,
    DateTimeOffset? Fecha = null
);
