namespace CardiologiaHGSM.Application.Camas.Commands.CambiarEstadoCama;

// Transiciones de estado que se pueden hacer manualmente sobre una cama (RF-28 a RF-30).
// Ocupar/Liberar/BloquearPorAislamiento dependen de una internación y tienen comandos propios.
public enum AccionEstadoCama
{
    Desbloquear,
    Deshabilitar,
    Habilitar
}
