using CardiologiaHGSM.Application.Common.Interfaces;
using CardiologiaHGSM.Application.Internaciones;
using CardiologiaHGSM.Domain.Camas;
using CardiologiaHGSM.Domain.Internaciones;
using ErrorOr;

namespace CardiologiaHGSM.Application.Camas.Commands.BloquearCama;

public class BloquearCamaHandler(
    ICamaRepository camaRepository,
    IInternacionRepository internacionRepository,
    IUnitOfWork unitOfWork
) : ICommandHandler<BloquearCamaCommand>
{
    public async Task<ErrorOr<Success>> HandleAsync(BloquearCamaCommand command, CancellationToken ct = default)
    {
        var cama = await camaRepository.GetByIdAsync(command.CamaId, ct);
        if (cama is null)
            return CamaErrors.NoEncontrada;

        var internacion = await internacionRepository.GetByIdAsync(command.InternacionId, ct);
        if (internacion is null)
            return InternacionErrors.NoEncontrada;

        if (!internacion.EstaActiva)
            return InternacionErrors.YaFinalizada;

        if (internacion.CamaAislamientoId is not null)
            return InternacionErrors.YaTieneCamaAislamiento;

        if (command.CamaId == internacion.CamaId)
            return InternacionErrors.CamaAislamientoIgualACamaAsignada;

        var camaOrigen = await camaRepository.GetByIdAsync(internacion.CamaId, ct);
        if (camaOrigen is null)
            return CamaErrors.NoEncontrada;

        if (cama.Sector != camaOrigen.Sector)
            return InternacionErrors.CamaAislamientoDeOtroSector;

        var bloquearResult = cama.BloquearPorAislamiento();
        if (bloquearResult.IsError)
            return bloquearResult.Errors;

        var asociarResult = internacion.AsociarCamaAislamiento(cama.Id, command.Aislamiento);
        if (asociarResult.IsError)
            return asociarResult.Errors;

        await unitOfWork.SaveChangesAsync(ct);
        return Result.Success;
    }
}
