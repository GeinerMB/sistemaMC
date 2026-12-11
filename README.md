<div align="center">
  <img src="./frontend/public/mcLogo.jpg" alt="Logo de SistemaMC" width="150" />
  <h1>SistemaMC</h1>
  <p><strong>Punto de venta e inventario desarrollado para una operación real.</strong></p>
  <p>Una aplicación web en producción que ayuda a gestionar ventas, existencias y cierres de caja.</p>

  <p>
    <img src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/ASP.NET%20Core-.NET%208-512bd4?logo=dotnet&logoColor=white" alt="ASP.NET Core .NET 8" />
    <img src="https://img.shields.io/badge/PostgreSQL-Database-4169e1?logo=postgresql&logoColor=white" alt="PostgreSQL" />
    <img src="https://img.shields.io/badge/Deployed-Render%20%2B%20Vercel-46e3b7" alt="Desplegado en Render y Vercel" />
  </p>
</div>

---

## Sobre el proyecto

SistemaMC es una aplicación de punto de venta y control de inventario creada para atender necesidades cotidianas de un negocio. No es solo un prototipo: **está desplegada y actualmente se utiliza en producción**.

El proyecto continúa evolucionando a partir del uso diario y de las necesidades que aparecen en la operación. Para mí, representa una oportunidad de construir software con impacto práctico mientras sigo desarrollando mis habilidades como profesional.

## Funcionalidades

- **Punto de venta:** búsqueda por nombre o código, carrito, cantidades, cálculo de total y vuelto.
- **Medios de pago:** registro de ventas en efectivo o tarjeta; el efectivo recibido debe cubrir el total.
- **Dos cajas independientes:** ventas abiertas y cierres separados por computadora.
- **Cobro combinado con una caja externa:** permite sumar temporalmente un importe externo al total a cobrar y calcular el vuelto. Ese importe no se persiste ni se incluye en la venta de SistemaMC.
- **Inventario:** creación y actualización de productos, precios, costo y existencia; alerta visual de stock reducido.
- **Control de existencias:** descuenta unidades vendidas incluso cuando el inventario llega a cero (mostrando stock negativo y una alerta visual) y restaura el stock al eliminar una venta abierta.
- **Cierres de caja:** resumen de ventas, totales por medio de pago, efectivo contado y diferencia.
- **Historial de cierres:** consulta paginada y filtrada por computadora.
- **Persistencia y despliegue:** PostgreSQL con migraciones de Entity Framework Core al iniciar el backend.

## Tecnologías

| Área | Tecnologías |
| --- | --- |
| Frontend | React 19, Vite, Tailwind CSS |
| Backend | C#, ASP.NET Core Web API, .NET 8 |
| Persistencia | Entity Framework Core, PostgreSQL, Npgsql |
| API | REST, Swagger / OpenAPI en desarrollo |
| Despliegue | Frontend en Vercel y backend en Render |

## Arquitectura

```text
frontend/  Aplicación React: caja, inventario e historial de cierres
backend/   API REST ASP.NET Core, modelos, acceso a datos y migraciones
```

El frontend consume la API mediante `VITE_API_URL`. El backend conecta con PostgreSQL usando `DATABASE_URL` o `ConnectionStrings:DefaultConnection`. Al iniciar, aplica las migraciones pendientes de Entity Framework Core.

## Ejecución local

### Requisitos

- Node.js y npm
- .NET SDK 8
- Una instancia de PostgreSQL

### 1. Configurar la conexión a la base de datos

Configura `DATABASE_URL` con la URL de tu instancia PostgreSQL, o define `ConnectionStrings:DefaultConnection` mediante la configuración de ASP.NET Core. No agregues credenciales al repositorio.

### 2. Iniciar el backend

Desde la raíz del repositorio:

```bash
dotnet run --project backend/backend.csproj
```

En el perfil HTTP de desarrollo, la API se sirve en `http://localhost:5230`. Swagger está habilitado en el entorno de desarrollo y el endpoint de salud es `/health`.

### 3. Configurar e iniciar el frontend

Desde la carpeta `frontend`, crea un archivo `.env` con la dirección de la API:

```env
VITE_API_URL=http://localhost:5230
```

Luego instala dependencias e inicia Vite:

```bash
npm install
npm run dev
```

## Verificaciones disponibles

Desde `frontend/`:

```bash
npm run lint
npm run build
```

Para compilar el backend desde la raíz:

```bash
dotnet build backend/backend.csproj
```

## En producción

El frontend está desplegado en **Vercel** y el backend en **Render**. El backend necesita acceso a PostgreSQL mediante su variable de conexión; al arrancar, aplica las migraciones pendientes. Para usar la aplicación desplegada, el frontend debe apuntar a la URL pública de la API mediante `VITE_API_URL`.

## En evolución

SistemaMC se desarrolla de manera incremental: las mejoras parten de situaciones reales de uso y buscan que los flujos de caja e inventario sean claros y confiables. La documentación y las funcionalidades se irán actualizando junto con el proyecto.

**Actualmente estoy buscando mi primera pasantía en desarrollo de software**, donde pueda aportar, aprender de un equipo y seguir creciendo con experiencia práctica.
