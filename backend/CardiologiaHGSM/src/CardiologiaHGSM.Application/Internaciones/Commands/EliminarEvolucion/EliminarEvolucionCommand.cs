namespace CardiologiaHGSM.Application.Internaciones.Commands.EliminarEvolucion;

public sealed record EliminarEvolucionCommand(
    Guid InternacionId,
    Guid EvolucionId
);
