import { useCallback, useEffect, useMemo, useState } from 'react';
import { ventasApi } from '../../api/ventasApi';
import { cierresApi } from '../../api/cierresApi';

const TAMANO_PAGINA = 10;

export function CierreCajaView({ computadora, onVentaEliminada, onNotify }) {
    const [ventasAbiertas, setVentasAbiertas] = useState([]);
    const [cierres, setCierres] = useState([]);
    const [paginaActual, setPaginaActual] = useState(1);
    const [efectivoContado, setEfectivoContado] = useState('');
    const [cerrando, setCerrando] = useState(false);
    const [eliminandoId, setEliminandoId] = useState(null);

    const cargarDatosTurno = useCallback(async () => {
        try {
            const [ventasData, cierresData] = await Promise.all([
                ventasApi.getAbiertas(computadora),
                cierresApi.getAll(computadora),
            ]);
            setVentasAbiertas(Array.isArray(ventasData) ? ventasData : []);
            setCierres(Array.isArray(cierresData) ? cierresData : []);
        } catch (err) {
            onNotify?.(err.message || 'Error al cargar datos de caja.', 'error');
        }
    }, [computadora, onNotify]);

    useEffect(() => {
        cargarDatosTurno();
    }, [cargarDatosTurno]);

    const totalPaginas = useMemo(
        () => Math.max(1, Math.ceil(cierres.length / TAMANO_PAGINA)),
        [cierres.length]
    );

    useEffect(() => {
        if (paginaActual > totalPaginas) {
            setPaginaActual(totalPaginas);
        }
    }, [paginaActual, totalPaginas]);

    const cierresPaginados = useMemo(() => {
        const inicio = (paginaActual - 1) * TAMANO_PAGINA;
        return cierres.slice(inicio, inicio + TAMANO_PAGINA);
    }, [cierres, paginaActual]);

    const inicioRango = cierres.length === 0 ? 0 : (paginaActual - 1) * TAMANO_PAGINA + 1;
    const finRango = Math.min(paginaActual * TAMANO_PAGINA, cierres.length);

    const totalVentasAbiertas = useMemo(
        () => ventasAbiertas.reduce((acc, v) => acc + (Number(v.total) || 0), 0),
        [ventasAbiertas]
    );
    const totalEfectivoAbiertas = useMemo(
        () => ventasAbiertas
            .filter((venta) => venta.metodoPago === 'Efectivo')
            .reduce((acc, venta) => acc + (Number(venta.total) || 0), 0),
        [ventasAbiertas]
    );
    const totalTarjetaAbiertas = useMemo(
        () => ventasAbiertas
            .filter((venta) => venta.metodoPago === 'Tarjeta')
            .reduce((acc, venta) => acc + (Number(venta.total) || 0), 0),
        [ventasAbiertas]
    );

    const contadoNum = Number(efectivoContado) || 0;
    const diferencia = efectivoContado === '' ? 0 : contadoNum - totalEfectivoAbiertas;

    const handleEliminarVenta = async (venta) => {
        const confirmar = window.confirm(
            `¿Eliminar la venta #${venta.id} por ₡${Number(venta.total).toLocaleString()}? El stock volverá al inventario.`
        );
        if (!confirmar) return;

        setEliminandoId(venta.id);
        try {
            await ventasApi.eliminar(venta.id, computadora);
            onNotify?.(`Venta #${venta.id} eliminada y stock restaurado.`, 'success');
            await cargarDatosTurno();
            await onVentaEliminada?.();
        } catch (err) {
            onNotify?.(err.message || 'No se pudo eliminar la venta.', 'error');
        } finally {
            setEliminandoId(null);
        }
    };

    const handleCerrarTurno = async (e) => {
        e.preventDefault();

        if (ventasAbiertas.length === 0) {
            onNotify?.('No hay ventas abiertas para cerrar.', 'error');
            return;
        }

        setCerrando(true);
        try {
            await cierresApi.ejecutar(contadoNum, computadora);
            setEfectivoContado('');
            setPaginaActual(1);
            onNotify?.('Cierre de caja registrado correctamente.', 'success');
            await cargarDatosTurno();
        } catch (err) {
            onNotify?.(err.message || 'No se pudo realizar el cierre.', 'error');
        } finally {
            setCerrando(false);
        }
    };

    return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Turno actual y ventas abiertas */}
            <section className="space-y-5 rounded-2xl border border-blue-400/70 bg-blue-200/80 p-5 lg:col-span-6">
                <div>
                    <h2 className="text-lg font-bold text-blue-950">Turno actual y ventas abiertas</h2>
                    <p className="text-xs text-blue-900/85">
                        Computadora {computadora}. Revisa sus ventas antes de cerrar; puedes eliminar una venta si hubo error
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 tabular-nums-pos">
                    <div className="rounded-2xl border border-blue-900/70 bg-blue-800 px-4 py-3 text-blue-50">
                        <span className="block text-xs font-bold uppercase tracking-wider text-blue-200">
                            Ventas abiertas
                        </span>
                        <span className="mt-1 block text-2xl font-black text-yellow-200">
                            {ventasAbiertas.length}
                        </span>
                    </div>

                    <div className="rounded-2xl border border-yellow-500/80 bg-yellow-200 px-4 py-3 text-blue-950">
                        <span className="block text-xs font-bold uppercase tracking-wider text-blue-900/85">
                            Total en efectivo
                        </span>
                        <span className="mt-1 block text-2xl font-black text-blue-950">
                            ₡{totalEfectivoAbiertas.toLocaleString()}
                        </span>
                    </div>

                    <div className="rounded-2xl border border-blue-400/70 bg-blue-100 px-4 py-3 text-blue-950">
                        <span className="block text-xs font-bold uppercase tracking-wider text-blue-900/85">
                            Total con tarjeta
                        </span>
                        <span className="mt-1 block text-2xl font-black text-blue-950">
                            ₡{totalTarjetaAbiertas.toLocaleString()}
                        </span>
                    </div>

                    <div className="rounded-2xl border border-blue-400/70 bg-blue-100 px-4 py-3 text-blue-950">
                        <span className="block text-xs font-bold uppercase tracking-wider text-blue-900/85">
                            Total del turno
                        </span>
                        <span className="mt-1 block text-2xl font-black text-blue-950">
                            ₡{totalVentasAbiertas.toLocaleString()}
                        </span>
                    </div>
                </div>

                <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                    {ventasAbiertas.map((venta) => (
                        <div
                            key={venta.id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-blue-400/70 bg-blue-100/85 px-4 py-3 tabular-nums-pos"
                        >
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                    <span className="rounded-md bg-blue-800 px-2 py-0.5 font-mono font-bold text-yellow-200">
                                        Venta #{venta.id}
                                    </span>
                                    <span className="rounded-md bg-yellow-200 px-2 py-0.5 font-bold text-blue-950">
                                        {venta.metodoPago}
                                    </span>
                                    {venta.fecha && (
                                        <span className="font-medium text-blue-900/80">
                                            {new Date(venta.fecha).toLocaleTimeString([], {
                                                hour: '2-digit',
                                                minute: '2-digit',
                                            })}
                                        </span>
                                    )}
                                </div>
                                <p className="mt-1 text-base font-extrabold text-blue-950">
                                    ₡{Number(venta.total).toLocaleString()}
                                </p>
                            </div>

                            <button
                                type="button"
                                disabled={eliminandoId === venta.id}
                                onClick={() => handleEliminarVenta(venta)}
                                className="rounded-xl border border-orange-400/85 bg-orange-200/90 px-3 py-2 text-xs font-extrabold text-orange-950 transition hover:bg-orange-300/90 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {eliminandoId === venta.id ? 'Eliminando...' : 'Eliminar venta'}
                            </button>
                        </div>
                    ))}

                    {ventasAbiertas.length === 0 && (
                        <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-blue-400/80 bg-blue-100/60 px-4 text-center text-sm font-medium text-blue-950/80">
                            No hay ventas abiertas pendientes de cierre.
                        </div>
                    )}
                </div>

                <form
                    onSubmit={handleCerrarTurno}
                    className="space-y-4 border-t border-blue-400/70 pt-4"
                >
                    <div>
                        <label
                            htmlFor="efectivo-contado"
                            className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-blue-950"
                        >
                            Efectivo contado en caja
                        </label>
                        <input
                            id="efectivo-contado"
                            type="number"
                            min="0"
                            step="any"
                            value={efectivoContado}
                            onWheel={(e) => e.currentTarget.blur()}
                            onChange={(e) => setEfectivoContado(e.target.value)}
                            placeholder="Ej. 25000"
                            className="no-spinner w-full rounded-xl border border-blue-400/80 bg-blue-50/90 px-3.5 py-2.5 text-base font-bold text-blue-950 placeholder-blue-800/60 tabular-nums-pos focus:border-blue-800 focus:bg-blue-50 focus:outline-none"
                        />
                        <p className="mt-1.5 text-xs text-blue-900/85">
                            Efectivo esperado por ventas: ₡{totalEfectivoAbiertas.toLocaleString()}
                        </p>
                    </div>

                    {efectivoContado !== '' && (
                        <div
                            className={`flex items-center justify-between rounded-2xl border px-4 py-3 tabular-nums-pos ${diferencia < 0
                                ? 'border-orange-400/85 bg-orange-200/90 text-orange-950'
                                : 'border-yellow-500/80 bg-yellow-100/90 text-blue-950'
                                }`}
                        >
                            <span className="text-xs font-extrabold uppercase tracking-wider">
                                {diferencia < 0
                                    ? 'Faltante efectivo'
                                    : diferencia > 0
                                        ? 'Sobrante efectivo'
                                        : 'Cuadre de efectivo'}
                            </span>
                            <span className="text-xl font-black">
                                ₡{Math.abs(diferencia).toLocaleString()}
                            </span>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={cerrando || ventasAbiertas.length === 0}
                        className="w-full rounded-xl bg-blue-800 py-3.5 text-base font-extrabold text-yellow-200 transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {cerrando ? 'Cerrando turno...' : 'Registrar cierre de caja'}
                    </button>
                </form>
            </section>

            {/* Historial de cierres paginado (10 por página) */}
            <section className="flex flex-col justify-between rounded-2xl border border-blue-400/70 bg-blue-200/80 p-5 lg:col-span-6">
                <div>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h2 className="text-lg font-bold text-blue-950">Historial de cierres</h2>
                            <p className="text-xs text-blue-900/85">
                                Computadora {computadora} · Mostrando {inicioRango}–{finRango} de {cierres.length} cierres (10 por página)
                            </p>
                        </div>

                        {cierres.length > 0 && (
                            <span className="rounded-full bg-blue-800 px-3 py-1 text-xs font-bold text-yellow-200 tabular-nums-pos">
                                Página {paginaActual} de {totalPaginas}
                            </span>
                        )}
                    </div>

                    <div className="space-y-2.5 tabular-nums-pos">
                        {cierresPaginados.map((cierre) => {
                            const dif = Number(cierre.diferencia ?? 0);
                            const hayFaltante = dif < 0;

                            return (
                                <div
                                    key={cierre.id}
                                    className="rounded-xl border border-blue-400/70 bg-blue-100/85 px-4 py-3"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="rounded-md bg-blue-800 px-2.5 py-0.5 font-mono text-xs font-bold text-yellow-200">
                                            Cierre #{cierre.id}
                                        </span>
                                        <span className="text-xs font-semibold text-blue-900/85">
                                            {cierre.fechaCierre
                                                ? new Date(cierre.fechaCierre).toLocaleString()
                                                : ''}
                                        </span>
                                    </div>

                                    <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                                        <div className="rounded-lg bg-blue-50/80 px-2.5 py-1.5">
                                            <span className="block text-blue-900/75">Ventas</span>
                                            <span className="font-extrabold text-blue-950">
                                                ₡{Number(cierre.totalVentas ?? 0).toLocaleString()}
                                            </span>
                                        </div>

                                        <div className="rounded-lg bg-yellow-100/90 px-2.5 py-1.5">
                                            <span className="block text-blue-900/75">Efectivo ventas</span>
                                            <span className="font-extrabold text-blue-950">
                                                ₡{Number(cierre.totalEfectivo ?? cierre.totalVentas ?? 0).toLocaleString()}
                                            </span>
                                        </div>

                                        <div className="rounded-lg bg-blue-50/80 px-2.5 py-1.5">
                                            <span className="block text-blue-900/75">Tarjeta ventas</span>
                                            <span className="font-extrabold text-blue-950">
                                                ₡{Number(cierre.totalTarjeta ?? 0).toLocaleString()}
                                            </span>
                                        </div>

                                        <div className="rounded-lg bg-yellow-100/90 px-2.5 py-1.5">
                                            <span className="block text-blue-900/75">Efectivo contado</span>
                                            <span className="font-extrabold text-blue-950">
                                                ₡{Number(cierre.efectivoContado ?? 0).toLocaleString()}
                                            </span>
                                        </div>

                                        <div
                                            className={`rounded-lg px-2.5 py-1.5 ${hayFaltante
                                                ? 'border border-orange-400/85 bg-orange-200/90 text-orange-950'
                                                : 'bg-yellow-200/80 text-blue-950'
                                                }`}
                                        >
                                            <span className="block opacity-80">Diferencia efectivo</span>
                                            <span className="font-extrabold">
                                                {dif > 0 ? '+' : ''}₡{dif.toLocaleString()}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}

                        {cierres.length === 0 && (
                            <p className="py-8 text-center text-sm font-medium text-blue-950/80">
                                Todavía no hay cierres registrados.
                            </p>
                        )}
                    </div>
                </div>

                {/* Controles de paginación */}
                {cierres.length > TAMANO_PAGINA && (
                    <div className="mt-4 flex items-center justify-between gap-3 border-t border-blue-400/70 pt-4 tabular-nums-pos">
                        <button
                            type="button"
                            disabled={paginaActual <= 1}
                            onClick={() => setPaginaActual((p) => Math.max(1, p - 1))}
                            className="rounded-xl border border-blue-400/80 bg-blue-100/90 px-4 py-2 text-xs font-extrabold text-blue-950 transition hover:bg-yellow-100 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                            ← Anterior
                        </button>

                        <span className="text-xs font-bold text-blue-950">
                            {paginaActual} / {totalPaginas}
                        </span>

                        <button
                            type="button"
                            disabled={paginaActual >= totalPaginas}
                            onClick={() => setPaginaActual((p) => Math.min(totalPaginas, p + 1))}
                            className="rounded-xl border border-blue-400/80 bg-blue-100/90 px-4 py-2 text-xs font-extrabold text-blue-950 transition hover:bg-yellow-100 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                            Siguiente →
                        </button>
                    </div>
                )}
            </section>
        </div>
    );
}