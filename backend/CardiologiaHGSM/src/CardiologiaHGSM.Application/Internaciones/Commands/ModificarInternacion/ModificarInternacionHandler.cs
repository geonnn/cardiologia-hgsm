using CardiologiaHGSM.Application.Camas;
using CardiologiaHGSM.Application.Catalogos.Interfaces;
using CardiologiaHGSM.Application.Common;
using CardiologiaHGSM.Application.Common.Interfaces;
using CardiologiaHGSM.Application.Pacientes;
using CardiologiaHGSM.Domain.Camas;
using CardiologiaHGSM.Domain.Camas.EstadoCama;
using CardiologiaHGSM.Domain.Internaciones;
using CardiologiaHGSM.Domain.Pacientes;
using ErrorOr;

namespace CardiologiaHGSM.Application.Internaciones.Commands.ModificarInternacion;

public class ModificarInternacionHandler(
    IInternacionRepository internacionRepository,
    IPacienteRepository pacienteRepository,
    ICamaRepository camaRepository,
    IMotivoInternacionRepository motivoInternacionRepository,
    IObraSocialRepository obraSocialRepository,
    IEvolucionRepository evolucionRepository,
    ITratamientoRepository tratamientoRepository,
    IUnitOfWork unitOfWork
) : ICommandHandler<ModificarInternacionCommand>
{
    public async Task<ErrorOr<Success>> HandleAsync(
        ModificarInternacionCommand command,
        CancellationToken ct = default)
    {
        var internacion = await internacionRepository.GetByIdAsync(command.InternacionId, ct);
        if (internacion is null)
            return InternacionErrors.NoEncontrada;

        if (!internacion.EstaActiva)
            return InternacionErrors.YaFinalizada;

        if (command.ObraSocialId is { } obraSocialId &&
            !await obraSocialRepository.ExisteAsync(obraSocialId, ct))
            return InternacionErrors.ObraSocialNoEncontrada;

        var idsMotivos = command.MotivoInternacionIds?.Distinct().ToList() ?? [];
        var motivos = idsMotivos.Count > 0
            ? await motivoInternacionRepository.GetByIdsAsync(idsMotivos, ct)
            : [];

        if (motivos.Count != idsMotivos.Count)
            return InternacionErrors.MotivoNoEncontrado;

        var fechaIngresoAnterior = internacion.FechaInternacion;
        var ahora = DateTimeOffset.UtcNow;
        var fechaIngreso = FechaEntrada.AjustarDesfasajeReloj(command.FechaInternacion, ahora);

        var modificarResult = internacion.Modificar(
            fechaIngreso,
            command.Manejo,
            command.EnfermedadActual,
            command.ObraSocialId,
            command.Aislamiento,
            command.ParametrosAntropometria,
            command.TratamientoPrevio,
            command.Observaciones,
            ahora);

        if (modificarResult.IsError)
            return modificarResult.Errors;

        var paciente = await pacienteRepository.GetByIdAsync(internacion.PacienteId, ct);
        if (paciente is null)
            return PacienteErrors.NoEncontrado;

        if (DateOnly.FromDateTime(internacion.FechaInternacion.ToLocalTime().DateTime) < paciente.FechaNacimiento)
            return InternacionErrors.FechaIngresoAnteriorANacimiento;

        if (await internacionRepository.ExisteFechaParaPacienteAsync(
                internacion.PacienteId, internacion.FechaInternacion, excluirInternacionId: internacion.Id, ct))
            return InternacionErrors.FechaInternacionDuplicada;

        var nuevaFechaMinuto = TruncarAMinutoUtc(internacion.FechaInternacion);
        if (nuevaFechaMinuto > TruncarAMinutoUtc(fechaIngresoAnterior))
        {
            var primeraEvolucion = await evolucionRepository.ObtenerFechaMasAntiguaAsync(internacion.Id, ct);
            if (primeraEvolucion is { } fechaEvolucion && nuevaFechaMinuto > TruncarAMinutoUtc(fechaEvolucion))
                return InternacionErrors.FechaIngresoPosteriorAEvolucion;

            var primerTratamiento = await tratamientoRepository.ObtenerFechaMasAntiguaAsync(internacion.Id, ct);
            if (primerTratamiento is { } fechaTratamiento && nuevaFechaMinuto > TruncarAMinutoUtc(fechaTratamiento))
                return InternacionErrors.FechaIngresoPosteriorATratamiento;
        }

        var motivosResult = internacion.ReemplazarMotivosInternacion(motivos);
        if (motivosResult.IsError)
            return motivosResult.Errors;

        // Pase o intercambio automático (swap) de cama (RF-49)
        if (command.CamaId != internacion.CamaId)
        {
            var camaDestino = await camaRepository.GetByIdAsync(command.CamaId, ct);
            if (camaDestino is null)
                return CamaErrors.NoEncontrada;

            var camaOrigenId = internacion.CamaId;

            if (camaDestino.EstadoCama.Tipo == EstadoCamaTipo.Disponible)
            {
                var camaOrigen = await camaRepository.GetByIdAsync(camaOrigenId, ct);
                if (camaOrigen is null)
                    return CamaErrors.NoEncontrada;

                var liberarResult = camaOrigen.Liberar();
                if (liberarResult.IsError)
                    return liberarResult.Errors;

                var ocuparResult = camaDestino.Ocupar();
                if (ocuparResult.IsError)
                    return ocuparResult.Errors;

                var cambiarResult = internacion.CambiarCama(camaDestino.Id);
                if (cambiarResult.IsError)
                    return cambiarResult.Errors;
            }
            else if (camaDestino.EstadoCama.Tipo == EstadoCamaTipo.Ocupada)
            {
                if (command.CamaAislamientoId is not null)
                    return InternacionErrors.CamaAislamientoEnSwapNoPermitida;

                var internacionDestino = await internacionRepository.ObtenerActivaPorCamaAsync(camaDestino.Id, ct);
                if (internacionDestino is null)
                    return InternacionErrors.CamaOcupadaSinInternacionActiva;

                var cambiarOrigenResult = internacion.CambiarCama(camaDestino.Id);
                if (cambiarOrigenResult.IsError)
                    return cambiarOrigenResult.Errors;

                var cambiarDestinoResult = internacionDestino.CambiarCama(camaOrigenId);
                if (cambiarDestinoResult.IsError)
                    return cambiarDestinoResult.Errors;

                // En un swap se liberan las camas bloqueadas por aislamiento de ambos pacientes:
                // ya no quedan junto a la cama de cada uno. El personal las vuelve a asignar al modificar.
                var liberarOrigenResult = await LiberarCamaAislamientoAsync(internacion, ct);
                if (liberarOrigenResult.IsError)
                    return liberarOrigenResult.Errors;

                var liberarDestinoResult = await LiberarCamaAislamientoAsync(internacionDestino, ct);
                if (liberarDestinoResult.IsError)
                    return liberarDestinoResult.Errors;
            }
            else
            {
                // EnAislamiento o Deshabilitada: delega a la máquina de estados para devolver el error de dominio.
                var ocuparResult = camaDestino.Ocupar();
                if (ocuparResult.IsError)
                    return ocuparResult.Errors;
            }
        }

        // Cama bloqueada por aislamiento (RF-27).
        // El comando trae el estado deseado: null = la internación no bloquea ninguna cama.
        // Si cambió, se libera la cama anterior y se bloquea la nueva.
        // (si hubo swap, la cama anterior ya se liberó más arriba y esto es null)
        var camaAislamientoActualId = internacion.CamaAislamientoId;
        var camaAislamientoNuevaId = command.CamaAislamientoId;

        Cama? camaAislamientoNueva = null;
        if (camaAislamientoNuevaId is { } nuevaId)
        {
            if (nuevaId == internacion.CamaId)
                return InternacionErrors.CamaAislamientoIgualACamaAsignada;

            // internacion.CamaId ya refleja un posible pase de cama hecho más arriba
            var camaAsignada = await camaRepository.GetByIdAsync(internacion.CamaId, ct);
            if (camaAsignada is null)
                return CamaErrors.NoEncontrada;

            camaAislamientoNueva = await camaRepository.GetByIdAsync(nuevaId, ct);
            if (camaAislamientoNueva is null)
                return CamaErrors.NoEncontrada;

            if (camaAislamientoNueva.Sector != camaAsignada.Sector)
                return InternacionErrors.CamaAislamientoDeOtroSector;
        }

        if (camaAislamientoNuevaId != camaAislamientoActualId)
        {
            // internacion.Modificar ya aplicó el texto de aislamiento elegido por el usuario (o null si lo borró).
            var liberarAnteriorResult = await LiberarCamaAislamientoAsync(
                internacion,
                ct,
                limpiarTextoAislamiento: false);
            if (liberarAnteriorResult.IsError)
                return liberarAnteriorResult.Errors;

            if (camaAislamientoNueva is not null)
            {
                var bloquearResult = camaAislamientoNueva.BloquearPorAislamiento();
                if (bloquearResult.IsError)
                    return bloquearResult.Errors;

                var cambiarAislamientoResult = internacion.CambiarCamaAislamiento(camaAislamientoNuevaId);
                if (cambiarAislamientoResult.IsError)
                    return cambiarAislamientoResult.Errors;
            }
        }

        await unitOfWork.SaveChangesAsync(ct);

        return Result.Success;
    }

    /// <summary>
    /// Desbloquea la cama que la internación tiene bloqueada por aislamiento (si tiene),
    /// la desvincula de la internación y (por defecto) limpia también el texto de aislamiento.
    /// </summary>
    private async Task<ErrorOr<Success>> LiberarCamaAislamientoAsync(
        Internacion internacion,
        CancellationToken ct,
        bool limpiarTextoAislamiento = true)
    {
        if (internacion.CamaAislamientoId is not { } camaAislamientoId)
            return Result.Success;

        var camaAislamiento = await camaRepository.GetByIdAsync(camaAislamientoId, ct);

        // Si alguien ya la desbloqueó (o deshabilitó) a mano, no hay nada que liberar.
        if (camaAislamiento?.EstadoCama.Tipo == EstadoCamaTipo.EnAislamiento)
        {
            var desbloquearResult = camaAislamiento.Desbloquear();
            if (desbloquearResult.IsError)
                return desbloquearResult.Errors;
        }

        return limpiarTextoAislamiento
            ? internacion.LimpiarAislamiento()
            : internacion.CambiarCamaAislamiento(null);
    }

    private static DateTimeOffset TruncarAMinutoUtc(DateTimeOffset valor)
    {
        var utc = valor.ToUniversalTime();
        return new DateTimeOffset(utc.Year, utc.Month, utc.Day, utc.Hour, utc.Minute, 0, TimeSpan.Zero);
    }
}
