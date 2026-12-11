namespace CardiologiaHGSM.Domain.Internaciones;

public class Evolucion
{
    public Guid Id { get; private set; }
    public Guid InternacionId { get; private set; }
    public Internacion Internacion { get; private set; } = null!;
    public string Detalle { get; private set; } = null!;
    public DateTimeOffset Fecha { get; private set; }

    private Evolucion() { }

    public static ErrorOr<Evolucion> Crear(
        Guid internacionId,
        string detalle,
        DateTimeOffset fecha,
        DateTimeOffset? ahora = null,
        DateTimeOffset? fechaIngreso = null)
    {
        var referencia = (ahora ?? DateTimeOffset.UtcNow).ToUniversalTime();
        var fechaUtc = fecha.ToUniversalTime();
        var errores = ValidarDatos(detalle, fechaUtc, referencia, fechaIngreso?.ToUniversalTime());
        if (errores.Count > 0)
            return errores;

        return new Evolucion
        {
            Id = Guid.CreateVersion7(),
            InternacionId = internacionId,
            Detalle = detalle.Trim(),
            Fecha = fechaUtc
        };
    }

    public ErrorOr<Success> Modificar(
        string detalle,
        DateTimeOffset? fecha = null,
        DateTimeOffset? ahora = null,
        DateTimeOffset? fechaIngreso = null)
    {
        var referencia = (ahora ?? DateTimeOffset.UtcNow).ToUniversalTime();
        var fechaUtc = fecha?.ToUniversalTime();
        var errores = ValidarDatos(detalle, fechaUtc, referencia, fechaIngreso?.ToUniversalTime());
        if (errores.Count > 0)
            return errores;

        Detalle = detalle.Trim();
        if (fechaUtc.HasValue)
            Fecha = fechaUtc.Value;

        return Result.Success;
    }

    private static List<Error> ValidarDatos(
        string detalle,
        DateTimeOffset? fecha,
        DateTimeOffset ahora,
        DateTimeOffset? fechaIngreso)
    {
        var errores = new List<Error>();

        if (ValidarDetalle(detalle) is { } errorDetalle)
            errores.Add(errorDetalle);

        if (fecha.HasValue && ValidarFecha(fecha.Value, ahora, fechaIngreso) is { } errorFecha)
            errores.Add(errorFecha);

        return errores;
    }

    private static Error? ValidarDetalle(string? detalle) =>
        string.IsNullOrWhiteSpace(detalle) ? InternacionErrors.EvolucionDetalleRequerido : null;

    private static Error? ValidarFecha(DateTimeOffset fecha, DateTimeOffset ahora, DateTimeOffset? fechaIngreso)
    {
        if (fecha > ahora)
            return InternacionErrors.EvolucionFechaFutura;

        if (fechaIngreso is { } ingreso && TruncarAMinuto(fecha) < TruncarAMinuto(ingreso))
            return InternacionErrors.EvolucionFechaAnteriorAIngreso;

        return null;
    }

    private static DateTimeOffset TruncarAMinuto(DateTimeOffset valor) =>
        new(valor.Year, valor.Month, valor.Day, valor.Hour, valor.Minute, 0, valor.Offset);
}
