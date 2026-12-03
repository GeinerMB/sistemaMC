using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace backend.Migrations
{
    /// <inheritdoc />
    public partial class RegistrarMetodoPago : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "TotalEfectivo",
                table: "CierresCaja",
                type: "numeric",
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<decimal>(
                name: "TotalTarjeta",
                table: "CierresCaja",
                type: "numeric",
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<string>(
                name: "MetodoPago",
                table: "Ventas",
                type: "text",
                nullable: false,
                defaultValue: "Efectivo");

            migrationBuilder.Sql(
                """UPDATE "CierresCaja" SET "TotalEfectivo" = "TotalVentas";""");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "TotalEfectivo",
                table: "CierresCaja");

            migrationBuilder.DropColumn(
                name: "TotalTarjeta",
                table: "CierresCaja");

            migrationBuilder.DropColumn(
                name: "MetodoPago",
                table: "Ventas");
        }
    }
}
