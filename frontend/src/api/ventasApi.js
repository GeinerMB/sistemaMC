import { apiRequest } from './client';

export const ventasApi = {
    getAbiertas: (computadora) =>
        apiRequest(`/api/ventas?computadora=${computadora}`),
    registrar: (detalles, computadora) =>
        apiRequest('/api/ventas', {
            method: 'POST',
            body: JSON.stringify({ items: detalles, computadora }),
        }),
    eliminar: (id, computadora) =>
        apiRequest(`/api/ventas/${id}?computadora=${computadora}`, {
            method: 'DELETE',
        }),
};