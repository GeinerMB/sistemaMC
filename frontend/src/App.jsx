import { useCallback, useEffect, useState } from 'react';
import './App.css';
import { productosApi } from './api/productosApi';
import { CajaView } from './features/caja/CajaView';
import { InventarioView } from './features/inventario/InventarioView';
import { CierreCajaView } from './features/cierres/CierreCajaView';
import { ToastBanner } from './components/ui/ToastBanner';

const TABS = [
  { id: 'caja', label: 'Caja' },
  { id: 'inventario', label: 'Inventario' },
  { id: 'cierres', label: 'Cierre de Caja' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('caja');
  const [computadora, setComputadora] = useState(() => (
    window.localStorage.getItem('computadoraSeleccionada') === '2' ? 2 : 1
  ));
  const [productos, setProductos] = useState([]);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    window.localStorage.setItem('computadoraSeleccionada', String(computadora));
  }, [computadora]);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  const cargarProductos = useCallback(async () => {
    try {
      const data = await productosApi.getAll();
      setProductos(data);
    } catch (err) {
      notify(err.message || 'Error al cargar productos desde la API.', 'error');
    }
  }, [notify]);

  useEffect(() => {
    cargarProductos();
  }, [cargarProductos]);

  useEffect(() => {
    cargarProductos();
  }, [activeTab, cargarProductos]);

  useEffect(() => {
    const refrescarAlVolver = () => {
      if (document.visibilityState === 'visible') {
        cargarProductos();
      }
    };

    window.addEventListener('focus', refrescarAlVolver);
    document.addEventListener('visibilitychange', refrescarAlVolver);

    return () => {
      window.removeEventListener('focus', refrescarAlVolver);
      document.removeEventListener('visibilitychange', refrescarAlVolver);
    };
  }, [cargarProductos]);

  return (
    <div className="min-h-screen bg-slate-950 p-4 text-slate-100 sm:p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">SistemaMC</h1>
            <p className="text-xs text-slate-400">Punto de venta, inventario y cierre</p>
          </div>

          <nav className="flex gap-2 rounded-xl border border-slate-800 bg-slate-900/80 p-1">
            {TABS.map((tab) => {
              const activa = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition ${activa
                    ? 'bg-blue-700 text-yellow-200'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </header>

        <main>
          {activeTab === 'caja' && (
            <CajaView
              productos={productos}
              computadora={computadora}
              onComputadoraChange={setComputadora}
              onVentaExitosa={cargarProductos}
              onNotify={notify}
            />
          )}

          {activeTab === 'inventario' && (
            <InventarioView
              productos={productos}
              onProductoGuardado={cargarProductos}
              onNotify={notify}
            />
          )}

          {activeTab === 'cierres' && (
            <CierreCajaView
              computadora={computadora}
              onVentaEliminada={cargarProductos}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      <ToastBanner
        message={toast?.message}
        type={toast?.type}
        onClose={() => setToast(null)}
      />
    </div>
  );
}