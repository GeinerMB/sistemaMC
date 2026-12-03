using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Producto> Productos => Set<Producto>();
    public DbSet<Venta> Ventas => Set<Venta>();
    public DbSet<DetalleVenta> DetallesVenta => Set<DetalleVenta>();
    public DbSet<CierreCaja> CierresCaja => Set<CierreCaja>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Producto>()
            .HasIndex(p => p.Codigo)
            .IsUnique();

        modelBuilder.Entity<Venta>()
            .Property(v => v.Computadora)
            .HasDefaultValue(1);

        modelBuilder.Entity<CierreCaja>()
            .Property(c => c.Computadora)
            .HasDefaultValue(1);

        modelBuilder.Entity<Venta>()
            .Property(v => v.MetodoPago)
            .HasDefaultValue("Efectivo");

        modelBuilder.Entity<CierreCaja>()
            .Property(c => c.TotalEfectivo)
            .HasDefaultValue(0m);

        modelBuilder.Entity<CierreCaja>()
            .Property(c => c.TotalTarjeta)
            .HasDefaultValue(0m);
    }
}