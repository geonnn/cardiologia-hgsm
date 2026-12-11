using CardiologiaHGSM.Application.Common;
using CardiologiaHGSM.Application.Common.Interfaces;
using CardiologiaHGSM.Domain.Internaciones;
using ErrorOr;

namespace CardiologiaHGSM.Application.Internaciones.Commands.ModificarEvolucion;

public class ModificarEvolucionHandler(
    IInternacionRepository internacionRepository,
    IEvolucionRepository evolucionRepository,
    IUnitOfWork unitOfWork
) : ICommandHandler<ModificarEvolucionCommand>
{
    public async Task<ErrorOr<Success>> HandleAsync(
        ModificarEvolucionCommand command,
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

        // Solo se permite modificar la última evolución registrada.
        var ultimoId = await evolucionRepository.ObtenerUltimoIdAsync(command.InternacionId, ct);
        if (ultimoId != evolucion.Id)
            return InternacionErrors.SoloUltimaEvolucionModificable;

        var ahora = DateTimeOffset.UtcNow;
        var fecha = FechaEntrada.AjustarDesfasajeReloj(command.Fecha, ahora);

        var resultado = evolucion.Modificar(
            command.Detalle,
            fecha,
            ahora,
            fechaIngreso: internacion.FechaInternacion);
        if (resultado.IsError)
            return resultado.Errors;

        await unitOfWork.SaveChangesAsync(ct);
        return Result.Success;
    }
}
