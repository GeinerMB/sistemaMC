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

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var ventas = await _db.Ventas
            .OrderByDescending(v => v.Id)
            .Select(v => new
            {
                v.Id,
                v.Total,
                Fecha = v.FechaHora,
                v.CierreId
            })
            .ToListAsync();

        return Ok(ventas);
    }

    [HttpPost]
    public async Task<IActionResult> Registrar(VentaRequest request)
    {
        if (request.Items is null || request.Items.Count == 0)
            return BadRequest(new { message = "La venta no tiene productos." });

        await using var tx = await _db.Database.BeginTransactionAsync();
        try
        {
            var venta = new Venta { FechaHora = DateTime.UtcNow };
            decimal total = 0;

            foreach (var item in request.Items)
            {
                if (item.Cantidad <= 0)
                    return BadRequest(new { message = "Cantidad inválida." });

                var prod = await _db.Productos.FirstOrDefaultAsync(p => p.Id == item.ProductoId);
                if (prod is null)
                    return NotFound(new { message = $"Producto {item.ProductoId} no encontrado." });

                if (prod.Existencia < item.Cantidad)
                    return BadRequest(new { message = $"Stock insuficiente para {prod.Nombre} (disponible: {prod.Existencia})." });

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

            return Ok(new { venta.Id, venta.Total, Fecha = venta.FechaHora });
        }
        catch
        {
            await tx.RollbackAsync();
            throw;
        }
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> EliminarVenta(int id)
    {
        await using var tx = await _db.Database.BeginTransactionAsync();

        try
        {
            var venta = await _db.Ventas
                .Include(v => v.Detalles)
                .FirstOrDefaultAsync(v => v.Id == id);

            if (venta is null)
                return NotFound(new { message = $"No existe la venta #{id}." });

            if (venta.CierreId is not null)
                return BadRequest(new { message = $"La venta #{id} ya pertenece a un cierre y no puede eliminarse." });

            foreach (var detalle in venta.Detalles)
            {
                var producto = await _db.Productos.FindAsync(detalle.ProductoId);
                if (producto is not null)
                {
                    producto.Existencia += detalle.Cantidad;
                }
            }

            _db.DetallesVenta.RemoveRange(venta.Detalles);
            _db.Ventas.Remove(venta);

            await _db.SaveChangesAsync();
            await tx.CommitAsync();

            return NoContent();
        }
        catch
        {
            await tx.RollbackAsync();
            throw;
        }
    }
}