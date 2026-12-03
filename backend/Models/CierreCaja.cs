namespace backend.Models;

public class CierreCaja
{
    public int Id { get; set; }
    public DateTime FechaCierre { get; set; } = DateTime.UtcNow;
    public int Computadora { get; set; } = 1;
    public decimal TotalVentas { get; set; }
    public decimal TotalEfectivo { get; set; }
    public decimal TotalTarjeta { get; set; }
    public decimal TotalGanancia { get; set; }
    public decimal MontoEfectivoReportado { get; set; }
    public decimal Diferencia { get; set; }
}