using CardiologiaHGSM.Domain.Internaciones;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace CardiologiaHGSM.WebApi.Middleware;

/// <summary>
/// Traduce violaciones de restricción única de PostgreSQL (SQLSTATE 23505) a 409 Conflict
/// en formato ProblemDetails (RFC 7807) ante condiciones de carrera concurrentes.
/// </summary>
public sealed class UniqueConstraintExceptionHandler(
    IProblemDetailsService problemDetailsService,
    ILogger<UniqueConstraintExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        if (exception is not DbUpdateException
            {
                InnerException: PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } pgException
            })
        {
            return false;
        }

        logger.LogWarning(
            exception,
            "Conflicto de restricción única ({Constraint}) en {Method} {Path}",
            pgException.ConstraintName,
            httpContext.Request.Method,
            httpContext.Request.Path);

        var (code, title) = pgException.ConstraintName switch
        {
            "IX_Internaciones_PacienteId_FechaInternacion" => (
                InternacionErrors.FechaInternacionDuplicada.Code,
                InternacionErrors.FechaInternacionDuplicada.Description),
            "IX_Internaciones_PacienteId_Activa" => (
                InternacionErrors.PacienteYaInternado.Code,
                InternacionErrors.PacienteYaInternado.Description),
            "IX_Internaciones_CamaAislamientoId_Activa" => (
                "Internacion.CamaAislamientoYaBloqueada",
                "La cama de aislamiento seleccionada ya se encuentra bloqueada por otra internación."),
            _ => (
                "Registro.Duplicado",
                "Ya existe un registro con los mismos datos únicos. Verificá los valores e intentá nuevamente.")
        };

        httpContext.Response.StatusCode = StatusCodes.Status409Conflict;

        var problem = new ProblemDetails
        {
            Status = StatusCodes.Status409Conflict,
            Title = title,
            Type = "https://tools.ietf.org/html/rfc9110#section-15.5.10"
        };
        problem.Extensions["code"] = code;

        var escrito = await problemDetailsService.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            Exception = exception,
            ProblemDetails = problem
        });

        if (!escrito)
            await httpContext.Response.WriteAsJsonAsync(problem, cancellationToken);

        return true;
    }
}
