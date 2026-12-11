using System.ComponentModel.DataAnnotations;

namespace CardiologiaHGSM.WebApi.Contracts.Camas;

public sealed record BloquearCamaRequest(
    [Required] Guid? InternacionId,
    string? Aislamiento = null
);
