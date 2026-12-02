using backend.Data;
using backend.DTOs;
using backend.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class VentasController : ControllerBase
{
    private readonly AppDbContext _db;

    public VentasController(AppDbContext db) => _db = db;

    [HttpPost]
    public async Task<IActionResult> Registrar(VentaRequest request)
    {
        if (request.Items is null || request.Items.Count == 0)
            return BadRequest("La venta no tiene productos.");

        await using var tx = await _db.Database.BeginTransactionAsync();
        try
        {
            var venta = new Venta { FechaHora = DateTime.UtcNow };
            decimal total = 0;

            foreach (var item in request.Items)
            {
                if (item.Cantidad <= 0)
                    return BadRequest("Cantidad inválida.");

                var prod = await _db.Productos.FirstOrDefaultAsync(p => p.Id == item.ProductoId);
                if (prod is null)
                    return NotFound($"Producto {item.ProductoId} no encontrado.");

                if (prod.Existencia < item.Cantidad)
                    return BadRequest($"Stock insuficiente para {prod.Nombre} (disponible: {prod.Existencia}).");

                prod.Existencia -= item.Cantidad;
                total += prod.PrecioVenta * item.Cantidad;

                venta.Detalles.Add(new DetalleVenta
                {
                    ProductoId = prod.Id,
                    Cantidad = item.Cantidad,
                    PrecioUnitarioVenta = prod.PrecioVenta,
                    PrecioUnitarioCosto = prod.PrecioCosto
                });
            }

            venta.Total = total;
            _db.Ventas.Add(venta);
            await _db.SaveChangesAsync();
            await tx.CommitAsync();

            return Ok(new { venta.Id, venta.Total, venta.FechaHora });
        }
        catch
        {
            await tx.RollbackAsync();
            throw;
        }
    }
}