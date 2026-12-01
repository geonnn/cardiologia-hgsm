using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CardiologiaHGSM.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class IndiceUnicoCamaAislamientoActiva : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Saneamiento de internaciones activas que quedaron vinculadas a camas ya desbloqueadas manualmente.
            migrationBuilder.Sql("""
                UPDATE "Internaciones" i
                SET "CamaAislamientoId" = NULL,
                    "Aislamiento" = NULL
                FROM "Camas" c
                WHERE i."CamaAislamientoId" = c."Id"
                  AND i."FechaFin" IS NULL
                  AND c."Estado" <> 'EnAislamiento';
                """);

            // Si hubiese más de una internación activa apuntando a la misma cama en aislamiento,
            // se conserva la más reciente y se limpia el aislamiento en las anteriores antes de crear el índice único.
            migrationBuilder.Sql("""
                WITH duplicadas AS (
                    SELECT "Id",
                           ROW_NUMBER() OVER (
                               PARTITION BY "CamaAislamientoId"
                               ORDER BY "FechaInternacion" DESC, "Id" DESC
                           ) AS rn
                    FROM "Internaciones"
                    WHERE "FechaFin" IS NULL
                      AND "CamaAislamientoId" IS NOT NULL
                )
                UPDATE "Internaciones" i
                SET "CamaAislamientoId" = NULL,
                    "Aislamiento" = NULL
                FROM duplicadas d
                WHERE i."Id" = d."Id"
                  AND d.rn > 1;
                """);

            migrationBuilder.DropIndex(
                name: "IX_Internaciones_CamaAislamientoId",
                table: "Internaciones");

            migrationBuilder.CreateIndex(
                name: "IX_Internaciones_CamaAislamientoId_Activa",
                table: "Internaciones",
                column: "CamaAislamientoId",
                unique: true,
                filter: "\"FechaFin\" IS NULL AND \"CamaAislamientoId\" IS NOT NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Internaciones_CamaAislamientoId_Activa",
                table: "Internaciones");

            migrationBuilder.CreateIndex(
                name: "IX_Internaciones_CamaAislamientoId",
                table: "Internaciones",
                column: "CamaAislamientoId");
        }
    }
}
