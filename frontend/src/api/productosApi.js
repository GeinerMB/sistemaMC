import { apiRequest } from './client';

export const productosApi = {
    getAll: () => apiRequest('/api/productos'),
    upsert: (producto) =>
        apiRequest('/api/productos', {
            method: 'POST',
            body: JSON.stringify(producto),
        }),
};