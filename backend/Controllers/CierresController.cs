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
    public async Task<IActionResult> GetAll()
    {
        var cierres = await _db.CierresCaja
            .OrderByDescending(c => c.Id)
            .Select(c => new
            {
                c.Id,
                c.FechaCierre,
                c.TotalVentas,
                c.TotalGanancia,
                EfectivoContado = c.MontoEfectivoReportado,
                c.Diferencia
            })
            .ToListAsync();

        return Ok(cierres);
    }

    [HttpGet("turno-actual")]
    public async Task<IActionResult> GetTurnoActual()
    {
        var ventasAbiertas = await _db.Ventas
            .Include(v => v.Detalles)
            .Where(v => v.CierreId == null)
            .ToListAsync();

        var totalVentas = ventasAbiertas.Sum(v => v.Total);
        var gananciaEstimada = ventasAbiertas
            .SelectMany(v => v.Detalles)
            .Sum(d => (d.PrecioUnitarioVenta - d.PrecioUnitarioCosto) * d.Cantidad);

        return Ok(new
        {
            CantidadVentas = ventasAbiertas.Count,
            TotalVentas = totalVentas,
            GananciaEstimada = gananciaEstimada
        });
    }

    [HttpPost]
    public async Task<IActionResult> Ejecutar(CierreRequest request)
    {
        await using var tx = await _db.Database.BeginTransactionAsync();
        try
        {
            var ventasAbiertas = await _db.Ventas
                .Include(v => v.Detalles)
                .Where(v => v.CierreId == null)
                .ToListAsync();

            var totalVentas = ventasAbiertas.Sum(v => v.Total);
            var totalGanancia = ventasAbiertas
                .SelectMany(v => v.Detalles)
                .Sum(d => (d.PrecioUnitarioVenta - d.PrecioUnitarioCosto) * d.Cantidad);

            var cierre = new CierreCaja
            {
                FechaCierre = DateTime.UtcNow,
                TotalVentas = totalVentas,
                TotalGanancia = totalGanancia,
                MontoEfectivoReportado = request.MontoEfectivoReportado,
                Diferencia = request.MontoEfectivoReportado - totalVentas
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
                cierre.TotalVentas,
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