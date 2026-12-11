using CardiologiaHGSM.Domain.Enums;
using CardiologiaHGSM.Domain.Internaciones;

namespace CardiologiaHGSM.Application.Internaciones.Dtos;

public sealed record InternacionAltaResumenDto(
    Guid Id,
    Guid PacienteId,
    string PacienteNombre,
    string PacienteApellido,
    int NumeroCama,
    Manejo Sector,
    Manejo Manejo,
    DateTimeOffset FechaInternacion,
    DateTimeOffset FechaFin,
    CondicionAlta CondicionAlta,
    IReadOnlyList<string> MotivosInternacion)
{
    public static InternacionAltaResumenDto FromEntity(Internacion internacion) => new(
        internacion.Id,
        internacion.PacienteId,
        internacion.Paciente.Nombre,
        internacion.Paciente.Apellido,
        internacion.Cama.NumeroCama,
        internacion.Cama.Sector,
        internacion.Manejo,
        internacion.FechaInternacion,
        internacion.FechaFin!.Value,
        internacion.CondicionAlta!.Value,
        internacion.MotivosInternacion.Select(m => m.Nombre).ToList());
}
