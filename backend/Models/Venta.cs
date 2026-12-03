namespace backend.Models;

public class Venta
{
    public int Id { get; set; }
    public DateTime FechaHora { get; set; } = DateTime.UtcNow;
    public decimal Total { get; set; }
    public int Computadora { get; set; } = 1;
    public string MetodoPago { get; set; } = "Efectivo";
    public int? CierreId { get; set; }
    public CierreCaja? Cierre { get; set; }
    public List<DetalleVenta> Detalles { get; set; } = new();
}