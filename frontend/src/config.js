const backendUrl = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export const API_BASE_URL = backendUrl ? `${backendUrl}/api` : '/api';
export const SOCKET_URL = backendUrl || undefined;
