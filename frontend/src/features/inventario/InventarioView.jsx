import { useMemo, useState } from 'react';
import { productosApi } from '../../api/productosApi';

const FORM_INICIAL = {
    codigo: '',
    nombre: '',
    precioCosto: '',
    precioVenta: '',
    existencia: '',
};

export function InventarioView({ productos, onProductoGuardado, onNotify }) {
    const [form, setForm] = useState(FORM_INICIAL);
    const [filtro, setFiltro] = useState('');
    const [guardando, setGuardando] = useState(false);

    const productosFiltrados = useMemo(() => {
        const q = filtro.trim().toLowerCase();
        if (!q) return productos;
        return productos.filter(
            (p) =>
                p.codigo.toLowerCase().includes(q) ||
                p.nombre.toLowerCase().includes(q)
        );
    }, [productos, filtro]);

    const costoNum = Number(form.precioCosto) || 0;
    const ventaNum = Number(form.precioVenta) || 0;
    const gananciaUnitaria = ventaNum - costoNum;

    const seleccionarParaEditar = (prod) => {
        setForm({
            codigo: prod.codigo,
            nombre: prod.nombre,
            precioCosto: String(prod.precioCosto ?? ''),
            precioVenta: String(prod.precioVenta ?? ''),
            existencia: String(prod.existencia ?? ''),
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const codigoLimpio = form.codigo.trim();
        const nombreLimpio = form.nombre.trim();

        if (!codigoLimpio || !nombreLimpio) {
            onNotify?.('Completa el código y el nombre del producto.', 'error');
            return;
        }

        if (ventaNum <= 0) {
            onNotify?.('El precio de venta debe ser mayor a 0.', 'error');
            return;
        }

        setGuardando(true);
        try {
            await productosApi.upsert({
                codigo: codigoLimpio,
                nombre: nombreLimpio,
                precioCosto: Math.max(0, costoNum),
                precioVenta: ventaNum,
                existencia: Math.max(0, parseInt(form.existencia, 10) || 0),
            });
            onNotify?.(`Producto "${nombreLimpio}" guardado en inventario.`, 'success');
            setForm(FORM_INICIAL);
            await onProductoGuardado?.();
        } catch (err) {
            onNotify?.(err.message || 'No se pudo guardar el producto.', 'error');
        } finally {
            setGuardando(false);
        }
    };

    return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Formulario de alta / actualización */}
            <form
                onSubmit={handleSubmit}
                className="space-y-4 rounded-2xl border border-blue-400/70 bg-blue-200/80 p-5 lg:col-span-5"
            >
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-lg font-bold text-blue-950">Gestionar producto</h2>
                        <p className="text-xs text-blue-900/85">
                            Si el código ya existe, actualiza sus datos y existencia
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setForm(FORM_INICIAL)}
                        className="rounded-lg border border-blue-400/80 bg-blue-100/90 px-2.5 py-1 text-xs font-bold text-blue-950 hover:bg-yellow-100/90"
                    >
                        Limpiar
                    </button>
                </div>

                <div className="rounded-xl border border-yellow-500/80 bg-yellow-100/90 p-3">
                    <label
                        htmlFor="inv-codigo"
                        className="mb-1.5 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-blue-950"
                    >
                        <span className="rounded-md bg-blue-800 px-2 py-0.5 text-yellow-200">
                            Código
                        </span>
                        <span className="font-medium normal-case tracking-normal text-blue-900/85">
                            Identificador único
                        </span>
                    </label>
                    <input
                        id="inv-codigo"
                        type="text"
                        value={form.codigo}
                        onChange={(e) => setForm((f) => ({ ...f, codigo: e.target.value }))}
                        placeholder="Ej. Bre, Cho o código de barras"
                        className="w-full rounded-lg border border-blue-400/80 bg-blue-50/90 px-3 py-2 text-sm font-semibold text-blue-950 placeholder-blue-800/60 focus:border-blue-800 focus:bg-blue-50 focus:outline-none"
                    />
                </div>

                <div>
                    <label
                        htmlFor="inv-nombre"
                        className="mb-1 block text-xs font-bold uppercase tracking-wide text-blue-950"
                    >
                        Nombre del producto
                    </label>
                    <input
                        id="inv-nombre"
                        type="text"
                        value={form.nombre}
                        onChange={(e) => setForm((f) => ({ ...f, nombre: e.target.value }))}
                        placeholder="Ej. Brenessa"
                        className="w-full rounded-xl border border-blue-400/80 bg-blue-50/90 px-3.5 py-2 text-sm font-semibold text-blue-950 placeholder-blue-800/60 focus:border-blue-800 focus:bg-blue-50 focus:outline-none"
                    />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                        <label
                            htmlFor="inv-costo"
                            className="mb-1 block text-xs font-bold uppercase tracking-wide text-blue-950"
                        >
                            Precio costo
                        </label>
                        <input
                            id="inv-costo"
                            type="number"
                            min="0"
                            step="any"
                            value={form.precioCosto}
                            onWheel={(e) => e.currentTarget.blur()}
                            onChange={(e) => setForm((f) => ({ ...f, precioCosto: e.target.value }))}
                            placeholder="0"
                            className="no-spinner w-full rounded-xl border border-blue-400/80 bg-blue-50/90 px-3 py-2 text-sm font-bold text-blue-950 placeholder-blue-800/60 tabular-nums-pos focus:border-blue-800 focus:bg-blue-50 focus:outline-none"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="inv-venta"
                            className="mb-1 block text-xs font-bold uppercase tracking-wide text-blue-950"
                        >
                            Precio venta
                        </label>
                        <input
                            id="inv-venta"
                            type="number"
                            min="0"
                            step="any"
                            value={form.precioVenta}
                            onWheel={(e) => e.currentTarget.blur()}
                            onChange={(e) => setForm((f) => ({ ...f, precioVenta: e.target.value }))}
                            placeholder="0"
                            className="no-spinner w-full rounded-xl border border-blue-400/80 bg-blue-50/90 px-3 py-2 text-sm font-bold text-blue-950 placeholder-blue-800/60 tabular-nums-pos focus:border-blue-800 focus:bg-blue-50 focus:outline-none"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
                    <div>
                        <label
                            htmlFor="inv-existencia"
                            className="mb-1 block text-xs font-bold uppercase tracking-wide text-blue-950"
                        >
                            Existencia (stock)
                        </label>
                        <input
                            id="inv-existencia"
                            type="number"
                            min="0"
                            step="1"
                            value={form.existencia}
                            onWheel={(e) => e.currentTarget.blur()}
                            onChange={(e) => setForm((f) => ({ ...f, existencia: e.target.value }))}
                            placeholder="0"
                            className="no-spinner w-full rounded-xl border border-blue-400/80 bg-blue-50/90 px-3 py-2 text-sm font-bold text-blue-950 placeholder-blue-800/60 tabular-nums-pos focus:border-blue-800 focus:bg-blue-50 focus:outline-none"
                        />
                    </div>

                    <div
                        className={`rounded-xl border px-3 py-2 tabular-nums-pos ${gananciaUnitaria < 0
                            ? 'border-orange-400/85 bg-orange-200/90 text-orange-950'
                            : 'border-yellow-500/80 bg-yellow-100/90 text-blue-950'
                            }`}
                    >
                        <span className="block text-[10px] font-bold uppercase tracking-wider opacity-80">
                            Margen unitario
                        </span>
                        <span className="text-base font-extrabold">
                            ₡{gananciaUnitaria.toLocaleString()}
                        </span>
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={guardando}
                    className="w-full rounded-xl bg-blue-800 py-3 text-sm font-extrabold text-yellow-200 transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {guardando ? 'Guardando...' : 'Guardar producto'}
                </button>
            </form>

            {/* Listado de productos */}
            <section className="rounded-2xl border border-blue-400/70 bg-blue-200/80 p-5 lg:col-span-7">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="text-lg font-bold text-blue-950">Existencias actuales</h2>
                        <p className="text-xs text-blue-900/85">
                            Haz clic en un producto para cargarlo y editarlo
                        </p>
                    </div>
                    <input
                        type="text"
                        value={filtro}
                        onChange={(e) => setFiltro(e.target.value)}
                        placeholder="Filtrar por código o nombre..."
                        className="w-60 rounded-xl border border-blue-400/80 bg-blue-50/90 px-3 py-2 text-sm font-semibold text-blue-950 placeholder-blue-800/60 focus:border-blue-800 focus:bg-blue-50 focus:outline-none"
                    />
                </div>

                <div className="max-h-[65vh] space-y-2.5 overflow-y-auto pr-1">
                    {productosFiltrados.map((prod) => {
                        const stockBajo = prod.existencia <= 3;
                        return (
                            <div
                                key={prod.id}
                                onClick={() => seleccionarParaEditar(prod)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        seleccionarParaEditar(prod);
                                    }
                                }}
                                className="flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-400/70 bg-blue-100/85 px-4 py-3 transition hover:border-yellow-600 hover:bg-yellow-100/85"
                            >
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2 text-xs">
                                        <span className="rounded-md bg-blue-800 px-2 py-0.5 font-mono font-bold text-yellow-200">
                                            Código: {prod.codigo}
                                        </span>
                                        <span
                                            className={
                                                stockBajo
                                                    ? 'rounded-md border border-orange-400/85 bg-orange-200/90 px-2 py-0.5 font-bold text-orange-950 tabular-nums-pos'
                                                    : 'rounded-md bg-yellow-200/90 px-2 py-0.5 font-bold text-blue-950 tabular-nums-pos'
                                            }
                                        >
                                            Stock: {prod.existencia}
                                        </span>
                                    </div>
                                    <p className="mt-1 truncate text-base font-bold text-blue-950">
                                        {prod.nombre}
                                    </p>
                                </div>

                                <div className="flex items-center gap-3 tabular-nums-pos">
                                    <div className="text-right text-xs text-blue-900/85">
                                        <span className="block">Costo</span>
                                        <span className="font-bold text-blue-950">
                                            ₡{Number(prod.precioCosto ?? 0).toLocaleString()}
                                        </span>
                                    </div>
                                    <div className="rounded-xl border border-yellow-500/80 bg-yellow-200 px-3 py-1.5 text-right">
                                        <span className="block text-[10px] font-bold uppercase text-blue-900/80">
                                            Venta
                                        </span>
                                        <span className="text-base font-extrabold text-blue-950">
                                            ₡{Number(prod.precioVenta).toLocaleString()}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        );
                    })}

                    {productosFiltrados.length === 0 && (
                        <p className="py-8 text-center text-sm font-medium text-blue-950/80">
                            No hay productos registrados con ese criterio.
                        </p>
                    )}
                </div>
            </section>
        </div>
    );
}