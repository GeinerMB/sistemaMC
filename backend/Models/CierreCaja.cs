namespace backend.Models;

public class CierreCaja
{
    public int Id { get; set; }
    public DateTime FechaCierre { get; set; } = DateTime.UtcNow;
    public decimal TotalVentas { get; set; }
    public decimal TotalGanancia { get; set; }
    public decimal MontoEfectivoReportado { get; set; }
    public decimal Diferencia { get; set; }
}