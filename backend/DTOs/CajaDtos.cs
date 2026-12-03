namespace backend.DTOs;

public record ItemVentaDto(int ProductoId, int Cantidad);
public record VentaRequest(List<ItemVentaDto> Items, int Computadora);
public record CierreRequest(decimal MontoEfectivoReportado, int Computadora);