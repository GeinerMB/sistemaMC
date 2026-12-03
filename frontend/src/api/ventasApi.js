import { apiRequest } from './client';

export const ventasApi = {
    getAbiertas: async () => {
        const data = await apiRequest('/api/ventas');
        if (!Array.isArray(data)) return [];
        return data.filter((v) => (v.cierreId ?? v.CierreId) == null);
    },
    registrar: (detalles) =>
        apiRequest('/api/ventas', {
            method: 'POST',
            body: JSON.stringify({ items: detalles }),
        }),
    eliminar: (id) =>
        apiRequest(`/api/ventas/${id}`, {
            method: 'DELETE',
        }),
};