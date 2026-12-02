import { apiRequest } from './client';

export const cierresApi = {
    getAll: () => apiRequest('/api/cierres'),
    getTurnoActual: () => apiRequest('/api/cierres/turno-actual'),
    ejecutar: (montoEfectivoReportado) =>
        apiRequest('/api/cierres', {
            method: 'POST',
            body: JSON.stringify({ montoEfectivoReportado }),
        }),
};