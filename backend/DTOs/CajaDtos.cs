namespace backend.DTOs;

public record ItemVentaDto(int ProductoId, int Cantidad);
public record VentaRequest(
    List<ItemVentaDto> Items,
    int Computadora,
    string MetodoPago,
    decimal? MontoEfectivoRecibido);
public record CierreRequest(decimal MontoEfectivoReportado, int Computadora);