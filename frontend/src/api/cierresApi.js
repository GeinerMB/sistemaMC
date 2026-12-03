import { apiRequest } from './client';

export const cierresApi = {
    getAll: (computadora) => apiRequest(`/api/cierres?computadora=${computadora}`),
    getTurnoActual: (computadora) =>
        apiRequest(`/api/cierres/turno-actual?computadora=${computadora}`),
    ejecutar: (montoEfectivoReportado, computadora) =>
        apiRequest('/api/cierres', {
            method: 'POST',
            body: JSON.stringify({ montoEfectivoReportado, computadora }),
        }),
};