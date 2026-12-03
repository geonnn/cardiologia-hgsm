using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CardiologiaHGSM.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class BajaLogicaCama : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Camas_NumeroCama_Sector",
                table: "Camas");

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "FechaEliminacion",
                table: "Camas",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Camas_NumeroCama_Sector",
                table: "Camas",
                columns: new[] { "NumeroCama", "Sector" },
                unique: true,
                filter: "\"FechaEliminacion\" IS NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Camas_NumeroCama_Sector",
                table: "Camas");

            migrationBuilder.DropColumn(
                name: "FechaEliminacion",
                table: "Camas");

            migrationBuilder.CreateIndex(
                name: "IX_Camas_NumeroCama_Sector",
                table: "Camas",
                columns: new[] { "NumeroCama", "Sector" },
                unique: true);
        }
    }
}
