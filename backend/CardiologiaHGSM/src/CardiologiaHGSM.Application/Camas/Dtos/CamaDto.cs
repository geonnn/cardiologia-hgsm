using CardiologiaHGSM.Domain.Camas.EstadoCama;
using CardiologiaHGSM.Domain.Enums;

namespace CardiologiaHGSM.Application.Camas.Dtos;

public sealed record CamaDto(
    Guid Id,
    int NumeroCama,
    Manejo Sector,
    EstadoCamaTipo Estado,
    OcupanteCamaDto? Ocupante,
    BloqueoAislamientoCamaDto? BloqueadaPor)
{
    public static CamaDto FromEntity(CamaConInternacion item, DateOnly hoy)
    {
        var (cama, internacionActiva, internacionBloqueante) = item;

        return new CamaDto(
            cama.Id,
            cama.NumeroCama,
            cama.Sector,
            cama.EstadoCama.Tipo,
            internacionActiva is null ? null : OcupanteCamaDto.FromEntity(internacionActiva, hoy),
            internacionBloqueante is null ? null : BloqueoAislamientoCamaDto.FromEntity(internacionBloqueante));
    }
}
