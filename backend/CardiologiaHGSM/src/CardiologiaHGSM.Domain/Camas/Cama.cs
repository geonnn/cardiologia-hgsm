using CardiologiaHGSM.Domain.Camas.EstadoCama;
using CardiologiaHGSM.Domain.Enums;

namespace CardiologiaHGSM.Domain.Camas;

public class Cama
{
    public const int MaxNumeroCama = 99999;

    public Guid Id { get; private set; }
    public int NumeroCama { get; private set; }
    public IEstadoCama EstadoCama { get; internal set; } = new DisponibleState();
    public Manejo Sector { get; private set; }
    public DateTimeOffset? FechaEliminacion { get; private set; }

    public bool EstaEliminada => this.FechaEliminacion is not null;

    private Cama() { }

    public static ErrorOr<Cama> Crear(int numeroCama, Manejo manejo)
    {
        if (ValidarNumeroCama(numeroCama) is { } errorNumero)
            return errorNumero;

        return new Cama
        {
            Id = Guid.CreateVersion7(),
            NumeroCama = numeroCama,
            EstadoCama = new DisponibleState(),
            Sector = manejo
        };
    }

    public ErrorOr<Success> Ocupar() => EjecutarSiVigente(() => this.EstadoCama.Ocupar(this));
    public ErrorOr<Success> Liberar() => EjecutarSiVigente(() => this.EstadoCama.Liberar(this));
    public ErrorOr<Success> BloquearPorAislamiento() => EjecutarSiVigente(() => this.EstadoCama.BloquearPorAislamiento(this));
    public ErrorOr<Success> Desbloquear() => EjecutarSiVigente(() => this.EstadoCama.Desbloquear(this));
    public ErrorOr<Success> Deshabilitar() => EjecutarSiVigente(() => this.EstadoCama.Deshabilitar(this));
    public ErrorOr<Success> Habilitar() => EjecutarSiVigente(() => this.EstadoCama.Habilitar(this));

    public ErrorOr<Success> Eliminar(DateTimeOffset? ahora = null)
    {
        if (this.EstaEliminada)
            return CamaErrors.YaEliminada;

        var validacion = this.EstadoCama.ValidarEliminacion();
        if (validacion.IsError)
            return validacion.Errors;

        this.FechaEliminacion = (ahora ?? DateTimeOffset.UtcNow).ToUniversalTime();
        return Result.Success;
    }

    private ErrorOr<Success> EjecutarSiVigente(Func<ErrorOr<Success>> transicion) =>
        this.EstaEliminada ? CamaErrors.YaEliminada : transicion();

    private static Error? ValidarNumeroCama(int numeroCama) =>
        numeroCama <= 0 || numeroCama > MaxNumeroCama ? CamaErrors.NumeroInvalido : null;
}
