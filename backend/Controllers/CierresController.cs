using backend.Data;
using backend.DTOs;
using backend.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CierresController : ControllerBase
{
    private readonly AppDbContext _db;

    public CierresController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] int computadora)
    {
        if (computadora is not 1 and not 2)
            return BadRequest(new { message = "La computadora debe ser 1 o 2." });

        var cierres = await _db.CierresCaja
            .Where(c => c.Computadora == computadora)
            .OrderByDescending(c => c.Id)
            .Select(c => new
            {
                c.Id,
                c.FechaCierre,
                c.Computadora,
                c.TotalVentas,
                c.TotalEfectivo,
                c.TotalTarjeta,
                c.TotalGanancia,
                EfectivoContado = c.MontoEfectivoReportado,
                c.Diferencia
            })
            .ToListAsync();

        return Ok(cierres);
    }

    [HttpGet("turno-actual")]
    public async Task<IActionResult> GetTurnoActual([FromQuery] int computadora)
    {
        if (computadora is not 1 and not 2)
            return BadRequest(new { message = "La computadora debe ser 1 o 2." });

        var ventasAbiertas = await _db.Ventas
            .Include(v => v.Detalles)
            .Where(v => v.Computadora == computadora && v.CierreId == null)
            .ToListAsync();

        var totalVentas = ventasAbiertas.Sum(v => v.Total);
        var totalEfectivo = ventasAbiertas
            .Where(v => v.MetodoPago == "Efectivo")
            .Sum(v => v.Total);
        var totalTarjeta = ventasAbiertas
            .Where(v => v.MetodoPago == "Tarjeta")
            .Sum(v => v.Total);
        var gananciaEstimada = ventasAbiertas
            .SelectMany(v => v.Detalles)
            .Sum(d => (d.PrecioUnitarioVenta - d.PrecioUnitarioCosto) * d.Cantidad);

        return Ok(new
        {
            CantidadVentas = ventasAbiertas.Count,
            TotalVentas = totalVentas,
            TotalEfectivo = totalEfectivo,
            TotalTarjeta = totalTarjeta,
            GananciaEstimada = gananciaEstimada
        });
    }

    [HttpPost]
    public async Task<IActionResult> Ejecutar(CierreRequest request)
    {
        if (request.Computadora is not 1 and not 2)
            return BadRequest(new { message = "La computadora debe ser 1 o 2." });

        await using var tx = await _db.Database.BeginTransactionAsync();
        try
        {
            var ventasAbiertas = await _db.Ventas
                .Include(v => v.Detalles)
                .Where(v => v.Computadora == request.Computadora && v.CierreId == null)
                .ToListAsync();

            var totalVentas = ventasAbiertas.Sum(v => v.Total);
            var totalEfectivo = ventasAbiertas
                .Where(v => v.MetodoPago == "Efectivo")
                .Sum(v => v.Total);
            var totalTarjeta = ventasAbiertas
                .Where(v => v.MetodoPago == "Tarjeta")
                .Sum(v => v.Total);
            var totalGanancia = ventasAbiertas
                .SelectMany(v => v.Detalles)
                .Sum(d => (d.PrecioUnitarioVenta - d.PrecioUnitarioCosto) * d.Cantidad);

            var cierre = new CierreCaja
            {
                FechaCierre = DateTime.UtcNow,
                Computadora = request.Computadora,
                TotalVentas = totalVentas,
                TotalEfectivo = totalEfectivo,
                TotalTarjeta = totalTarjeta,
                TotalGanancia = totalGanancia,
                MontoEfectivoReportado = request.MontoEfectivoReportado,
                Diferencia = request.MontoEfectivoReportado - totalEfectivo
            };

            _db.CierresCaja.Add(cierre);
            await _db.SaveChangesAsync();

            foreach (var v in ventasAbiertas)
                v.CierreId = cierre.Id;

            await _db.SaveChangesAsync();
            await tx.CommitAsync();

            return Ok(new
            {
                cierre.Id,
                cierre.FechaCierre,
                cierre.Computadora,
                cierre.TotalVentas,
                cierre.TotalEfectivo,
                cierre.TotalTarjeta,
                cierre.TotalGanancia,
                EfectivoContado = cierre.MontoEfectivoReportado,
                cierre.Diferencia
            });
        }
        catch
        {
            await tx.RollbackAsync();
            throw;
        }
    }
}