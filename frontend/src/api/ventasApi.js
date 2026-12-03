import { apiRequest } from './client';

export const ventasApi = {
    getAbiertas: (computadora) =>
        apiRequest(`/api/ventas?computadora=${computadora}`),
    registrar: (detalles, computadora, metodoPago, montoEfectivoRecibido) =>
        apiRequest('/api/ventas', {
            method: 'POST',
            body: JSON.stringify({
                items: detalles,
                computadora,
                metodoPago,
                montoEfectivoRecibido,
            }),
        }),
    eliminar: (id, computadora) =>
        apiRequest(`/api/ventas/${id}?computadora=${computadora}`, {
            method: 'DELETE',
        }),
};