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
    public async Task<IActionResult> GetAbiertas([FromQuery] int computadora)
    {
        if (computadora is not 1 and not 2)
            return BadRequest(new { message = "La computadora debe ser 1 o 2." });

        var ventas = await _db.Ventas
            .Where(v => v.Computadora == computadora && v.CierreId == null)
            .OrderByDescending(v => v.Id)
            .Select(v => new
            {
                v.Id,
                v.Total,
                Fecha = v.FechaHora,
                v.CierreId,
                v.Computadora,
                v.MetodoPago
            })
            .ToListAsync();

        return Ok(ventas);
    }

    [HttpPost]
    public async Task<IActionResult> Registrar(VentaRequest request)
    {
        if (request.Items is null || request.Items.Count == 0)
            return BadRequest(new { message = "La venta no tiene productos." });

        if (request.Computadora is not 1 and not 2)
            return BadRequest(new { message = "La computadora debe ser 1 o 2." });

        if (request.MetodoPago is not ("Efectivo" or "Tarjeta"))
            return BadRequest(new { message = "El método de pago debe ser Efectivo o Tarjeta." });

        await using var tx = await _db.Database.BeginTransactionAsync();
        try
        {
            var venta = new Venta
            {
                FechaHora = DateTime.UtcNow,
                Computadora = request.Computadora,
                MetodoPago = request.MetodoPago
            };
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

            var montoEfectivoRecibido = request.MontoEfectivoRecibido.GetValueOrDefault();
            if (request.MetodoPago == "Efectivo" &&
                (montoEfectivoRecibido <= 0 || montoEfectivoRecibido < total))
            {
                return BadRequest(new
                {
                    message = "El efectivo recibido debe ser mayor que cero e igual o superior al total de la venta."
                });
            }

            venta.Total = total;
            _db.Ventas.Add(venta);
            await _db.SaveChangesAsync();
            await tx.CommitAsync();

            return Ok(new
            {
                venta.Id,
                venta.Total,
                Fecha = venta.FechaHora,
                venta.Computadora,
                venta.MetodoPago
            });
        }
        catch
        {
            await tx.RollbackAsync();
            throw;
        }
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> EliminarVenta(int id, [FromQuery] int computadora)
    {
        if (computadora is not 1 and not 2)
            return BadRequest(new { message = "La computadora debe ser 1 o 2." });

        await using var tx = await _db.Database.BeginTransactionAsync();

        try
        {
            var venta = await _db.Ventas
                .Include(v => v.Detalles)
                .FirstOrDefaultAsync(v => v.Id == id);

            if (venta is null)
                return NotFound(new { message = $"No existe la venta #{id}." });

            if (venta.Computadora != computadora)
                return BadRequest(new { message = $"La venta #{id} pertenece a otra computadora." });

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