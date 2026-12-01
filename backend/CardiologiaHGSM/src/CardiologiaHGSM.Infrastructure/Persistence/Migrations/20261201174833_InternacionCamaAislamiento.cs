using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CardiologiaHGSM.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class InternacionCamaAislamiento : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "CamaAislamientoId",
                table: "Internaciones",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Internaciones_CamaAislamientoId",
                table: "Internaciones",
                column: "CamaAislamientoId");

            migrationBuilder.AddForeignKey(
                name: "FK_Internaciones_Camas_CamaAislamientoId",
                table: "Internaciones",
                column: "CamaAislamientoId",
                principalTable: "Camas",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Internaciones_Camas_CamaAislamientoId",
                table: "Internaciones");

            migrationBuilder.DropIndex(
                name: "IX_Internaciones_CamaAislamientoId",
                table: "Internaciones");

            migrationBuilder.DropColumn(
                name: "CamaAislamientoId",
                table: "Internaciones");
        }
    }
}
