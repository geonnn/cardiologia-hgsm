namespace CardiologiaHGSM.Infrastructure.Persistence;

internal static class PostgresCollations
{
    // La base usa la collation de libc de Alpine (musl), que ordena por bytes ("Álvarez" quedaría después de "Zapata").
    // Para el orden alfabético se usa la collation ICU de español.
    public const string Espanol = "es-x-icu";
}
