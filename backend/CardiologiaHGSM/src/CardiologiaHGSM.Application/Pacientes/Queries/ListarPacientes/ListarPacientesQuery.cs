using System.ComponentModel.DataAnnotations;
using CardiologiaHGSM.Domain.Enums;

namespace CardiologiaHGSM.Application.Pacientes.Queries.ListarPacientes;

public sealed record ListarPacientesQuery(
    int Page = 1,
    int PageSize = 10,
    string? Busqueda = null,
    [EnumDataType(typeof(Sexo))] Sexo? Sexo = null,
    Guid? MedicoDeCabeceraId = null,
    int? FactorDeRiesgoId = null,
    int? MotivoInternacionId = null,
    bool? ConInternacionActiva = null,
    DateOnly? FechaCargaDesde = null,
    DateOnly? FechaCargaHasta = null,
    [EnumDataType(typeof(PacienteOrden))] PacienteOrden OrdenarPor = PacienteOrden.Alfabetico,
    bool Descendente = false
);
