namespace backend.DTOs;

public record ItemVentaDto(int ProductoId, int Cantidad);
public record VentaRequest(List<ItemVentaDto> Items);
public record CierreRequest(decimal MontoEfectivoReportado);