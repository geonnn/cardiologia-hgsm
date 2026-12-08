using System.ComponentModel.DataAnnotations;
using CardiologiaHGSM.Domain.Enums;

namespace CardiologiaHGSM.WebApi.Contracts.Internaciones;

public sealed record RegistrarAltaRequest(
    [Required, EnumDataType(typeof(CondicionAlta))] CondicionAlta? CondicionAlta,
    [Required] DateTimeOffset? FechaFin
);
