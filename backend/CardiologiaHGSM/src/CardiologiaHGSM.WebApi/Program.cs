using System.Text.Json.Serialization;
using CardiologiaHGSM.Application.Common;
using CardiologiaHGSM.Infrastructure.Common;
using CardiologiaHGSM.Infrastructure.Identity;
using CardiologiaHGSM.WebApi.Common;
using CardiologiaHGSM.WebApi.Cli;
using CardiologiaHGSM.WebApi.Health;
using CardiologiaHGSM.WebApi.Middleware;
using Microsoft.AspNetCore.HttpOverrides;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(CliCommands.StripFromArgs(args));

// Add services to the container.

// MVC JsonOptions (runtime de Controllers) y Http JsonOptions (esquema OpenAPI / Scalar)
builder.Services.AddControllers()
    .AddJsonOptions(options =>
        options.JsonSerializerOptions.Converters.Add(
            new JsonStringEnumConverter(allowIntegerValues: false)
        ));

builder.Services.ConfigureHttpJsonOptions(options =>
{
    options.SerializerOptions.Converters.Add(
        new JsonStringEnumConverter(allowIntegerValues: false));

    options.SerializerOptions.NumberHandling =
        JsonNumberHandling.Strict;
});

builder.Services.AddInfrastructure(builder.Configuration);
builder.Services.AddApplication();
builder.Services.AddAutenticacion();
builder.Services.AddCorsConfigurable(builder.Configuration);
builder.Services.AddApiHealthChecks();
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<ConcurrencyExceptionHandler>();
builder.Services.AddExceptionHandler<UniqueConstraintExceptionHandler>();
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    // Permite respetar encabezados reenviados cuando la API corre detrás de cualquier proxy inverso.
    options.KnownIPNetworks.Clear();
    options.KnownProxies.Clear();
});

// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

var app = builder.Build();

if (await app.TryRunCliCommandsAsync(args))
    return;

// roles del sistema + administrador inicial (Seed:Admin)
await app.Services.SeedIdentidadAsync();

app.UseForwardedHeaders();
app.UseExceptionHandler();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi().AllowAnonymous();
    app.MapScalarApiReference().AllowAnonymous();
}

// La terminación TLS y la redirección HTTP -> HTTPS quedan a cargo del proxy inverso en producción.
app.UseCors();

app.UseAuthentication();
app.UseAuthorization();

app.MapApiHealthChecks();
app.MapControllers();

app.Run();
