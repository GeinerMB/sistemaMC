import { useEffect, useMemo, useRef, useState } from 'react';
import { ventasApi } from '../../api/ventasApi';

export function CajaView({
    productos,
    computadora,
    onComputadoraChange,
    onVentaExitosa,
    onNotify,
}) {
    const [busqueda, setBusqueda] = useState('');
    const [carrito, setCarrito] = useState([]);
    const [montoCajaExterna, setMontoCajaExterna] = useState('');
    const [metodoPago, setMetodoPago] = useState('Efectivo');
    const [efectivoRecibido, setEfectivoRecibido] = useState('');
    const [enviando, setEnviando] = useState(false);
    const [ultimoCobro, setUltimoCobro] = useState(null);
    const searchInputRef = useRef(null);

    useEffect(() => {
        searchInputRef.current?.focus();
    }, []);

    const productosFiltrados = useMemo(() => {
        const q = busqueda.trim().toLowerCase();
        if (!q) return productos;
        return productos.filter(
            (p) =>
                p.nombre.toLowerCase().includes(q) ||
                p.codigo.toLowerCase().includes(q)
        );
    }, [productos, busqueda]);

    const agregarAlCarrito = (producto) => {
        if (producto.existencia <= 0) {
            onNotify?.(`Sin existencia para "${producto.nombre}".`, 'error');
            return;
        }

        setUltimoCobro(null);

        setCarrito((prev) => {
            const idx = prev.findIndex((item) => item.productoId === producto.id);
            if (idx >= 0) {
                const actual = prev[idx];
                const cantActual = Math.max(0, parseInt(actual.cantidadInput, 10) || 0);
                if (cantActual + 1 > producto.existencia) {
                    onNotify?.(
                        `Solo hay ${producto.existencia} unidades disponibles de ${producto.nombre}.`,
                        'error'
                    );
                    return prev;
                }
                const siguienteCant = cantActual + 1;
                const copia = [...prev];
                copia[idx] = {
                    ...actual,
                    cantidad: siguienteCant,
                    cantidadInput: String(siguienteCant),
                };
                return copia;
            }

            return [
                ...prev,
                {
                    productoId: producto.id,
                    codigo: producto.codigo,
                    nombre: producto.nombre,
                    precioVenta: producto.precioVenta,
                    existenciaMax: producto.existencia,
                    cantidad: 1,
                    cantidadInput: '1',
                },
            ];
        });
    };

    const handleSearchKeyDown = (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();

        const q = busqueda.trim().toLowerCase();
        if (!q) return;

        const coincidenciaExacta = productos.find(
            (p) => p.codigo.trim().toLowerCase() === q
        );
        const objetivo = coincidenciaExacta || productosFiltrados[0];

        if (!objetivo) {
            onNotify?.(`No se encontró ningún producto con "${busqueda.trim()}".`, 'error');
            return;
        }

        agregarAlCarrito(objetivo);
        setBusqueda('');
        searchInputRef.current?.focus();
    };

    const handleCantidadChange = (productoId, rawValue) => {
        if (rawValue === '') {
            setCarrito((prev) =>
                prev.map((item) =>
                    item.productoId === productoId
                        ? { ...item, cantidad: 0, cantidadInput: '' }
                        : item
                )
            );
            return;
        }

        const parsed = parseInt(rawValue, 10);
        if (Number.isNaN(parsed)) return;

        setCarrito((prev) =>
            prev.map((item) => {
                if (item.productoId !== productoId) return item;

                if (parsed < 0) {
                    return { ...item, cantidad: 0, cantidadInput: '0' };
                }

                if (parsed > item.existenciaMax) {
                    onNotify?.(
                        `Máximo disponible para ${item.nombre}: ${item.existenciaMax}`,
                        'error'
                    );
                    return {
                        ...item,
                        cantidad: item.existenciaMax,
                        cantidadInput: String(item.existenciaMax),
                    };
                }

                return {
                    ...item,
                    cantidad: parsed,
                    cantidadInput: String(parsed),
                };
            })
        );
    };

    const handleCantidadBlur = (productoId) => {
        setCarrito((prev) =>
            prev
                .map((item) => {
                    if (item.productoId !== productoId) return item;
                    const limpia = Math.max(0, parseInt(item.cantidadInput, 10) || 0);
                    return { ...item, cantidad: limpia, cantidadInput: String(limpia) };
                })
                .filter((item) => item.cantidad > 0)
        );
    };

    const quitarItem = (productoId) => {
        setCarrito((prev) => prev.filter((item) => item.productoId !== productoId));
    };

    const total = useMemo(
        () =>
            carrito.reduce((acc, item) => {
                const cant = Math.max(0, parseInt(item.cantidadInput, 10) || 0);
                return acc + item.precioVenta * cant;
            }, 0),
        [carrito]
    );

    const montoCajaExternaParsed = Number(montoCajaExterna);
    const montoCajaExternaNum = Number.isFinite(montoCajaExternaParsed)
        ? Math.max(0, montoCajaExternaParsed)
        : 0;
    const totalACobrar = total + montoCajaExternaNum;
    const montoRecibidoNum = Number(efectivoRecibido) || 0;
    const efectivoInsuficiente = metodoPago === 'Efectivo' && (
        montoRecibidoNum <= 0 ||
        montoRecibidoNum + Number.EPSILON * Math.max(totalACobrar, 1) * 16 < totalACobrar
    );
    const vueltoActual = metodoPago === 'Efectivo' && montoRecibidoNum > totalACobrar
        ? montoRecibidoNum - totalACobrar
        : 0;

    const handleCobrar = async (e) => {
        e.preventDefault();

        const itemsValidos = carrito
            .map((item) => ({
                productoId: item.productoId,
                cantidad: Math.max(0, parseInt(item.cantidadInput, 10) || 0),
            }))
            .filter((item) => item.cantidad > 0);

        if (itemsValidos.length === 0) {
            onNotify?.('Ingresa una cantidad mayor a 0 en al menos un producto.', 'error');
            return;
        }

        if (efectivoInsuficiente) {
            onNotify?.(
                'El efectivo recibido debe cubrir el total a cobrar, incluyendo el monto de la caja externa.',
                'error'
            );
            return;
        }

        setEnviando(true);
        try {
            const res = await ventasApi.registrar(
                itemsValidos,
                computadora,
                metodoPago,
                metodoPago === 'Efectivo' ? montoRecibidoNum : null
            );
            const totalCobrado = Number(res.total);
            const efectivoUsado = metodoPago === 'Efectivo' && montoRecibidoNum > 0
                ? montoRecibidoNum
                : null;
            const vueltoCalculado =
                efectivoUsado !== null && efectivoUsado > totalACobrar
                    ? efectivoUsado - totalACobrar
                    : 0;

            setUltimoCobro({
                ventaId: res.id,
                total: totalCobrado,
                metodoPago,
                efectivo: efectivoUsado,
                vuelto: vueltoCalculado,
            });

            setCarrito([]);
            setMontoCajaExterna('');
            setMetodoPago('Efectivo');
            setEfectivoRecibido('');
            setBusqueda('');
            onNotify?.(
                `Venta #${res.id} registrada — Total: ₡${totalCobrado.toLocaleString()}`,
                'success'
            );
            await onVentaExitosa?.();
            searchInputRef.current?.focus();
        } catch (err) {
            onNotify?.(err.message || 'No se pudo registrar la venta.', 'error');
        } finally {
            setEnviando(false);
        }
    };

    return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Catálogo rápido en una sola columna */}
            <section className="rounded-2xl border border-blue-400/70 bg-blue-200/80 p-4 lg:col-span-5">
                <div className="mb-4 space-y-3">
                    <div>
                        <h2 className="text-lg font-bold text-blue-950">Catálogo de venta</h2>
                        <p className="text-xs text-blue-900/85">
                            Haz clic en un producto o ingresa su código y presiona Enter
                        </p>
                    </div>

                    <div className="rounded-xl border border-blue-400/70 bg-blue-100/85 p-3">
                        <label
                            htmlFor="computadora-venta"
                            className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-blue-950"
                        >
                            Computadora de la venta
                        </label>
                        <select
                            id="computadora-venta"
                            value={computadora}
                            disabled={carrito.length > 0 || enviando}
                            onChange={(e) => onComputadoraChange(Number(e.target.value))}
                            className="w-full rounded-lg border border-blue-400/80 bg-blue-50/90 px-3 py-2 text-sm font-bold text-blue-950 focus:border-blue-800 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            <option value={1}>Computadora 1</option>
                            <option value={2}>Computadora 2</option>
                        </select>
                        {carrito.length > 0 && (
                            <p className="mt-1.5 text-xs text-blue-900/85">
                                Termina o vacía la venta actual para cambiar de computadora.
                            </p>
                        )}
                    </div>

                    <div className="rounded-xl border border-yellow-500/75 bg-yellow-100/90 p-3">
                        <label
                            htmlFor="codigo-producto-input"
                            className="mb-1.5 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-blue-950"
                        >
                            <span className="rounded-md bg-blue-800 px-2 py-0.5 text-yellow-100">
                                Código
                            </span>
                            <span className="font-normal normal-case tracking-normal text-blue-900/85">
                                Enter para agregar
                            </span>
                        </label>
                        <input
                            id="codigo-producto-input"
                            ref={searchInputRef}
                            type="text"
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                            onKeyDown={handleSearchKeyDown}
                            placeholder="Escribe el código (o nombre) y presiona Enter..."
                            className="w-full rounded-lg border border-blue-400/80 bg-blue-50/90 px-3 py-2 text-sm font-semibold text-blue-950 placeholder-blue-800/60 focus:border-blue-800 focus:bg-blue-50 focus:outline-none"
                        />
                    </div>
                </div>

                <div className="grid max-h-[62vh] grid-cols-1 gap-2.5 overflow-y-auto pr-1">
                    {productosFiltrados.map((prod) => {
                        const sinStock = prod.existencia <= 0;
                        return (
                            <button
                                key={prod.id}
                                type="button"
                                disabled={sinStock}
                                onClick={() => {
                                    agregarAlCarrito(prod);
                                    searchInputRef.current?.focus();
                                }}
                                className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition ${sinStock
                                    ? 'cursor-not-allowed border-blue-300/70 bg-blue-100/60 opacity-55'
                                    : 'border-blue-400/70 bg-blue-100/85 hover:border-yellow-600 hover:bg-yellow-100/85'
                                    }`}
                            >
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2 text-xs">
                                        <span className="rounded-md bg-blue-800 px-2 py-0.5 font-mono font-bold text-yellow-200">
                                            Código: {prod.codigo}
                                        </span>
                                        <span
                                            className={
                                                prod.existencia <= 3
                                                    ? 'rounded-md bg-yellow-500/90 px-2 py-0.5 font-bold text-blue-950'
                                                    : 'font-semibold text-blue-900/85'
                                            }
                                        >
                                            Stock: {prod.existencia}
                                        </span>
                                    </div>
                                    <p className="mt-1 truncate text-base font-bold text-blue-950">
                                        {prod.nombre}
                                    </p>
                                </div>

                                <p className="shrink-0 rounded-xl border border-yellow-500/80 bg-yellow-200 px-3 py-1.5 text-base font-extrabold text-blue-950 tabular-nums-pos">
                                    ₡{Number(prod.precioVenta).toLocaleString()}
                                </p>
                            </button>
                        );
                    })}

                    {productosFiltrados.length === 0 && (
                        <p className="col-span-full py-8 text-center text-sm font-medium text-blue-950/80">
                            No hay productos que coincidan con la búsqueda.
                        </p>
                    )}
                </div>
            </section>

            {/* Detalle de venta y cobro protagonista */}
            <form
                onSubmit={handleCobrar}
                className="flex flex-col gap-3 rounded-2xl border border-blue-400/70 bg-blue-200/80 p-4 lg:col-span-7"
            >
                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-bold text-blue-950">Detalle de venta</h2>
                        <span className="rounded-full bg-blue-800 px-3 py-1 text-xs font-bold text-yellow-200 tabular-nums-pos">
                            {carrito.length} {carrito.length === 1 ? 'producto' : 'productos'}
                        </span>
                    </div>

                    <div className="max-h-[34vh] space-y-2 overflow-y-auto pr-1">
                        {carrito.map((item) => {
                            const cantNum = Math.max(0, parseInt(item.cantidadInput, 10) || 0);
                            const subtotal = item.precioVenta * cantNum;

                            return (
                                <div
                                    key={item.productoId}
                                    className="flex items-center justify-between gap-2 rounded-xl border border-blue-400/70 bg-blue-100/85 px-3 py-2"
                                >
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-bold text-blue-950">
                                            {item.nombre}
                                        </p>
                                        <p className="text-[11px] text-blue-900/85 tabular-nums-pos">
                                            <span className="rounded bg-blue-800 px-1.5 py-0.5 font-mono font-bold text-yellow-200">
                                                Código: {item.codigo}
                                            </span>{' '}
                                            · ₡{Number(item.precioVenta).toLocaleString()} c/u · Máx: {item.existenciaMax}
                                        </p>
                                    </div>

                                    <input
                                        type="number"
                                        min="1"
                                        max={item.existenciaMax}
                                        step="1"
                                        aria-label={`Cantidad de ${item.nombre}`}
                                        value={item.cantidadInput}
                                        onWheel={(e) => e.currentTarget.blur()}
                                        onChange={(e) => handleCantidadChange(item.productoId, e.target.value)}
                                        onBlur={() => handleCantidadBlur(item.productoId)}
                                        className="no-spinner w-20 rounded-lg border border-blue-400/80 bg-blue-50/90 px-2 py-1.5 text-center text-sm font-extrabold text-blue-950 tabular-nums-pos focus:border-blue-800 focus:bg-blue-50 focus:outline-none"
                                    />

                                    <p className="w-24 text-right text-sm font-extrabold text-blue-950 tabular-nums-pos">
                                        ₡{Number(subtotal).toLocaleString()}
                                    </p>

                                    <button
                                        type="button"
                                        onClick={() => quitarItem(item.productoId)}
                                        aria-label={`Quitar ${item.nombre}`}
                                        className="rounded-lg bg-blue-800 px-2.5 py-1.5 text-sm font-bold text-yellow-200 hover:bg-blue-900"
                                    >
                                        ✕
                                    </button>
                                </div>
                            );
                        })}

                        {carrito.length === 0 && (
                            <div className="flex items-center justify-center rounded-xl border border-dashed border-blue-400/80 bg-blue-100/60 px-4 py-4 text-center text-xs font-medium text-blue-950/80">
                                Selecciona o ingresa un código en el catálogo para iniciar una venta.
                            </div>
                        )}
                    </div>
                </div>

                {/* Zona protagonista: Total, método de pago y vuelto */}
                <div className="space-y-3 border-t border-blue-400/70 pt-3">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 tabular-nums-pos">
                        <div className="rounded-xl border border-blue-900/70 bg-blue-800 px-3 py-2.5 text-blue-50">
                            <span className="block text-xs font-bold uppercase tracking-wider text-blue-200">
                                Total a cobrar
                            </span>
                            <span className="mt-0.5 block text-2xl font-black text-yellow-200">
                                ₡{totalACobrar.toLocaleString()}
                            </span>
                            <span className="mt-0.5 block text-[11px] text-blue-100">
                                Productos de esta caja: ₡{total.toLocaleString()}
                            </span>
                        </div>

                        <div className="rounded-xl border border-orange-400/85 bg-orange-200/90 px-3 py-2.5 text-orange-950">
                            <span className="block text-xs font-extrabold uppercase tracking-wider text-orange-900/85">
                                Vuelto a dar
                            </span>
                            <span className="mt-0.5 block text-2xl font-black text-orange-950">
                                ₡{vueltoActual.toLocaleString()}
                            </span>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-3">
                        <div>
                            <label
                                htmlFor="metodo-pago"
                                className="mb-1 block text-xs font-bold uppercase tracking-wide text-blue-950"
                            >
                                Método de pago
                            </label>
                            <select
                                id="metodo-pago"
                                value={metodoPago}
                                onChange={(e) => {
                                    setMetodoPago(e.target.value);
                                    if (e.target.value === 'Tarjeta') setEfectivoRecibido('');
                                }}
                                className="w-full rounded-lg border border-blue-400/80 bg-blue-50/90 px-3 py-2 text-sm font-bold text-blue-950 focus:border-blue-800 focus:outline-none"
                            >
                                <option value="Efectivo">Efectivo</option>
                                <option value="Tarjeta">Tarjeta</option>
                            </select>
                        </div>

                        <div>
                            <label
                                htmlFor="monto-caja-externa"
                                className="mb-1 block text-xs font-bold uppercase tracking-wide text-blue-950"
                            >
                                Monto otra caja
                            </label>
                            <input
                                id="monto-caja-externa"
                                type="number"
                                min="0"
                                step="any"
                                value={montoCajaExterna}
                                onWheel={(e) => e.currentTarget.blur()}
                                onChange={(e) => setMontoCajaExterna(e.target.value)}
                                placeholder="Ej. 5000"
                                className="no-spinner w-full rounded-lg border border-blue-400/80 bg-blue-50/90 px-3 py-2 text-sm font-bold text-blue-950 placeholder-blue-800/60 tabular-nums-pos focus:border-blue-800 focus:bg-blue-50 focus:outline-none"
                            />
                            <p className="mt-1 text-[11px] text-blue-900/80">
                                Solo se suma al cobro; no se registra.
                            </p>
                        </div>

                        {metodoPago === 'Efectivo' ? (
                            <div>
                                <label
                                    htmlFor="efectivo-recibido"
                                    className="mb-1 block text-xs font-bold uppercase tracking-wide text-blue-950"
                                >
                                    Efectivo recibido
                                </label>
                                <input
                                    id="efectivo-recibido"
                                    type="number"
                                    min="0.01"
                                    step="any"
                                    required
                                    value={efectivoRecibido}
                                    aria-invalid={efectivoInsuficiente}
                                    onWheel={(e) => e.currentTarget.blur()}
                                    onChange={(e) => setEfectivoRecibido(e.target.value)}
                                    placeholder="Ej. 10000"
                                    className="no-spinner w-full rounded-lg border border-blue-400/80 bg-blue-50/90 px-3 py-2 text-sm font-bold text-blue-950 placeholder-blue-800/60 tabular-nums-pos focus:border-blue-800 focus:bg-blue-50 focus:outline-none"
                                />
                                {efectivoInsuficiente && carrito.length > 0 && (
                                    <p className="mt-1 text-[11px] font-semibold text-orange-950" aria-live="polite">
                                        Ingresa al menos ₡{totalACobrar.toLocaleString()} en efectivo recibido.
                                    </p>
                                )}
                            </div>
                        ) : (
                            <p className="self-end rounded-lg border border-blue-400/70 bg-blue-100/85 px-3 py-2 text-xs font-semibold text-blue-950">
                                El pago se registrará como tarjeta.
                            </p>
                        )}
                    </div>

                    {ultimoCobro && carrito.length === 0 && (
                        <div className="flex items-center justify-between gap-4 rounded-2xl border border-orange-400/85 bg-orange-100/90 px-4 py-3 tabular-nums-pos">
                            <div>
                                <p className="text-xs font-extrabold uppercase tracking-wide text-orange-950">
                                    Venta de esta caja cobrada (#{ultimoCobro.ventaId})
                                </p>
                                <p className="mt-0.5 text-sm font-medium text-blue-950">
                                    Registrado en esta caja: <strong>₡{ultimoCobro.total.toLocaleString()}</strong>
                                    {' · '}<strong>{ultimoCobro.metodoPago}</strong>
                                    {ultimoCobro.efectivo !== null && (
                                        <> · Recibido: ₡{ultimoCobro.efectivo.toLocaleString()}</>
                                    )}
                                </p>
                            </div>

                            <div className="flex items-center gap-3">
                                <div className="rounded-xl border border-orange-400/85 bg-orange-200 px-3.5 py-1.5 text-right text-orange-950">
                                    <span className="block text-[10px] font-extrabold uppercase tracking-wider text-orange-900/85">
                                        Vuelto
                                    </span>
                                    <span className="text-2xl font-black text-orange-950">
                                        ₡{ultimoCobro.vuelto.toLocaleString()}
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setUltimoCobro(null)}
                                    className="rounded-lg bg-blue-800 px-2.5 py-1.5 text-xs font-bold text-yellow-200 hover:bg-blue-900"
                                    aria-label="Ocultar resumen de última venta"
                                >
                                    ✕
                                </button>
                            </div>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={enviando || carrito.length === 0 || efectivoInsuficiente}
                        className="w-full rounded-xl bg-blue-800 py-3.5 text-base font-extrabold text-yellow-200 transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {enviando ? 'Registrando venta...' : 'Confirmar venta'}
                    </button>
                </div>
            </form>
        </div>
    );
}