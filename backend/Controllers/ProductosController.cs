using backend.Data;
using backend.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ProductosController : ControllerBase
{
    private readonly AppDbContext _db;

    public ProductosController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<List<Producto>>> GetAll()
    {
        return await _db.Productos.OrderBy(p => p.Id).ToListAsync();
    }

    [HttpPost]
    public async Task<ActionResult<Producto>> Upsert(Producto input)
    {
        var existing = await _db.Productos.FirstOrDefaultAsync(p => p.Codigo == input.Codigo);
        if (existing is null)
        {
            _db.Productos.Add(input);
            await _db.SaveChangesAsync();
            return Ok(input);
        }

        existing.Nombre = input.Nombre;
        existing.PrecioCosto = input.PrecioCosto;
        existing.PrecioVenta = input.PrecioVenta;
        existing.Existencia = input.Existencia;
        await _db.SaveChangesAsync();
        return Ok(existing);
    }
}