namespace CardiologiaHGSM.Domain.Common;

/// <summary>Reglas compartidas para nombres y apellidos de personas (pacientes y contactos).</summary>
internal static class NombrePersona
{
    // Letras (incluye tildes y ñ), espacios, apóstrofes y guiones: "María José", "O'Connor", "Pérez-Gómez".
    public static bool EsValido(string valor) =>
        valor.All(c => char.IsLetter(c) || c == ' ' || c == '\'' || c == '-');
}