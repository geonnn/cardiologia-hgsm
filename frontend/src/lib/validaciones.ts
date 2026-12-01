/** Letras (con tildes y ñ), espacios, apóstrofes y guiones. Alineado con NombrePersona del dominio. */
export const REGEX_NOMBRE_PERSONA = /^[\p{L} '-]+$/u
export const MENSAJE_NOMBRE_INVALIDO = 'Solo se permiten letras, espacios, apóstrofes y guiones.'