using CardiologiaHGSM.Domain.Enums;
using CardiologiaHGSM.Domain.Internaciones;

namespace CardiologiaHGSM.Application.Internaciones.Dtos;

public sealed record PendienteActivoDto(
    Guid Id,
    Guid InternacionId,
    Guid PacienteId,
    string PacienteNombre,
    string PacienteApellido,
    int NumeroCama,
    Manejo Sector,
    string Titulo,
    string Descripcion,
    DateTimeOffset FechaCarga,
    DateTimeOffset? FechaResolucion,
    bool EstaRealizado)
{
    public static PendienteActivoDto FromEntity(Pendiente pendiente) => new(
        pendiente.Id,
        pendiente.InternacionId,
        pendiente.Internacion.Paciente.Id,
        pendiente.Internacion.Paciente.Nombre,
        pendiente.Internacion.Paciente.Apellido,
        pendiente.Internacion.Cama.NumeroCama,
        pendiente.Internacion.Cama.Sector,
        pendiente.Titulo,
        pendiente.Descripcion,
        pendiente.FechaCarga,
        pendiente.FechaResolucion,
        pendiente.EstaRealizado);
}
