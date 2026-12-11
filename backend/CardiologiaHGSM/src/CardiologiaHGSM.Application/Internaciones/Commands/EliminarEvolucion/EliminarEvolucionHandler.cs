using CardiologiaHGSM.Application.Common.Interfaces;
using CardiologiaHGSM.Domain.Internaciones;
using ErrorOr;

namespace CardiologiaHGSM.Application.Internaciones.Commands.EliminarEvolucion;

public class EliminarEvolucionHandler(
    IInternacionRepository internacionRepository,
    IEvolucionRepository evolucionRepository,
    IUnitOfWork unitOfWork
) : ICommandHandler<EliminarEvolucionCommand>
{
    public async Task<ErrorOr<Success>> HandleAsync(
        EliminarEvolucionCommand command,
        CancellationToken ct = default)
    {
        var internacion = await internacionRepository.GetByIdAsync(command.InternacionId, ct);
        if (internacion is null)
            return InternacionErrors.NoEncontrada;

        if (!internacion.EstaActiva)
            return InternacionErrors.YaFinalizada;

        var evolucion = await evolucionRepository.ObtenerPorIdEnInternacionAsync(
            command.InternacionId,
            command.EvolucionId,
            ct);

        if (evolucion is null)
            return InternacionErrors.EvolucionNoEncontrada;

        evolucionRepository.Remove(evolucion);
        await unitOfWork.SaveChangesAsync(ct);

        return Result.Success;
    }
}
