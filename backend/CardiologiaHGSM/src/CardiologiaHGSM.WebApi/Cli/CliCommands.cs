using CardiologiaHGSM.Infrastructure.Extensions;

namespace CardiologiaHGSM.WebApi.Cli;

public static class CliCommands
{
    private sealed record CliCommand(string Flag, bool DevelopmentOnly, Func<WebApplication, Task> Action);

    // El orden permite migrar y cargar la demo en una misma ejecución.
    private static readonly CliCommand[] Commands =
    [
        new("--migrate", DevelopmentOnly: false, app => app.Services.ApplyMigrationsAsync()),
        new("--seed-demo", DevelopmentOnly: true, app => app.Services.ApplyDemoSeedAsync()),
    ];

    private static readonly HashSet<string> KnownFlags =
        Commands.Select(c => c.Flag).ToHashSet(StringComparer.Ordinal);

    public static string[] StripFromArgs(string[] args) =>
        args.Where(a => !KnownFlags.Contains(a)).ToArray();

    public static async Task<bool> TryRunCliCommandsAsync(this WebApplication app, string[] args)
    {
        var selected = Commands
            .Where(c => args.Contains(c.Flag, StringComparer.Ordinal))
            .ToArray();

        if (selected.Length == 0)
            return false;

        foreach (var command in selected)
        {
            if (command.DevelopmentOnly && !app.Environment.IsDevelopment())
            {
                throw new InvalidOperationException(
                    $"El comando '{command.Flag}' solo está habilitado en entorno Development (entorno actual: '{app.Environment.EnvironmentName}').");
            }
        }

        foreach (var command in selected)
            await command.Action(app);

        return true;
    }
}
