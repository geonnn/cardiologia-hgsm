using CardiologiaHGSM.Application.Common.Interfaces;
using CardiologiaHGSM.Domain.Camas;
using ErrorOr;

namespace CardiologiaHGSM.Application.Camas.Commands.EliminarCama;

public class EliminarCamaHandler(
    ICamaRepository camaRepository,
    IUnitOfWork unitOfWork
) : ICommandHandler<EliminarCamaCommand>
{
    public async Task<ErrorOr<Success>> HandleAsync(EliminarCamaCommand command, CancellationToken ct = default)
    {
        var cama = await camaRepository.GetByIdAsync(command.CamaId, ct);
        if (cama is null)
            return CamaErrors.NoEncontrada;

        var result = cama.Eliminar();
        if (result.IsError)
            return result.Errors;

        await unitOfWork.SaveChangesAsync(ct);
        return Result.Success;
    }
}
