using System.ComponentModel.DataAnnotations;

namespace CardiologiaHGSM.WebApi.Contracts.Evoluciones;

public sealed record ModificarEvolucionRequest(
    [Required] string Detalle,
    DateTimeOffset? Fecha = null
);
