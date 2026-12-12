import axios, { AxiosError } from 'axios';
import { useAuth } from '../store/auth';

/** Talks only to the clone backend (apps/api). Never to the real CRM. */
export const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  const token = useAuth.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err: AxiosError) => {
    if (err.response?.status === 401 && !String(err.config?.url).includes('/auth/login')) {
      useAuth.getState().logout();
    }
    return Promise.reject(err);
  },
);

export function errMsg(e: unknown): string {
  const ax = e as AxiosError<{ detail?: unknown }>;
  const d = ax?.response?.data?.detail;
  if (typeof d === 'string') return d;
  if (Array.isArray(d)) return d.map((x: any) => x.msg ?? String(x)).join(', ');
  if (ax?.code === 'ERR_NETWORK') return 'Cannot reach the training server. Is the API running on port 8000?';
  return ax?.message ?? 'Something went wrong';
}

export async function get<T = any>(url: string, params?: Record<string, unknown>): Promise<T> {
  return (await api.get<T>(url, { params })).data;
}
export async function post<T = any>(url: string, body?: unknown): Promise<T> {
  return (await api.post<T>(url, body)).data;
}
export async function patch<T = any>(url: string, body?: unknown): Promise<T> {
  return (await api.patch<T>(url, body)).data;
}
export async function del<T = any>(url: string): Promise<T> {
  return (await api.delete<T>(url)).data;
}
