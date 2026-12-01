using CardiologiaHGSM.Domain.Enums;
using CardiologiaHGSM.Domain.Internaciones;

namespace CardiologiaHGSM.Application.Camas.Dtos;

public sealed record BloqueoAislamientoCamaDto(
    Guid InternacionId,
    Guid PacienteId,
    string Nombre,
    string Apellido,
    int NumeroCamaOrigen,
    Manejo SectorCamaOrigen,
    string? Aislamiento)
{
    public static BloqueoAislamientoCamaDto FromEntity(Internacion internacion) => new(
        internacion.Id,
        internacion.Paciente.Id,
        internacion.Paciente.Nombre,
        internacion.Paciente.Apellido,
        internacion.Cama.NumeroCama,
        internacion.Cama.Sector,
        internacion.Aislamiento);
}
