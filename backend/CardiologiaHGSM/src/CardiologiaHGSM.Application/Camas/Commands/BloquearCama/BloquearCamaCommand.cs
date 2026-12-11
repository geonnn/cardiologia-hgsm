namespace CardiologiaHGSM.Application.Camas.Commands.BloquearCama;

public sealed record BloquearCamaCommand(
    Guid CamaId,
    Guid InternacionId,
    string? Aislamiento = null
);
